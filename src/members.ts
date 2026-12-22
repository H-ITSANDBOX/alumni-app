import { getCurrentUser } from 'aws-amplify/auth';
import type { Schema } from '../amplify/data/resource';
import { getClient, throwIfErrors } from './api';
import { parseGradYear, type ProfileInput } from './validation';

// 会員の情報を読み書きするときは、必ずこのファイルの関数を使う
export type MemberStatus = 'pending' | 'approved' | 'rejected';
export type MyMember = {
  id: string;
  name: string;
  gradYear: number;
  seminar: string;
  email: string;
  isPublic: boolean;
  shareContacts: string;
  status: MemberStatus;
};
export type PublicMember = { name: string; gradYear: number; seminar: string };

type Row = Schema['Member']['type'];
const userPool = { authMode: 'userPool' } as const;

function toStatus(status: string | null | undefined): MemberStatus {
  return status === 'approved' || status === 'rejected' ? status : 'pending';
}

function toMyMember(m: Row): MyMember {
  return {
    id: m.id,
    name: m.name,
    gradYear: m.gradYear,
    seminar: m.seminar,
    email: m.email,
    isPublic: m.isPublic,
    shareContacts: m.shareContacts ?? '',
    status: toStatus(m.status),
  };
}

export async function getMyMember(): Promise<MyMember | null> {
  const { userId } = await getCurrentUser();
  const res = await getClient().models.Member.get({ id: userId }, userPool);
  throwIfErrors(res.errors);
  return res.data ? toMyMember(res.data) : null;
}

// 自分の登録を作る・直す。1人1件にすることと、確認済みのメールを入れることは、裏側の処理が受け持つ
export async function saveMyMember(input: ProfileInput): Promise<MyMember> {
  const fields = {
    name: input.name.trim(),
    gradYear: parseGradYear(input.gradYear) ?? 0,
    seminar: input.seminar.trim(),
    isPublic: input.isPublic,
    shareContacts: input.shareContacts.trim(),
  };
  const { userId } = await getCurrentUser();
  const res = await getClient().mutations.saveMyRegistration(fields, userPool);
  throwIfErrors(res.errors);
  if (!res.data?.ok) {
    throw new Error(`保存できませんでした（${res.data?.reason ?? '不明'}）`);
  }
  return { id: userId, ...fields, email: res.data.email ?? '', status: toStatus(res.data.status) };
}

// 'admin' は「会長のアカウントなので消さなかった」
export async function deleteMyRegistration(): Promise<'done' | 'admin'> {
  const res = await getClient().mutations.deleteMyRegistration(userPool);
  throwIfErrors(res.errors);
  if (res.data?.ok) return 'done';
  if (res.data?.reason === 'admin') return 'admin';
  throw new Error('登録を消せませんでした');
}

// 承認された会員と会長だけが使える
export async function listPublicMembers(): Promise<PublicMember[]> {
  const res = await getClient().queries.listPublicMembers(userPool);
  throwIfErrors(res.errors);
  return (res.data ?? []).map(({ name, gradYear, seminar }) => ({ name, gradYear, seminar }));
}

// ここから下は admins だけが使える
export async function listAllMembers(): Promise<MyMember[]> {
  const all: Row[] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: Awaited<ReturnType<ReturnType<typeof getClient>['models']['Member']['list']>> =
      await getClient().models.Member.list({ nextToken, ...userPool });
    throwIfErrors(res.errors);
    all.push(...res.data);
    nextToken = res.nextToken;
  } while (nextToken);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toMyMember);
}

// 承認済みの人に 'reject' を使うと、承認の取り消しになる
export async function reviewMember(id: string, decision: 'approve' | 'reject'): Promise<void> {
  const res = await getClient().mutations.reviewMember({ memberId: id, decision }, userPool);
  throwIfErrors(res.errors);
  if (!res.data?.ok) {
    throw new Error(`承認の状態を変えられませんでした（${res.data?.status ?? '不明'}）`);
  }
}
