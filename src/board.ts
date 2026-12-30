import type { Thread, YearSummary } from '../amplify/functions/shared/board-logic';
import { getClient, throwIfErrors } from './api';

// 画面から掲示板を使うときは、必ずこのファイルの関数を使う
export type BoardThread = Thread;
export type BoardYearSummary = YearSummary;
export type BoardPage = { year: number | null; threads: BoardThread[]; nextToken: string | null };
export type BoardReport = { id: string; postId: string; postBody: string; postGradYear: number; createdAt: string };

const userPool = { authMode: 'userPool' } as const;

type Result = { data: { ok: boolean; reason?: string | null } | null; errors?: readonly unknown[] };

// 裏側が断ったときは、理由（tooLong など）をそのまま失敗の文にする
function throwIfRefused(res: Result) {
  throwIfErrors(res.errors);
  if (!res.data?.ok) {
    throw new Error(res.data?.reason ?? '不明');
  }
}

// gradYear を選ばなければ、自分の卒業年が返る
export async function loadBoard(gradYear?: number, nextToken?: string): Promise<BoardPage> {
  const res = await getClient().queries.listBoard(
    { gradYear: gradYear ?? null, nextToken: nextToken ?? null },
    userPool,
  );
  throwIfErrors(res.errors);
  if (!res.data) {
    throw new Error('掲示板を読めませんでした');
  }
  const { year, threads, nextToken: next } = res.data;
  return {
    year: year ?? null,
    threads: threads.map((t) => ({
      ...t,
      authorGradYear: t.authorGradYear ?? null,
      replies: t.replies.map((r) => ({ ...r, authorGradYear: r.authorGradYear ?? null })),
    })),
    nextToken: next ?? null,
  };
}

// 卒業年ごとの登録人数と、最近の書き込みの数。何も無い年は入っていない
export async function loadBoardYears(): Promise<BoardYearSummary[]> {
  const res = await getClient().queries.listBoardYears(userPool);
  throwIfErrors(res.errors);
  if (!res.data) throw new Error('卒業年ごとの様子を読めませんでした');
  return res.data.map(({ year, members, recent }) => ({ year, members, recent }));
}

// parentId を付けると返事になる
export async function postToBoard(body: string, parentId?: string): Promise<void> {
  throwIfRefused(
    await getClient().mutations.createBoardPost({ body: body.trim(), parentId: parentId ?? null }, userPool),
  );
}

export async function deleteFromBoard(postId: string): Promise<void> {
  throwIfRefused(await getClient().mutations.deleteBoardPost({ postId }, userPool));
}

export async function reportPost(postId: string): Promise<void> {
  throwIfRefused(await getClient().mutations.reportBoardPost({ postId }, userPool));
}

// ここから下は admins だけが使える
export async function listReports(): Promise<BoardReport[]> {
  const res = await getClient().queries.listBoardReports(userPool);
  throwIfErrors(res.errors);
  return (res.data ?? []).map(({ id, postId, postBody, postGradYear, createdAt }) => ({
    id,
    postId,
    postBody,
    postGradYear,
    createdAt,
  }));
}

export async function resolveReport(reportId: string, removePost: boolean): Promise<void> {
  throwIfRefused(await getClient().mutations.resolveBoardReport({ reportId, removePost }, userPool));
}
