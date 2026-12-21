import { defineBackend } from '@aws-amplify/backend';
import { Tags } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { deleteMyRegistration } from './functions/delete-my-registration/resource';
import { listPublicMembers } from './functions/list-public-members/resource';
import { reviewMember } from './functions/review-member/resource';

const backend = defineBackend({ auth, data, reviewMember, listPublicMembers, deleteMyRegistration });

// すべてのリソースに付けるタグ。参加者の試し場所では ALUMNI_OWNER（SSO のユーザー名）を Owner に入れる
Tags.of(backend.stack).add('Project', 'alumni-hub');
Tags.of(backend.stack).add('ManagedBy', 'claude-code');
const owner = process.env.ALUMNI_OWNER;
if (owner) {
  Tags.of(backend.stack).add('Owner', owner);
}

// ログインの操作の権限を、必要な関数に1つずつだけ渡す。
// auth/resource.ts の access で渡すと、auth と data が互いを待ち合って作れなくなるため、ここで渡す
const { userPool } = backend.auth.resources;
const cognitoActions = [
  [backend.reviewMember, 'cognito-idp:AdminAddUserToGroup'],
  [backend.deleteMyRegistration, 'cognito-idp:AdminDeleteUser'],
] as const;
for (const [fn, action] of cognitoActions) {
  fn.addEnvironment('USER_POOL_ID', userPool.userPoolId);
  fn.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: [action], resources: [userPool.userPoolArn] }));
}
