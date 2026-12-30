import type { AppSyncIdentityCognito } from 'aws-lambda';
import type { Schema } from '../../data/resource';
import {
  boardYearToRead,
  boardYearToWrite,
  canDeletePost,
  canUseBoard,
  checkText,
  NOTE_MAX,
  RECENT_DAYS,
  toThreads,
  toYearSummaries,
  validatePost,
  type BoardMember,
  type PostRow,
} from '../shared/board-logic';
import {
  createDataClient,
  erasePost,
  listAllBoardPosts,
  listAllBoardReports,
  listAllMembers,
  throwIfErrors,
  type DataClient,
} from '../shared/data-client';
import { sendMail } from '../shared/mail';

const dataClient = createDataClient();

// 掲示板の1回分の件数（返事は親と一緒に出すので、数えない）
const PAGE_SIZE = 20;

// AppSync は呼び出しの名前を fieldName で渡す。型どおりの info.fieldName でも受ける
type BoardEvent = {
  fieldName?: string;
  info?: { fieldName: string };
  identity?: unknown;
  arguments: unknown;
};

type Caller = { sub: string; groups: string[]; me: BoardMember | null };

// 掲示板・近況・通報の操作。本文や近況はログに出さない
export const handler = async (event: BoardEvent) => {
  const fieldName = event.fieldName ?? event.info?.fieldName;
  const { sub, groups: claimed } = event.identity as AppSyncIdentityCognito;
  const groups = claimed ?? [];
  const client = await dataClient;

  // 通報の確認と、会員の近況を消すのは会長だけ
  if (fieldName === 'listReportedPosts' || fieldName === 'resolveBoardReport' || fieldName === 'clearMemberNote') {
    if (!groups.includes('admins')) throw new Error('Unauthorized');
    if (fieldName === 'listReportedPosts') return listReports(client);
    if (fieldName === 'clearMemberNote') {
      return clearNote(client, event.arguments as Schema['clearMemberNote']['args']);
    }
    return resolveReport(client, event.arguments as Schema['resolveBoardReport']['args']);
  }

  // 承認を取り消された人のログインの証明はしばらく残るので、毎回いまの承認の状態を確かめる
  const found = await client.models.Member.get({ id: sub });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  const caller: Caller = { sub, groups, me: found.data };
  if (!canUseBoard(groups, caller.me)) throw new Error('Unauthorized');

  switch (fieldName) {
    case 'listBoard':
      return listBoard(client, caller, event.arguments as Schema['listBoard']['args']);
    case 'listBoardYears':
      return listYears(client);
    case 'writeBoardPost':
      return createPost(client, caller, event.arguments as Schema['writeBoardPost']['args']);
    case 'removeBoardPost':
      return deletePost(client, caller, event.arguments as Schema['removeBoardPost']['args']);
    case 'reportBoardPost':
      return reportPost(client, caller, event.arguments as Schema['reportBoardPost']['args']);
    case 'saveMyNote':
      return saveNote(client, caller, event.arguments as Schema['saveMyNote']['args']);
    case 'setBoardMail':
      return setMail(client, caller, event.arguments as Schema['setBoardMail']['args']);
    default:
      throw new Error('知らない操作です');
  }
};

const ok = { ok: true };
const refuse = (reason: string) => ({ ok: false, reason });

async function getPost(client: DataClient, id: string): Promise<PostRow | null> {
  const found = await client.models.BoardPost.get({ id });
  throwIfErrors(found.errors, '書き込みを読めませんでした');
  return found.data as PostRow | null;
}

async function listBoard(client: DataClient, caller: Caller, args: Schema['listBoard']['args']) {
  const year = boardYearToRead(caller.groups, caller.me, args.gradYear ?? null);
  if (year === null) return { year: null, threads: [], nextToken: null };

  // 返事が親と離れないよう、その年を全部読んでから区切る。nextToken は前の回の最後の書き込みの日時
  const posts = await listAllBoardPosts(client, year);
  const members = posts.length > 0 ? await listAllMembers(client) : [];
  const { nextToken } = args;
  const rest = toThreads(posts, members, caller.sub).filter((t) => !nextToken || t.createdAt < nextToken);
  const threads = rest.slice(0, PAGE_SIZE);
  return { year, threads, nextToken: rest.length > PAGE_SIZE ? threads[threads.length - 1].createdAt : null };
}

// 入口に出す、卒業年ごとの登録人数と最近の書き込みの数。名前や本文は返さない。
// 書き込みは、登録のある卒業年だけを、年ごとの索引で最近の分だけ読む（古い書き込みが増えても重くならない）
async function listYears(client: DataClient) {
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const members = await listAllMembers(client);
  const years = [...new Set(members.map((m) => m.gradYear))];
  const posts = (await Promise.all(years.map((year) => listAllBoardPosts(client, year, since)))).flat();
  return toYearSummaries(members, posts);
}

async function createPost(client: DataClient, caller: Caller, args: Schema['writeBoardPost']['args']) {
  const year = boardYearToWrite(caller.groups, caller.me);
  if (year === null) return refuse('notAllowed');

  const parentId = args.parentId ?? null;
  const parent = parentId ? await getPost(client, parentId) : null;
  const body = args.body.trim();
  const error = validatePost(body, parent, year) ?? (parentId && !parent ? 'badParent' : null);
  if (error) return refuse(error);

  const created = await client.models.BoardPost.create({ gradYear: year, authorId: caller.sub, parentId, body });
  throwIfErrors(created.errors, '書き込めませんでした');
  return ok;
}

async function deletePost(client: DataClient, caller: Caller, args: Schema['removeBoardPost']['args']) {
  const post = await getPost(client, args.postId);
  if (!post) return refuse('notFound');
  if (!canDeletePost(post, caller.sub, caller.groups)) return refuse('notAllowed');
  await erasePost(client, post.id);
  return ok;
}

// 読める書き込みは、ほかの卒業年のものも通報できる
async function reportPost(client: DataClient, caller: Caller, args: Schema['reportBoardPost']['args']) {
  const post = await getPost(client, args.postId);
  if (!post || post.deleted) return refuse('notFound');
  const created = await client.models.BoardReport.create({ postId: post.id, reporterId: caller.sub });
  throwIfErrors(created.errors, '通報できませんでした');
  await notifyAdmin();
  return ok;
}

// 会長に通報を知らせる。書き込みの本文と通報した人は入れない。
// 通報は保存できているので、メールを送れなくても失敗にしない
async function notifyAdmin() {
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!to) return;
  try {
    await sendMail(to, '【同窓会アプリ】掲示板の書き込みが通報されました', '管理画面の「通報」で確かめてください');
  } catch (e) {
    console.error('通報の知らせを送れませんでした', e instanceof Error ? e.name : '不明');
  }
}

async function saveNote(client: DataClient, caller: Caller, args: Schema['saveMyNote']['args']) {
  if (!caller.me) return refuse('notAllowed');
  const note = args.note.trim();
  // 空は「近況を消す」なので通す
  if (checkText(note, NOTE_MAX) === 'tooLong') return refuse('tooLong');
  const updated = await client.models.Member.update({
    id: caller.sub,
    note: note || null,
    noteUpdatedAt: new Date().toISOString(),
  });
  throwIfErrors(updated.errors, '近況を保存できませんでした');
  return ok;
}

async function clearNote(client: DataClient, args: Schema['clearMemberNote']['args']) {
  const found = await client.models.Member.get({ id: args.memberId });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  if (!found.data) return refuse('notFound');
  const updated = await client.models.Member.update({ id: args.memberId, note: null, noteUpdatedAt: null });
  throwIfErrors(updated.errors, '近況を消せませんでした');
  return ok;
}

async function setMail(client: DataClient, caller: Caller, args: Schema['setBoardMail']['args']) {
  if (!caller.me) return refuse('notAllowed');
  const updated = await client.models.Member.update({ id: caller.sub, boardMail: args.enabled });
  throwIfErrors(updated.errors, 'メールの設定を保存できませんでした');
  return ok;
}

// まだ決めていない通報を、新しい順に。書き込みがもう消えているものは、決めることがないので出さない
async function listReports(client: DataClient) {
  const open = (await listAllBoardReports(client))
    .filter((r) => !r.resolved)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const views = await Promise.all(
    open.map(async ({ id, postId, createdAt }) => {
      const post = await getPost(client, postId);
      if (!post || post.deleted) return [];
      return [{ id, postId, postBody: post.body ?? '', postGradYear: post.gradYear, createdAt }];
    }),
  );
  return views.flat();
}

async function resolveReport(client: DataClient, args: Schema['resolveBoardReport']['args']) {
  const found = await client.models.BoardReport.get({ id: args.reportId });
  throwIfErrors(found.errors, '通報を読めませんでした');
  if (!found.data) return refuse('notFound');

  let reportIds = [found.data.id];
  if (args.removePost) {
    const post = await getPost(client, found.data.postId);
    if (post && !post.deleted) await erasePost(client, post.id);
    const all = await listAllBoardReports(client);
    reportIds = all.filter((r) => r.postId === found.data?.postId).map((r) => r.id);
  }
  for (const id of reportIds) {
    const updated = await client.models.BoardReport.update({ id, resolved: true });
    throwIfErrors(updated.errors, '通報を済みにできませんでした');
  }
  return ok;
}
