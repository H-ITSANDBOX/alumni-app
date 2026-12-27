import type { AppSyncIdentityCognito } from 'aws-lambda';
import type { Schema } from '../../data/resource';
import { createDataClient, listAllMembers, throwIfErrors } from '../shared/data-client';
import { toPublicMembersWithNotes } from '../shared/board-logic';
import { canSeeMemberList } from '../shared/member-logic';

const dataClient = createDataClient();

// 会員の一覧。グループは data/resource.ts の認可で確かめている。
// 承認を取り消された人のログイン情報は最長1時間残るので、いまの承認の状態もここで確かめる
export const handler: Schema['listPublicMembers']['functionHandler'] = async (event) => {
  const { sub, groups } = event.identity as AppSyncIdentityCognito;
  const client = await dataClient;
  const me = await client.models.Member.get({ id: sub });
  throwIfErrors(me.errors, '会員の情報を読めませんでした');
  if (!canSeeMemberList(groups ?? [], me.data?.status)) {
    throw new Error('Unauthorized');
  }
  // 近況は、同じ卒業年の人（会長はどの年も）にだけ付ける
  return toPublicMembersWithNotes(await listAllMembers(client), me.data, groups ?? []);
};
