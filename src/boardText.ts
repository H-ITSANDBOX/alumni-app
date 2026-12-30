import { POST_MAX } from '../amplify/functions/shared/board-logic';

// 掲示板の読む画面と書く画面で、同じ言葉を使うための文
const RETRY = 'できませんでした。もう一度押してください';
// 裏側が断った理由を、画面に出す日本語にする
export const REASONS: Record<string, string> = {
  empty: '本文を入力してください',
  tooLong: `${POST_MAX}字までにしてください`,
  badParent: '返事を付けられませんでした。開き直して確かめてください',
  notFound: '書き込みが見つかりませんでした。開き直して確かめてください',
  notAllowed: 'この操作はできません',
};
export const errorMessage = (e: unknown) => (e instanceof Error && REASONS[e.message]) || RETRY;

type Author = { authorName: string; authorGradYear: number | null; authorSeminar: string };
export const authorLine = (p: Author) =>
  p.authorName ? `${p.authorName}（${p.authorGradYear}年卒・${p.authorSeminar}）` : '';
