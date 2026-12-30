// 裏側の権限が設計どおりかを、実際の裏側（sandbox）に対して確かめる。
//   お知らせ：ゲストは読めるが書けない／admins でない人は書けない／admins は読めて、書ける・直せる・消せる
//   登録：自分で始められる／自分の分だけ読める／自分で承認済みにできない／承認・一覧・取り消しは決めた人だけ
//   会員の一覧：公開を選んだ承認済みの人の、名前・卒業年・ゼミだけが出る
//   問い合わせ・HP の文章：読める人と書ける人が決めたとおり
//   掲示板・近況：承認された会員が自分の卒業年だけ読み書きできる／取り消し・退会で書き込みが消える
// 使い方（会長か確認役が実行）：
//   $env:AWS_PROFILE='alumni-sb-admin'; npx tsx scripts/check-auth.ts
// 試験用のユーザーとデータは最後に必ず消す。パスワードは画面にもログにも出さない。
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Amplify } from 'aws-amplify';
import { signIn, signOut } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../amplify/data/resource';
import { DELETED_TEXT } from '../amplify/functions/shared/board-logic';
import { login, startRegistration } from '../src/auth';
import { deleteFromBoard, loadBoard, loadBoardYears, postToBoard } from '../src/board';
import { deleteInquiry, listInquiries, sendInquiry } from '../src/inquiries';
import {
  clearMemberNote,
  deleteMyRegistration,
  getMyMember,
  listAllMembers,
  listPublicMembers,
  reviewMember,
  saveMyMember,
  saveMyNote,
} from '../src/members';
import { getNotice, listNotices } from '../src/notices';

const outputs = JSON.parse(readFileSync(new URL('../amplify_outputs.json', import.meta.url), 'utf8'));
Amplify.configure(outputs);
const client = generateClient<Schema>();
const poolId: string = outputs.auth.user_pool_id;
const region: string = outputs.auth.aws_region;

function aws(args: string[]) {
  return execFileSync('aws', [...args, '--region', region, '--output', 'json'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
}

const results: { name: string; ok: boolean; detail?: string }[] = [];
function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? '期待どおり' : '期待と違う'}：${name}${detail ? `（${detail}）` : ''}`);
}

// 断られる（エラーになる）ことを確かめる。通信の失敗を合格にしないよう、権限のエラーだけを合格にする
async function recordDenied(name: string, action: () => Promise<unknown>) {
  try {
    const res = (await action()) as { data?: unknown; errors?: unknown[] } | undefined;
    if (!res?.errors?.length) {
      record(name, false, 'できてしまった');
      return;
    }
    throw new Error(JSON.stringify(res.errors));
  } catch (e) {
    // 複数の会員の情報が混ざりうるので、エラーの中身は出さない
    const denied = /Unauthorized|Not Authorized/i.test((e as Error).message);
    record(name, denied, denied ? undefined : '権限とは別のエラー');
  }
}

const userPool = { authMode: 'userPool' } as const;

// 第1段階：登録・会員の一覧・問い合わせ・HP の文章
async function checkMembers(stamp: number, password: string) {
  const mail = (who: string) => `check-auth-${who}-${stamp}@example.com`;
  const [admin, open, hidden, waiting, unverified] = ['admin', 'open', 'hidden', 'waiting', 'unverified'].map(mail);
  const users = [admin, open, hidden, waiting, unverified];
  const as = async <T>(email: string, action: () => Promise<T>): Promise<T> => {
    await signIn({ username: email, password });
    try {
      return await action();
    } finally {
      await signOut();
    }
  };
  const profile = (name: string, isPublic: boolean) => ({
    name: `${name}${stamp}`,
    gradYear: '2008',
    seminar: '試験ゼミ',
    isPublic,
    shareContacts: `LINE-${name}-${stamp}`,
  });
  const groupsOf = (email: string): string =>
    aws(['cognito-idp', 'admin-list-groups-for-user', '--user-pool-id', poolId, '--username', email]);

  try {
    for (const u of users) {
      const verified = `Name=email_verified,Value=${u !== unverified}`;
      aws(['cognito-idp', 'admin-create-user', '--user-pool-id', poolId, '--username', u, '--message-action', 'SUPPRESS',
        '--user-attributes', `Name=email,Value=${u}`, verified]);
      aws(['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', u, '--password', password, '--permanent']);
    }
    aws(['cognito-idp', 'admin-add-user-to-group', '--user-pool-id', poolId, '--username', admin, '--group-name', 'admins']);

    // ゲスト
    await recordDenied('ゲストは登録の情報を読めない', () => client.models.Member.list());
    await recordDenied('ゲストは登録の情報を作れない', () =>
      client.models.Member.create({ name: 'x', gradYear: 2008, seminar: 'x', email: admin, isPublic: true, owner: 'x' }),
    );
    await recordDenied('ゲストは会員の一覧を見られない', () => client.queries.listPublicMembers());
    await sendInquiry({ name: '試験', email: waiting, body: `権限確認 ${stamp}` });
    record('ゲストは問い合わせを送れる', true);
    await recordDenied('ゲストは問い合わせを読めない', () => client.models.Inquiry.list());
    const long = await client.models.Inquiry.create({ name: '試験', email: waiting, body: 'あ'.repeat(2001) });
    record('長すぎる問い合わせは裏側でも断る', Boolean(long.errors?.length) && !long.data);
    const text = await client.models.SiteText.get({ key: 'intro' });
    record('ゲストは HP の文章を読める', !text.errors?.length);
    await recordDenied('ゲストは HP の文章を書けない', () => client.models.SiteText.create({ key: `check-${stamp}`, body: 'x' }));

    // 登録した人（承認待ち）
    await as(hidden, () => saveMyMember(profile('hidden', false)));
    const waitingId = await as(waiting, async () => (await saveMyMember(profile('waiting', true))).id);
    const openId = await as(open, async () => {
      const first = await saveMyMember(profile('open', true));
      await saveMyMember(profile('open', true));
      const rows = await client.models.Member.list(userPool);
      record('2回送っても、登録の情報は1人1件のまま', rows.data.length === 1 && rows.data[0].id === first.id);
      record('登録した直後は承認待ちになる', first.status === 'pending');
      await recordDenied('本人は、自分を承認済みに書き換えられない', () =>
        client.models.Member.update({ id: first.id, status: 'approved' }, userPool),
      );
      await recordDenied('本人は、裏側の処理を通さずに登録を作れない（メールや状態を偽れない）', () =>
        client.models.Member.create(
          { name: 'x', gradYear: 2008, seminar: 'x', email: 'other@example.com', isPublic: true, owner: 'x', status: 'approved' },
          userPool,
        ),
      );
      await recordDenied('本人は、メールを別のものに書き換えられない', () =>
        client.models.Member.update({ id: first.id, email: 'other@example.com' }, userPool),
      );
      record('登録のメールは、ログインのメールになる', rows.data[0].email === open);
      await recordDenied('本人は、登録を他人のものに付け替えられない', () =>
        client.models.Member.update({ id: first.id, owner: 'someone::someone' }, userPool),
      );
      record('書き換えに失敗したあとも、承認待ちのまま', (await getMyMember())?.status === 'pending');
      const other = await client.models.Member.get({ id: waitingId }, userPool);
      record('本人は、ほかの人の登録の情報を読めない', !other.data);
      await recordDenied('承認待ちの人は会員の一覧を見られない', () => client.queries.listPublicMembers(userPool));
      await recordDenied('承認待ちの人は承認できない', () =>
        client.mutations.reviewMember({ memberId: first.id, decision: 'approve' }, userPool),
      );
      await recordDenied('承認待ちの人は問い合わせを読めない', () => client.models.Inquiry.list(userPool));
      await recordDenied('承認待ちの人は HP の文章を書けない', () =>
        client.models.SiteText.create({ key: `check-${stamp}`, body: 'x' }, userPool),
      );
      return first.id;
    });

    await as(unverified, async () => {
      const res = await client.mutations.saveMyRegistration(
        { name: 'x', gradYear: 2008, seminar: 'x', isPublic: true },
        userPool,
      );
      record('確認していないメールでは登録できない', res.data?.ok === false && res.data.reason === 'emailNotVerified');
      const bad = await client.mutations.saveMyRegistration(
        { name: '', gradYear: 1000, seminar: 'x', isPublic: true },
        userPool,
      );
      record('正しくない内容は裏側でも断る', bad.data?.ok === false && bad.data.reason === 'invalid');
    });

    // 会長
    await as(admin, async () => {
      const hiddenId = (await listAllMembers()).find((m) => m.email === hidden)?.id ?? '';
      await reviewMember(openId, 'approve');
      await reviewMember(hiddenId, 'approve');
      const status = (await listAllMembers()).find((m) => m.id === openId)?.status;
      record('会長が承認すると、承認済みになり会員のグループに入る', status === 'approved' && groupsOf(open).includes('"members"'));
      record('会長は自分の登録を消せない', (await deleteMyRegistration()) === 'admin');
      const mine = (await listInquiries()).filter((q) => q.email === waiting);
      for (const q of mine) await deleteInquiry(q.id);
      record('会長は問い合わせを読めて、消せる', mine.length === 1);
      const key = `check-${stamp}`;
      const w = await client.models.SiteText.create({ key, body: 'x' }, userPool);
      const d = await client.models.SiteText.delete({ key }, userPool);
      record('会長は HP の文章を書ける', !w.errors?.length && !d.errors?.length);
    });

    // 承認された会員
    await as(open, async () => {
      const list = await listPublicMembers();
      const json = JSON.stringify(await client.queries.listPublicMembers(userPool));
      const has = (word: string) => json.includes(`${word}${stamp}`);
      record('会員の一覧に、公開を選んだ承認済みの人が出る', list.some((m) => m.name === `open${stamp}`));
      record('会員の一覧に、公開しない人と承認待ちの人は出ない', !has('hidden') && !has('waiting'));
      record('会員の一覧に、メールと連絡先は入らない', !/@example\.com|LINE-/.test(json));
      const other = await client.models.Member.get({ id: waitingId }, userPool);
      record('承認された会員も、ほかの人の登録の情報を直接は読めない', !other.data);
      await recordDenied('承認された会員は承認できない', () =>
        client.mutations.reviewMember({ memberId: waitingId, decision: 'approve' }, userPool),
      );
    });

    // 承認のあとの変更と、承認の取り消し
    await as(open, async () => {
      const kept = await saveMyMember({ ...profile('open', true), shareContacts: '変えた連絡先' });
      record('連絡先だけを変えても、承認済みのまま', kept.status === 'approved');
      const changed = await saveMyMember(profile('renamed', true));
      record('承認のあとで名前を変えると、承認待ちに戻る', changed.status === 'pending');
      // このときのログイン情報には、まだ会員のグループが入っている
      await recordDenied('承認待ちに戻った人は、ログインし直す前でも一覧を見られない', () =>
        client.queries.listPublicMembers(userPool),
      );
    });
    record('承認待ちに戻った人は、会員のグループから外れる', !groupsOf(open).includes('"members"'));
    await as(admin, async () => {
      const all = await listAllMembers();
      const hiddenId = all.find((m) => m.email === hidden)?.id ?? '';
      await reviewMember(hiddenId, 'reject');
      record('会長が承認を取り消すと、会員のグループから外れる', !groupsOf(hidden).includes('"members"'));
      await reviewMember(waitingId, 'reject');
      record('承認待ちの人も却下できる', (await listAllMembers()).find((m) => m.id === waitingId)?.status === 'rejected');
    });
    await as(hidden, () =>
      recordDenied('承認を取り消された人は、会員の一覧を見られない', () => client.queries.listPublicMembers(userPool)),
    );

    // 登録の取り消し
    await signIn({ username: waiting, password });
    const deleted = await deleteMyRegistration();
    await signOut().catch(() => undefined);
    let userGone = false;
    try {
      aws(['cognito-idp', 'admin-get-user', '--user-pool-id', poolId, '--username', waiting]);
    } catch (e) {
      userGone = /UserNotFoundException/.test(String((e as { stderr?: string }).stderr));
    }
    const left = await as(admin, listAllMembers);
    record(
      '登録を消すと、本人の情報とログインだけが消える',
      deleted === 'done' && userGone && !left.some((m) => m.email === waiting) && left.some((m) => m.email === open),
    );
  } finally {
    await signOut().catch(() => undefined);
    try {
      await as(admin, async () => {
        for (const m of (await listAllMembers()).filter((x) => users.includes(x.email))) {
          await client.models.Member.delete({ id: m.id }, userPool);
        }
        for (const q of (await listInquiries()).filter((x) => users.includes(x.email))) await deleteInquiry(q.id);
      });
    } catch {
      console.log('  ※試験用のデータを消しきれませんでした。管理画面で check-auth の登録と問い合わせを確かめてください');
    }
    for (const u of users) {
      try {
        aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', u]);
      } catch {
        // 取り消しの確認で消えた人と、作る前に止まった場合は消すものがない
      }
    }
  }
}

// 第2段階-1：卒業年の掲示板と近況
async function checkBoard(stamp: number, password: string) {
  const mail = (who: string) => `check-auth-board-${who}-${stamp}@example.com`;
  const [admin, a, b, c, waiting] = ['admin', 'a', 'b', 'c', 'waiting'].map(mail);
  const users = [admin, a, b, c, waiting];
  const as = async <T>(email: string, action: () => Promise<T>): Promise<T> => {
    await signIn({ username: email, password });
    try {
      return await action();
    } finally {
      await signOut();
    }
  };
  const profile = (name: string, gradYear: string) => ({
    name: `${name}${stamp}`,
    gradYear,
    seminar: '試験ゼミ',
    isPublic: true,
    shareContacts: '',
  });
  // 本文にはすべて stamp を入れる（片付けで探せるように）
  const text = (what: string) => `権限確認 ${what} ${stamp}`;
  // 作った書き込みの番号。消した形の行は本文が空になるので、作ってすぐ控える
  const postIds: string[] = [];
  const post = async (body: string) => {
    await postToBoard(body);
    const found = (await loadBoard()).threads.find((t) => t.body === body);
    if (!found) throw new Error('書いた書き込みが掲示板に出ません');
    postIds.push(found.id);
    return found.id;
  };
  const thread = async (id: string, gradYear?: number) => (await loadBoard(gradYear)).threads.find((t) => t.id === id);
  const erased = (t: { deleted: boolean; body: string } | undefined) => Boolean(t?.deleted) && t?.body === DELETED_TEXT;

  try {
    for (const u of users) {
      aws(['cognito-idp', 'admin-create-user', '--user-pool-id', poolId, '--username', u, '--message-action', 'SUPPRESS',
        '--user-attributes', `Name=email,Value=${u}`, 'Name=email_verified,Value=true']);
      aws(['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', u, '--password', password, '--permanent']);
    }
    aws(['cognito-idp', 'admin-add-user-to-group', '--user-pool-id', poolId, '--username', admin, '--group-name', 'admins']);

    const aId = await as(a, async () => (await saveMyMember(profile('boardA', '2008'))).id);
    const bId = await as(b, async () => (await saveMyMember(profile('boardB', '2008'))).id);
    await as(c, () => saveMyMember(profile('boardC', '1995')));
    await as(waiting, () => saveMyMember(profile('boardP', '2008')));
    await as(admin, async () => {
      const all = await listAllMembers();
      for (const email of [a, b, c]) await reviewMember(all.find((m) => m.email === email)?.id ?? '', 'approve');
    });

    // 承認待ち
    await as(waiting, async () => {
      await recordDenied('承認待ちの人は掲示板を読めない', () => client.queries.listBoard({}, userPool));
      await recordDenied('承認待ちの人は掲示板に書けない', () =>
        client.mutations.createBoardPost({ body: text('承認待ち') }, userPool),
      );
      await recordDenied('承認待ちの人は近況を書けない', () =>
        client.mutations.saveMyNote({ note: text('承認待ちの近況') }, userPool),
      );
    });

    const noteA = text('Aの近況');
    const noteB = text('Bの近況');
    const noteC = text('Cの近況');
    await as(a, () => saveMyNote(noteA));
    await as(b, () => saveMyNote(noteB));
    await as(c, () => saveMyNote(noteC));
    // 一覧に、その文の近況が出ているか
    const listed = async (note: string) => (await listPublicMembers()).some((m) => m.note === note);

    const { deletedId, keptId } = await as(a, async () => {
      const ids = { deletedId: await post(text('Aが消す書き込み')), keptId: await post(text('Aが残す書き込み')) };
      await recordDenied('会員は掲示板の表を直接読めない', () => client.models.BoardPost.list(userPool));
      await recordDenied('会員は掲示板の表に直接は作れない', () =>
        client.models.BoardPost.create({ gradYear: 2008, body: text('直接の作成') }, userPool),
      );
      await recordDenied('会員は通報の表を直接読めない', () => client.models.BoardReport.list(userPool));
      await recordDenied('会員は通報の表に直接は作れない', () =>
        client.models.BoardReport.create({ postId: text('直接の通報'), reporterId: 'x' }, userPool),
      );
      const list = await listPublicMembers();
      const find = (name: string) => list.find((m) => m.name === `${name}${stamp}`);
      record('同じ卒業年の人の近況は、会員の一覧に出る', find('boardB')?.note === noteB);
      const other = find('boardC');
      record(
        'ほかの卒業年の人の近況は、会員の一覧に出ない',
        Boolean(other) && !other?.note && !JSON.stringify(list).includes(noteC),
      );
      await recordDenied('会員は、ほかの人の近況を消せない', () =>
        client.mutations.clearMemberNote({ memberId: bId }, userPool),
      );
      record('断られたあとも、近況は残っている', await listed(noteB));
      return ids;
    });

    // 会長が近況を消す。あとの確認のために、B はもう一度書く
    await as(admin, () => clearMemberNote(bId));
    await as(a, async () => {
      record('会長が消した近況は、同じ卒業年の会員の一覧に出ない', !(await listed(noteB)));
    });
    await as(b, () => saveMyNote(noteB));

    const bPostId = await as(b, async () => {
      record('同じ卒業年の会員は、書き込みを読める', (await thread(deletedId))?.body === text('Aが消す書き込み'));
      const res = await client.mutations.deleteBoardPost({ postId: deletedId }, userPool);
      record(
        'ほかの人の書き込みは消せない',
        !res.errors?.length && res.data?.ok === false && res.data.reason === 'notAllowed' &&
          (await thread(deletedId))?.deleted === false,
      );
      return post(text('Bの書き込み'));
    });

    await as(c, async () => {
      const own = await loadBoard();
      const asked = await loadBoard(2008);
      const has = (page: typeof own, id: string) => page.threads.some((t) => t.id === id);
      record('年を選ばなければ、自分の卒業年の書き込みだけが出る', own.year === 1995 && !has(own, keptId));
      record('会員は、ほかの卒業年の掲示板を読める', asked.year === 2008 && has(asked, keptId) && has(asked, bPostId));
      const years = await loadBoardYears();
      record(
        '会員は、卒業年ごとの登録人数と書き込みの数を読める',
        (years.find((y) => y.year === 2008)?.recent ?? 0) >= 2,
      );
      const reply = await client.mutations.createBoardPost({ body: text('ほかの年への返事'), parentId: keptId }, userPool);
      record(
        'ほかの卒業年の書き込みに返事は付けられない',
        !reply.errors?.length && reply.data?.ok === false && reply.data.reason === 'badParent',
      );
      const removed = await client.mutations.deleteBoardPost({ postId: keptId }, userPool);
      record('ほかの卒業年の書き込みは消せない', !removed.errors?.length && removed.data?.ok === false);
      const res = await client.mutations.reportBoardPost({ postId: keptId }, userPool);
      record('ほかの卒業年の書き込みも通報できる', !res.errors?.length && res.data?.ok === true);
    });

    await as(a, () => deleteFromBoard(deletedId));
    await as(b, async () => {
      record('本人は書き込みを消せて、「消されました」になる', erased(await thread(deletedId)));
    });

    // 承認待ちに戻った直後：ログイン情報にはまだ会員のグループがあるので、board-api 自身の承認の確認を確かめられる
    await as(b, async () => {
      const changed = await saveMyMember(profile('boardB-renamed', '2008'));
      record('掲示板の確認：名前を変えた人は承認待ちに戻る', changed.status === 'pending');
      await recordDenied('承認待ちに戻った直後（ログインし直す前）でも、掲示板を読めない', () =>
        client.queries.listBoard({}, userPool),
      );
      await recordDenied('承認待ちに戻った直後（ログインし直す前）でも、卒業年ごとの様子を読めない', () =>
        client.queries.listBoardYears(userPool),
      );
      await recordDenied('承認待ちに戻った直後（ログインし直す前）でも、掲示板に書けない', () =>
        client.mutations.createBoardPost({ body: text('承認待ちに戻った直後') }, userPool),
      );
      await recordDenied('承認待ちに戻った直後（ログインし直す前）でも、近況を書けない', () =>
        client.mutations.saveMyNote({ note: text('承認待ちに戻った直後の近況') }, userPool),
      );
    });

    // 承認の取り消し。B は承認待ちに戻っているので、承認済みにしてから取り消す
    await as(admin, () => reviewMember(bId, 'approve'));
    await as(a, async () => {
      record('取り消す前は、承認した人の近況が会員の一覧に出る', await listed(noteB));
    });
    await as(admin, () => reviewMember(bId, 'reject'));
    await as(a, async () => {
      record('承認を取り消された人の書き込みは「消されました」になる', erased(await thread(bPostId)));
      record('承認を取り消された人の近況は、会員の一覧に出ない', !(await listed(noteB)));
    });
    await as(admin, async () => {
      const revoked = (await listAllMembers()).find((m) => m.id === bId);
      record('承認を取り消された人の近況は、登録からも消える', revoked?.note === '');
    });
    await as(b, () =>
      recordDenied('承認を取り消された人は、掲示板を読めない', () => client.queries.listBoard({}, userPool)),
    );

    // 退会
    await signIn({ username: a, password });
    const left = await deleteMyRegistration();
    await signOut().catch(() => undefined);
    await as(admin, async () => {
      record('退会した人の書き込みは「消されました」になる', left === 'done' && erased(await thread(keptId, 2008)));
      // 同じ卒業年の会員がもう残っていないので、会長の側から確かめる
      const all = await listAllMembers();
      record('退会した人の近況は残らない', left === 'done' && !all.some((m) => m.id === aId || m.note === noteA));
    });
  } finally {
    await signOut().catch(() => undefined);
    try {
      await as(admin, () => cleanUpBoard(String(stamp), users, postIds));
    } catch {
      // データが残ったまま「すべて期待どおり」にしない
      record('掲示板の試験用のデータを消せた', false, 'check-auth の登録・書き込み・通報を確かめてください');
    }
    for (const u of users) {
      try {
        aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', u]);
      } catch {
        // 退会の確認で消えた人と、作る前に止まった場合は消すものがない
      }
    }
  }
}

// 掲示板の試験用のデータを、行ごと消す。admins でログインした状態で呼ぶ
async function cleanUpBoard(stamp: string, users: string[], postIds: string[]) {
  const ids = new Set(postIds);
  let nextToken: string | null | undefined;
  do {
    const res: Awaited<ReturnType<typeof client.models.BoardPost.list>> = await client.models.BoardPost.list({
      filter: { body: { contains: stamp } },
      nextToken,
      ...userPool,
    });
    if (res.errors?.length) throw new Error('書き込みを読めません');
    for (const p of res.data) ids.add(p.id);
    nextToken = res.nextToken;
  } while (nextToken);

  const members = (await listAllMembers()).filter((m) => users.includes(m.email));
  const reporters = new Set(members.map((m) => m.id));
  do {
    const res: Awaited<ReturnType<typeof client.models.BoardReport.list>> = await client.models.BoardReport.list({
      nextToken,
      ...userPool,
    });
    if (res.errors?.length) throw new Error('通報を読めません');
    for (const r of res.data) {
      if (!ids.has(r.postId) && !reporters.has(r.reporterId) && !r.postId.includes(stamp)) continue;
      const deleted = await client.models.BoardReport.delete({ id: r.id }, userPool);
      if (deleted.errors?.length) throw new Error('通報を消せません');
    }
    nextToken = res.nextToken;
  } while (nextToken);

  for (const id of ids) {
    const deleted = await client.models.BoardPost.delete({ id }, userPool);
    if (deleted.errors?.length) throw new Error('書き込みを消せません');
  }
  for (const m of members) {
    const deleted = await client.models.Member.delete({ id: m.id }, userPool);
    if (deleted.errors?.length) throw new Error('登録を消せません');
  }
}

async function main() {
  // 1. ゲストは読める
  const list = await client.models.Notice.list();
  record('ゲストはお知らせを読める', !list.errors?.length, list.errors?.[0]?.message);

  // 2. ゲストは書けない
  const created = await client.models.Notice.create({
    title: '権限確認（消してよい）',
    body: 'ゲストが書けてしまった場合だけ残る',
    publishedAt: new Date().toISOString(),
  });
  record('ゲストはお知らせを作れない', Boolean(created.errors?.length) && !created.data);
  if (created.data) {
    console.log(`  ※ゲストが作れてしまったお知らせ id=${created.data.id}。管理画面から消してください`);
  }

  // 3. 自分で登録を始められる（確認コードの段階まで進み、確認するまではログインできない）
  const stamp = Date.now();
  const email = `check-auth-${stamp}@example.com`;
  const memberEmail = `check-auth-member-${stamp}@example.com`;
  const newcomer = `check-auth-new-${stamp}@example.com`;
  const password = `Aa1!${randomBytes(12).toString('base64url')}`;
  try {
    const step = await startRegistration(newcomer, password);
    record('自分で登録を始められる（確認コードの段階まで）', step === 'needCode', step);
    record('確認コードを入れるまで、ログインできない', (await login(newcomer, password)) === 'needCode');
  } catch (e) {
    record('自分で登録を始められる（確認コードの段階まで）', false, (e as Error).name);
  } finally {
    try {
      aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', newcomer]);
    } catch {
      // 登録できなかった場合は消すものがない
    }
  }

  // 4〜7. 試験ユーザー（admins と、admins でない会員）を作って確かめ、最後に必ず消す
  const users = [email, memberEmail];
  try {
    for (const u of users) {
      aws(['cognito-idp', 'admin-create-user', '--user-pool-id', poolId, '--username', u, '--message-action', 'SUPPRESS']);
      aws(['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', u, '--password', password, '--permanent']);
    }
    aws(['cognito-idp', 'admin-add-user-to-group', '--user-pool-id', poolId, '--username', email, '--group-name', 'admins']);

    // 4. admins は作れて、ログインしたまま（画面と同じ関数で）一覧と詳細を読める
    await signIn({ username: email, password });
    const c = await client.models.Notice.create(
      { title: '権限確認（消してよい）', body: 'admins の書き込み確認', publishedAt: new Date().toISOString() },
      { authMode: 'userPool' },
    );
    const id = c.data?.id;
    record('admins はお知らせを作れる', Boolean(id) && !c.errors?.length, c.errors?.[0]?.message);
    try {
      const l = await listNotices();
      const g = id ? await getNotice(id) : null;
      record('ログインした admins は一覧と詳細を読める', l.some((n) => n.id === id) && Boolean(g));
    } catch (e) {
      record('ログインした admins は一覧と詳細を読める', false, (e as Error).message);
    }
    await signOut();

    // 5. ゲストは直せない・消せない
    if (id) {
      const gu = await client.models.Notice.update({ id, title: 'ゲストが直した' });
      record('ゲストはお知らせを直せない', Boolean(gu.errors?.length) && !gu.data);
      const gd = await client.models.Notice.delete({ id });
      record('ゲストはお知らせを消せない', Boolean(gd.errors?.length) && !gd.data);
    }

    // 6. admins でない会員は書けない
    // スマホのアプリと同じ方式（パスワードをそのまま送る）でもログインできる（src/loginOptions.native.ts）
    const phone = await signIn({ username: memberEmail, password, options: { authFlowType: 'USER_PASSWORD_AUTH' } });
    record('スマホのアプリの方式でもログインできる', phone.isSignedIn);
    const mc = await client.models.Notice.create(
      { title: '権限確認（消してよい）', body: '会員が書けてしまった場合だけ残る', publishedAt: new Date().toISOString() },
      { authMode: 'userPool' },
    );
    record('admins でない会員はお知らせを作れない', Boolean(mc.errors?.length) && !mc.data);
    if (mc.data) console.log(`  ※会員が作れてしまったお知らせ id=${mc.data.id}。管理画面から消してください`);
    await signOut();

    // 7. admins は直せる・消せる（試験用のお知らせを片付ける）
    await signIn({ username: email, password });
    const u = id ? await client.models.Notice.update({ id, title: '権限確認（更新）' }, { authMode: 'userPool' }) : null;
    const d = id ? await client.models.Notice.delete({ id }, { authMode: 'userPool' }) : null;
    record(
      'admins は直す・消すができる',
      Boolean(id) && !u?.errors?.length && !d?.errors?.length,
      u?.errors?.[0]?.message ?? d?.errors?.[0]?.message,
    );
    await signOut();
  } finally {
    for (const u of users) {
      try {
        aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', u]);
      } catch {
        // 作る前に止まった場合は消すものがない
      }
    }
  }

  await checkMembers(stamp, password);
  await checkBoard(stamp, password);

  const failed = results.filter((r) => !r.ok).length;
  console.log(failed === 0 ? 'すべて期待どおりでした' : `${failed} 件が期待と違いました`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('確認の途中で止まりました：', (e as Error).message);
  process.exit(1);
});
