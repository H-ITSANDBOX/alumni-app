import type { LoginOptions } from './loginOptions';

// スマホのアプリのログインの方式。既定の方式（SRP）は専用の部品で計算するが、その部品は Expo Go に入っていない。
// そこで、パスワードを（暗号化された通信の中で）そのまま送る方式を使う
export const LOGIN_OPTIONS: LoginOptions = { authFlowType: 'USER_PASSWORD_AUTH' };
