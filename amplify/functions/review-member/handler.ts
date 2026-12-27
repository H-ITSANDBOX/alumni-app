import {
  AdminAddUserToGroupCommand,
  AdminRemoveUserFromGroupCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import type { Schema } from '../../data/resource';
import { createDataClient, eraseBoardDataOf, throwIfErrors } from '../shared/data-client';
import { usernameFromOwner } from '../shared/member-logic';

const cognito = new CognitoIdentityProviderClient();
const dataClient = createDataClient();

// 登録の承認・却下・承認の取り消し（承認済みの人の却下）。呼べるのは admins だけ（data/resource.ts の認可で止めている）
export const handler: Schema['reviewMember']['functionHandler'] = async (event) => {
  const { memberId, decision } = event.arguments;
  if (decision !== 'approve' && decision !== 'reject') {
    return { ok: false, status: 'badDecision' };
  }
  const client = await dataClient;
  const found = await client.models.Member.get({ id: memberId });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  if (!found.data) {
    return { ok: false, status: 'notFound' };
  }

  // 先にグループを変える。途中で止まっても、状態は前のまま残り、もう一度押せる。
  // 却下では、承認が途中で止まってグループにだけ入っていた人も外れる（入っていない人を外してもエラーにならない）
  const target = {
    UserPoolId: process.env.USER_POOL_ID,
    Username: usernameFromOwner(found.data.owner),
    GroupName: 'members',
  };
  if (decision === 'approve') {
    await cognito.send(new AdminAddUserToGroupCommand(target));
  } else {
    await cognito.send(new AdminRemoveUserFromGroupCommand(target));
  }
  const status = decision === 'approve' ? 'approved' : 'rejected';
  // 却下と承認の取り消しでは、掲示板の書き込み・通報・近況も消す。前の状態は見ない
  // （承認のあと名前などを直して承認待ちに戻った人にも、書いたものがある）。
  // 状態を変える前に片付けるので、途中で止まっても状態は前のまま残り、もう一度押せる
  const rejected = decision === 'reject';
  if (rejected) await eraseBoardDataOf(client, memberId);
  const updated = await client.models.Member.update({
    id: memberId,
    status,
    ...(rejected ? { note: null, noteUpdatedAt: null } : {}),
  });
  throwIfErrors(updated.errors, '承認の状態を保存できませんでした');
  return { ok: true, status };
};
