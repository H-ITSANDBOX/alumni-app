import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../data/resource';
import type { PostRow } from './board-logic';

// 関数の中からデータを読み書きする窓口。接続先は Amplify が環境変数で渡す
type DataClientEnv = Parameters<typeof getAmplifyDataClientConfig>[0];

export async function createDataClient(): Promise<DataClient> {
  const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(process.env as unknown as DataClientEnv);
  Amplify.configure(resourceConfig, libraryOptions);
  return generateClient<Schema>();
}

export type DataClient = ReturnType<typeof generateClient<Schema>>;

// エラーの中身（入力された個人情報を含むことがある）はログに出さない
export function throwIfErrors(errors: readonly { errorType?: string }[] | undefined, what: string) {
  if (errors && errors.length > 0) {
    throw new Error(`${what}（${errors[0].errorType ?? '不明'}）`);
  }
}

type MemberPage = {
  data: Schema['Member']['type'][];
  nextToken?: string | null;
  errors?: readonly { errorType?: string }[];
};

// 会員の情報を、ページ送りしながら最後まで読む
export async function listAllMembers(client: DataClient) {
  const all: Schema['Member']['type'][] = [];
  let nextToken: string | null | undefined;
  do {
    const page: MemberPage = await client.models.Member.list({
      nextToken,
      limit: 500,
    });
    throwIfErrors(page.errors, '会員の情報を読めませんでした');
    all.push(...page.data);
    nextToken = page.nextToken;
  } while (nextToken);
  return all;
}

type Page<T> = {
  data: T[];
  nextToken?: string | null;
  errors?: readonly { errorType?: string }[];
};

// 1つの卒業年の書き込みと返事を、ページ送りしながら最後まで読む。since があれば、それより後だけ
export async function listAllBoardPosts(client: DataClient, gradYear: number, since?: string): Promise<PostRow[]> {
  const all: PostRow[] = [];
  let nextToken: string | null | undefined;
  do {
    const page: Page<Schema['BoardPost']['type']> = await client.models.BoardPost.listBoardPostsByYear(
      since ? { gradYear, createdAt: { gt: since } } : { gradYear },
      { nextToken, limit: 500 },
    );
    throwIfErrors(page.errors, '掲示板を読めませんでした');
    all.push(...(page.data as PostRow[]));
    nextToken = page.nextToken;
  } while (nextToken);
  return all;
}

// 通報を、ページ送りしながら最後まで読む
export async function listAllBoardReports(client: DataClient) {
  const all: Schema['BoardReport']['type'][] = [];
  let nextToken: string | null | undefined;
  do {
    const page: Page<Schema['BoardReport']['type']> = await client.models.BoardReport.list({ nextToken, limit: 500 });
    throwIfErrors(page.errors, '通報を読めませんでした');
    all.push(...page.data);
    nextToken = page.nextToken;
  } while (nextToken);
  return all;
}
