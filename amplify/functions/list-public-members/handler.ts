import type { Schema } from '../../data/resource';
import { createDataClient, listAllMembers } from '../shared/data-client';
import { toPublicMembers } from '../shared/member-logic';

const dataClient = createDataClient();

// 会員の一覧。呼べるのは承認された会員と会長だけ（data/resource.ts の認可で止めている）
export const handler: Schema['listPublicMembers']['functionHandler'] = async () =>
  toPublicMembers(await listAllMembers(await dataClient));
