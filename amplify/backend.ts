import { defineBackend } from '@aws-amplify/backend';
import { Tags } from 'aws-cdk-lib';
import { auth } from './auth/resource';
import { data } from './data/resource';

const backend = defineBackend({ auth, data });

// すべてのリソースに付けるタグ。参加者の試し場所では ALUMNI_OWNER（SSO のユーザー名）を Owner に入れる
Tags.of(backend.stack).add('Project', 'alumni-hub');
Tags.of(backend.stack).add('ManagedBy', 'claude-code');
const owner = process.env.ALUMNI_OWNER;
if (owner) {
  Tags.of(backend.stack).add('Owner', owner);
}

// 自分での新規登録を止める（ユーザーは会長が作る）
backend.auth.resources.cfnResources.cfnUserPool.adminCreateUserConfig = {
  allowAdminCreateUserOnly: true,
};
