import {
  AdminGetUserCommand,
  AdminRemoveUserFromGroupCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import type { AppSyncIdentityCognito } from 'aws-lambda';
import { validateProfile } from '../../../src/validation';
import type { Schema } from '../../data/resource';
import { createDataClient, throwIfErrors } from '../shared/data-client';
import { needsReapproval } from '../shared/member-logic';

const cognito = new CognitoIdentityProviderClient();
const dataClient = createDataClient();

// 自分の登録を作る・直す。会長が承認の材料にするので、メールは本人の申告ではなく、確認済みのログインのメールを入れる
export const handler: Schema['saveMyRegistration']['functionHandler'] = async (event) => {
  const { sub, username } = event.identity as AppSyncIdentityCognito;
  const { name, gradYear, seminar, isPublic, shareContacts } = event.arguments;
  const input = { name, seminar, isPublic, shareContacts: shareContacts ?? '' };
  if (validateProfile({ ...input, gradYear: String(gradYear) }, new Date().getFullYear())) {
    return { ok: false, reason: 'invalid' };
  }

  const userRef = { UserPoolId: process.env.USER_POOL_ID, Username: username };
  const user = await cognito.send(new AdminGetUserCommand(userRef));
  const attribute = (key: string) => user.UserAttributes?.find((a) => a.Name === key)?.Value;
  const email = attribute('email');
  if (!email || attribute('email_verified') !== 'true') {
    return { ok: false, reason: 'emailNotVerified' };
  }

  // 本人の番号（sub）を id にして、1人1件にする
  const client = await dataClient;
  const found = await client.models.Member.get({ id: sub });
  throwIfErrors(found.errors, '会員の情報を読めませんでした');
  const fields = { ...input, gradYear, email };
  if (!found.data) {
    const created = await client.models.Member.create({ id: sub, owner: `${sub}::${username}`, ...fields });
    throwIfErrors(created.errors, '会員の情報を作れませんでした');
    return { ok: true, email };
  }

  let status = found.data.status;
  if (needsReapproval(found.data, fields)) {
    await cognito.send(new AdminRemoveUserFromGroupCommand({ ...userRef, GroupName: 'members' }));
    status = null;
  }
  const updated = await client.models.Member.update({ id: sub, ...fields, status });
  throwIfErrors(updated.errors, '会員の情報を直せませんでした');
  return { ok: true, email, status };
};
