// 送る前の入力の確かめ。問題があれば、画面に出す日本語の文を1つ返す
export type ProfileInput = {
  name: string;
  gradYear: string;
  seminar: string;
  isPublic: boolean;
  shareContacts: string;
};

export type InquiryInput = { name: string; email: string; body: string };

// 登録できる最初の卒業年
export const FIRST_YEAR = 1950;

// 日本語入力のままの全角の数字も、数字として読む。西暦4桁でなければ null
export function parseGradYear(text: string): number | null {
  const normalized = text.normalize('NFKC').trim();
  return /^\d{4}$/.test(normalized) ? Number(normalized) : null;
}

export function validateProfile(input: ProfileInput, thisYear: number): string | null {
  if (!input.name.trim()) return '名前を入れてください';
  if (input.name.length > 100) return '名前は100文字までにしてください';
  const year = parseGradYear(input.gradYear);
  if (year === null) return '卒業年は西暦の数字で入れてください（例：2008）';
  if (year < FIRST_YEAR || year > thisYear) {
    return `卒業年は${FIRST_YEAR}年から${thisYear}年のあいだで入れてください`;
  }
  if (!input.seminar.trim()) {
    return '卒業研究室（ゼミ）を入れてください。分からなければ「不明」と入れてください';
  }
  if (input.seminar.length > 100) return '卒業研究室（ゼミ）は100文字までにしてください';
  if (input.shareContacts.length > 200) return '知らせてもよい連絡先は200文字までにしてください';
  return null;
}

// 長さの上限は amplify/data/resource.ts の Inquiry と合わせる
export function validateInquiry(input: InquiryInput): string | null {
  if (!input.name.trim()) return '名前を入れてください';
  if (input.name.length > 100) return '名前は100文字までにしてください';
  const email = input.email.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'メールアドレスを正しく入れてください';
  if (!input.body.trim()) return '問い合わせの内容を入れてください';
  if (input.body.length > 2000) return '問い合わせの内容は2000文字までにしてください';
  return null;
}
