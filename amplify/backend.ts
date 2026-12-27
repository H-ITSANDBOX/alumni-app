import { defineBackend } from '@aws-amplify/backend';
import { Tags } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { boardApi } from './functions/board-api/resource';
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
