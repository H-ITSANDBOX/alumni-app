import { defineBackend, secret } from '@aws-amplify/backend';
import { Stack, Tags } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { EmailIdentity, Identity } from 'aws-cdk-lib/aws-ses';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { boardApi } from './functions/board-api/resource';
import { boardWeeklyMail } from './functions/board-weekly-mail/resource';
import { deleteMyRegistration } from './functions/delete-my-registration/resource';
import { listPublicMembers } from './functions/list-public-members/resource';
import { reviewMember } from './functions/review-member/resource';
import { saveMyRegistration } from './functions/save-my-registration/resource';

const backend = defineBackend({
  auth,
  data,
  saveMyRegistration,
  reviewMember,
  listPublicMembers,
  deleteMyRegistration,
  boardApi,
  boardWeeklyMail,
});

// すべてのリソースに付けるタグ。参加者の試し場所では ALUMNI_OWNER（SSO のユーザー名）を Owner に入れる
Tags.of(backend.stack).add('Project', 'alumni-hub');
Tags.of(backend.stack).add('ManagedBy', 'claude-code');
const owner = process.env.ALUMNI_OWNER;
if (owner) {
  Tags.of(backend.stack).add('Owner', owner);
}

// ログインの操作の権限を、必要な関数に必要な分だけ渡す。
// auth/resource.ts の access で渡すと、auth と data が互いを待ち合って作れなくなるため、ここで渡す
const { userPool } = backend.auth.resources;
const cognitoActions = [
  { fn: backend.saveMyRegistration, actions: ['cognito-idp:AdminGetUser', 'cognito-idp:AdminRemoveUserFromGroup'] },
  {
    fn: backend.reviewMember,
    actions: ['cognito-idp:AdminAddUserToGroup', 'cognito-idp:AdminRemoveUserFromGroup'],
  },
  { fn: backend.deleteMyRegistration, actions: ['cognito-idp:AdminDeleteUser'] },
];
for (const { fn, actions } of cognitoActions) {
  fn.addEnvironment('USER_POOL_ID', userPool.userPoolId);
  fn.resources.lambda.addToRolePolicy(new PolicyStatement({ actions, resources: [userPool.userPoolArn] }));
}

// メール（週1回の掲示板の知らせと、会長への通報の知らせ）。送り主のドメインが決まるまでは MAIL_DOMAIN を入れない。
// 入れないあいだは MAIL_FROM が空なので送られず、通知先の秘密の値も要らない
const mailDomain = process.env.MAIL_DOMAIN;
if (mailDomain) {
  const mailStack = Stack.of(backend.boardApi.resources.lambda);
  new EmailIdentity(mailStack, 'MailDomain', { identity: Identity.domain(mailDomain) });
  const identityArn = mailStack.formatArn({ service: 'ses', resource: 'identity', resourceName: mailDomain });
  // メールに書くアプリのアドレス。Amplify Hosting では、公開するブランチの URL になる
  const { APP_URL, AWS_BRANCH, AWS_APP_ID } = process.env;
  const appUrl = APP_URL ?? (AWS_BRANCH && AWS_APP_ID ? `https://${AWS_BRANCH}.${AWS_APP_ID}.amplifyapp.com` : '');
  for (const fn of [backend.boardApi, backend.boardWeeklyMail]) {
    fn.addEnvironment('MAIL_FROM', `info@${mailDomain}`);
    fn.addEnvironment('APP_URL', appUrl);
    fn.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ['ses:SendEmail'], resources: [identityArn] }));
  }
  // 会長の通知先は、リポジトリに書かない
  backend.boardApi.addEnvironment('ADMIN_NOTIFY_EMAIL', secret('ADMIN_NOTIFY_EMAIL'));
}

// スマホのアプリ（Expo Go）では、パスワードをそのまま送る方式でログインする（src/auth.ts の login）。
// Cognito の既定に、その方式（ALLOW_USER_PASSWORD_AUTH）を1つ足す
backend.auth.resources.cfnResources.cfnUserPoolClient.explicitAuthFlows = [
  'ALLOW_CUSTOM_AUTH',
  'ALLOW_REFRESH_TOKEN_AUTH',
  'ALLOW_USER_SRP_AUTH',
  'ALLOW_USER_PASSWORD_AUTH',
];

// 本番の個人情報を守る：過去35日の好きな時点に戻せる（PITR）ようにし、表とユーザーを誤って消せないようにする。
// 練習環境（sandbox）は片付けられるように、本番（Amplify Hosting の branch）だけに入れる
if (backend.stack.node.tryGetContext('amplify-backend-type') === 'branch') {
  for (const table of Object.values(backend.data.resources.cfnResources.amplifyDynamoDbTables)) {
    table.pointInTimeRecoveryEnabled = true;
    table.deletionProtectionEnabled = true;
  }
  backend.auth.resources.cfnResources.cfnUserPool.deletionProtection = 'ACTIVE';
}
