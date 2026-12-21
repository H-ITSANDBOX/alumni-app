import { currentReadAuthMode, getClient, throwIfErrors } from './api';

// 画面からお知らせを読み書きするときは、必ずこのファイルの関数を使う
export type Notice = { id: string; title: string; body: string; publishedAt: string };

export type NoticeInput = { id?: string; title: string; body: string; publishedAt: string };

function toNotice(n: { id: string; title: string; body: string; publishedAt: string }): Notice {
  return { id: n.id, title: n.title, body: n.body, publishedAt: n.publishedAt };
}

export function sortNewestFirst(notices: Notice[]): Notice[] {
  return [...notices].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

// 誰でも読める（ログイン不要）
export async function listNotices(): Promise<Notice[]> {
  const authMode = await currentReadAuthMode();
  const all: Notice[] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: Awaited<ReturnType<ReturnType<typeof getClient>['models']['Notice']['list']>> =
      await getClient().models.Notice.list({ nextToken, authMode });
    throwIfErrors(res.errors);
    all.push(...res.data.map(toNotice));
    nextToken = res.nextToken;
  } while (nextToken);
  return sortNewestFirst(all);
}

export async function getNotice(id: string): Promise<Notice | null> {
  const res = await getClient().models.Notice.get({ id }, { authMode: await currentReadAuthMode() });
  throwIfErrors(res.errors);
  return res.data ? toNotice(res.data) : null;
}

// ここから下は admins グループでログインしている人だけが使える
export async function saveNotice(input: NoticeInput): Promise<Notice> {
  const fields = { title: input.title, body: input.body, publishedAt: input.publishedAt };
  const res = input.id
    ? await getClient().models.Notice.update({ id: input.id, ...fields }, { authMode: 'userPool' })
    : await getClient().models.Notice.create(fields, { authMode: 'userPool' });
  throwIfErrors(res.errors);
  if (!res.data) {
    throw new Error('保存できませんでした');
  }
  return toNotice(res.data);
}

export async function deleteNotice(id: string): Promise<void> {
  const res = await getClient().models.Notice.delete({ id }, { authMode: 'userPool' });
  throwIfErrors(res.errors);
}
