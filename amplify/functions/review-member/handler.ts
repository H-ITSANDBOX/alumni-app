import {
  AdminAddUserToGroupCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import type { Schema } from '../../data/resource';
import { createDataClient, throwIfErrors } from '../shared/data-client';
import { usernameFromOwner } from '../shared/member-logic';

const cognito = new CognitoIdentityProviderClient();
const dataClient = createDataClient();

// 登録の承認・却下。呼べるのは admins だけ（data/resource.ts の認可で止めている）
export const handler: Schema['reviewMember']['functionHandler'] = async (event) => {
  const { memberId, decision } = event.arguments;
  if (decision !== 'approve' && decision !== 'reject') {
    return { ok: false, status: 'badDecision' };
  }
  const client = await dataClient;
  const found = await client.models.Member.get({ id: memberId });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  if (!found.data?.owner) {
    return { ok: false, status: 'notFound' };
  }

  if (decision === 'approve') {
    // 先にグループに入れる。途中で止まっても「承認待ち」のまま残り、もう一度承認できる
    await cognito.send(
      new AdminAddUserToGroupCommand({
        UserPoolId: process.env.USER_POOL_ID,
        Username: usernameFromOwner(found.data.owner),
        GroupName: 'members',
      }),
    );
  }
  const status = decision === 'approve' ? 'approved' : 'rejected';
  const updated = await client.models.Member.update({ id: memberId, status });
  throwIfErrors(updated.errors, '承認の状態を保存できませんでした');
  return { ok: true, status };
};
