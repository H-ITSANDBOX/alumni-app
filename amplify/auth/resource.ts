import { defineAuth } from '@aws-amplify/backend';

// 登録は誰でも自分でできる（メールの確認コードつき）。
// admins は会長、members は会長が登録を承認した卒業生。どちらにもいない人は「承認待ち」
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ['admins', 'members'],
});
