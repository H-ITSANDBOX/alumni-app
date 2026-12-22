import { defineAuth } from '@aws-amplify/backend';

// 登録は誰でも自分でできる（メールの確認コードつき）。
// admins は会長、members は会長が登録を承認した卒業生。どちらにもいない人は「承認待ち」
export const auth = defineAuth({
  loginWith: {
    email: {
      // 登録のときと、パスワードを忘れたときの両方で、この文面が届く
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: '【同窓会アプリ】確認コードのお知らせ',
      verificationEmailBody: (createCode) =>
        `法政大学 経営システム工学科・経営工学科 同窓会のアプリです。<br><br>確認コード：${createCode()}<br><br>この番号を、アプリの「確認コード」の欄に入れてください。お心当たりがない場合は、このメールを消してください。`,
    },
  },
  groups: ['admins', 'members'],
});
