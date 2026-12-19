import { defineAuth } from '@aws-amplify/backend';

// 管理画面に入れるのは admins グループの人だけ。新規登録は backend.ts で止めている
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ['admins'],
});
