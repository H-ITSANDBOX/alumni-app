import {
  AdminDeleteUserCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import type { AppSyncIdentityCognito } from 'aws-lambda';
import type { Schema } from '../../data/resource';
import { createDataClient, eraseBoardDataOf, throwIfErrors } from '../shared/data-client';
import { canDeleteRegistration } from '../shared/member-logic';

const cognito = new CognitoIdentityProviderClient();
const dataClient = createDataClient();

// 自分の登録を消す。消す相手は、必ずログインの証明から決める（引数では受け取らない）
export const handler: Schema['deleteMyRegistration']['functionHandler'] = async (event) => {
  const { sub, username, groups } = event.identity as AppSyncIdentityCognito;
  if (!canDeleteRegistration(groups ?? [])) {
    return { ok: false, reason: 'admin' };
  }

  const client = await dataClient;
  // 掲示板の書き込みと通報、会員の情報、ログインの順に消す。
  // ログインは最後に消す。途中で止まってもログインはできるので、もう一度消せる
  await eraseBoardDataOf(client, sub);
  const found = await client.models.Member.get({ id: sub });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  if (found.data) {
    const deleted = await client.models.Member.delete({ id: sub });
    throwIfErrors(deleted.errors, '会員の情報を消せませんでした');
  }
  await cognito.send(new AdminDeleteUserCommand({ UserPoolId: process.env.USER_POOL_ID, Username: username }));
  return { ok: true };
};
