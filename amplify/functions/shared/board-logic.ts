// 掲示板・近況・週1回のメールの判定。AWS を呼ばない（テストで確かめるため、SDK を import しない）
import { byYearThenName, toPublicMembers, type PublicMember } from './member-logic';

export const NOTE_MAX = 200;
export const POST_MAX = 1000;
// 掲示板の盛り上がりは、この日数の書き込みと返事の数で表す
export const RECENT_DAYS = 30;
// 1人か2人の年は、公開を選んだ人だけを数える（「公開しない」人がいると分かってしまわないため）
export const SMALL_YEAR = 3;
export const DELETED_TEXT = 'この書き込みは消されました';

export type BoardMember = {
  id: string;
  name: string;
  gradYear: number;
  seminar: string;
  isPublic: boolean;
  status?: string | null;
  email?: string;
  boardMail?: boolean | null;
  note?: string | null;
  noteUpdatedAt?: string | null;
};

export type PostRow = {
  id: string;
  gradYear: number;
  authorId: string | null;
  parentId: string | null;
  body: string | null;
  deleted: boolean | null;
  createdAt: string;
};

export type ThreadPost = {
  id: string;
  authorName: string;
  authorGradYear: number | null;
  authorSeminar: string;
  body: string;
  deleted: boolean;
  createdAt: string;
  mine: boolean;
};

export type Thread = ThreadPost & { replies: ThreadPost[] };

// グループに残っていても、いま承認済みでなければ使えない
export function canUseBoard(groups: string[], me: BoardMember | null): boolean {
  return groups.includes('admins') || (groups.includes('members') && me?.status === 'approved');
}

// 承認された会員と会長は、どの卒業年も読める。年を選ばなければ自分の年
export function boardYearToRead(groups: string[], me: BoardMember | null, requested: number | null): number | null {
  if (!canUseBoard(groups, me)) return null;
  return requested ?? me?.gradYear ?? null;
}

// 書けるのは、会長も含めて自分の登録の卒業年だけ
export function boardYearToWrite(groups: string[], me: BoardMember | null): number | null {
  return canUseBoard(groups, me) ? (me?.gradYear ?? null) : null;
}

// 絵文字も1字に数える
export function checkText(text: string, max: number): 'empty' | 'tooLong' | null {
  const length = [...text.trim()].length;
  if (length === 0) return 'empty';
  return length > max ? 'tooLong' : null;
}

// 返事は1段まで。parent が null なら返事ではない書き込み
export function validatePost(
  body: string,
  parent: PostRow | null,
  year: number,
): 'empty' | 'tooLong' | 'badParent' | null {
  const textError = checkText(body, POST_MAX);
  if (textError) return textError;
  if (parent && (parent.parentId || parent.deleted || parent.gradYear !== year)) return 'badParent';
  return null;
}

export function canDeletePost(post: PostRow, sub: string, groups: string[]): boolean {
  return !post.deleted && (groups.includes('admins') || post.authorId === sub);
}

// 名前などは今の登録から出す。消された書き込みは、誰が書いたかも出さない
function toThreadPost(post: PostRow, members: Map<string, BoardMember>, sub: string): ThreadPost {
  const deleted = !!post.deleted;
  const author = deleted || !post.authorId ? undefined : members.get(post.authorId);
  return {
    id: post.id,
    authorName: author?.name ?? '',
    authorGradYear: author?.gradYear ?? null,
    authorSeminar: author?.seminar ?? '',
    body: deleted ? DELETED_TEXT : (post.body ?? ''),
    deleted,
    createdAt: post.createdAt,
    mine: !deleted && post.authorId === sub,
  };
}

// posts は1つの卒業年の書き込みと返事。親が入っていない返事は出さない
export function toThreads(posts: PostRow[], members: BoardMember[], sub: string): Thread[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const oldestFirst = [...posts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return oldestFirst
    .filter((p) => !p.parentId)
    .reverse()
    .map((top) => ({
      ...toThreadPost(top, byId, sub),
      replies: oldestFirst.filter((p) => p.parentId === top.id).map((p) => toThreadPost(p, byId, sub)),
    }));
}

// 会員には同じ卒業年の人、会長には全部の年。どちらも承認済みで公開の人だけ
export function notesForViewer(
  members: BoardMember[],
  viewer: BoardMember | null,
  groups: string[],
): Map<string, { note: string; noteUpdatedAt: string }> {
  const notes = new Map<string, { note: string; noteUpdatedAt: string }>();
  if (!canUseBoard(groups, viewer)) return notes;
  const isAdmin = groups.includes('admins');
  for (const m of members) {
    if (m.status !== 'approved' || !m.isPublic || !m.note?.trim()) continue;
    if (!isAdmin && m.gradYear !== viewer?.gradYear) continue;
    notes.set(m.id, { note: m.note, noteUpdatedAt: m.noteUpdatedAt ?? '' });
  }
  return notes;
}

// 会員の一覧に、見てよい人の近況だけを足す
export function toPublicMembersWithNotes(
  members: BoardMember[],
  viewer: BoardMember | null,
  groups: string[],
): (PublicMember & { note?: string; noteUpdatedAt?: string })[] {
  const notes = notesForViewer(members, viewer, groups);
  return members
    .flatMap((m) => toPublicMembers([m]).map((p) => ({ ...p, ...notes.get(m.id) })))
    .sort(byYearThenName);
}

export type YearSummary = { year: number; members: number; recent: number };

// 入口に出す、卒業年ごとの登録人数と最近の書き込みの数。どちらも0の年は入れない。
// 数えるのは承認済みの人。posts は、数えたい期間の書き込みと返事
export function toYearSummaries(members: BoardMember[], posts: PostRow[]): YearSummary[] {
  const approved = members.filter((m) => m.status === 'approved');
  const live = posts.filter((p) => !p.deleted);
  const years = [...new Set([...approved, ...live].map((x) => x.gradYear))].sort((a, b) => a - b);
  return years
    .map((year) => {
      const all = approved.filter((m) => m.gradYear === year);
      const counted = all.length >= SMALL_YEAR ? all : all.filter((m) => m.isPublic);
      return { year, members: counted.length, recent: live.filter((p) => p.gradYear === year).length };
    })
    .filter((y) => y.members > 0 || y.recent > 0);
}

// since より後の、自分の卒業年の自分以外の書き込みがある人に送る
export function weeklyRecipients(
  members: BoardMember[],
  posts: PostRow[],
  since: string,
): { email: string; gradYear: number; count: number }[] {
  const fresh = posts.filter((p) => !p.deleted && p.createdAt > since);
  return members.flatMap((m) => {
    if (m.status !== 'approved' || m.boardMail === false || !m.email) return [];
    const count = fresh.filter((p) => p.gradYear === m.gradYear && p.authorId !== m.id).length;
    return count > 0 ? [{ email: m.email, gradYear: m.gradYear, count }] : [];
  });
}
