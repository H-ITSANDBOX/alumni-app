import type { BoardYearSummary } from './board';
import { FIRST_YEAR } from './validation';

// 掲示板の入口に、はじめから並べる最初の卒業年（会長の決定）。これより前は、押すと出る
export const FIRST_SHOWN_YEAR = 1990;

export type Decade = { label: string; years: number[] };

// 日本時間の今年。登録で入れられる卒業年の上限と同じ
export const thisYear = (now = new Date()): number => new Date(now.getTime() + 9 * 60 * 60 * 1000).getUTCFullYear();

// from 年から to 年までを、年代ごとに分ける
export function toDecades(from: number, to: number): Decade[] {
  const decades: Decade[] = [];
  for (let year = from; year <= to; year++) {
    const label = `${Math.floor(year / 10) * 10}年代`;
    const last = decades[decades.length - 1];
    if (last?.label === label) last.years.push(year);
    else decades.push({ label, years: [year] });
  }
  return decades;
}

export const recentDecades = (now?: Date): Decade[] => toDecades(FIRST_SHOWN_YEAR, thisYear(now));
export const olderDecades = (): Decade[] => toDecades(FIRST_YEAR, FIRST_SHOWN_YEAR - 1);

// 最近の書き込みの数を、入口の色の濃さ3段に分ける
export type Heat = 'none' | 'some' | 'busy';
export const BUSY_FROM = 5;
export const toHeat = (recent: number): Heat => (recent >= BUSY_FROM ? 'busy' : recent > 0 ? 'some' : 'none');

// 選んだ年の合計（年代ごとの見出しと、全体に使う）
export function sumYears(summaries: BoardYearSummary[], years?: number[]) {
  const picked = years ? summaries.filter((s) => years.includes(s.year)) : summaries;
  return {
    members: picked.reduce((n, s) => n + s.members, 0),
    recent: picked.reduce((n, s) => n + s.recent, 0),
    yearsWithMembers: picked.filter((s) => s.members > 0).length,
  };
}
