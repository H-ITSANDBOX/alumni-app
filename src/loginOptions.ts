// Web（とパソコンで動かす確認のスクリプト）のログインの方式。既定の方式（SRP：パスワードを送らずに照合する）を使う。
// スマホのアプリでは loginOptions.native.ts が代わりに使われる
export type LoginOptions = { authFlowType: 'USER_PASSWORD_AUTH' } | undefined;
export const LOGIN_OPTIONS: LoginOptions = undefined;
