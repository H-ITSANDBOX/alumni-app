// 管理画面の「学科の50年」の文章（1行に「年｜出来事」）を読む。読めない行は出さない
export type TimelineEntry = { year: string; event: string };

export function parseTimeline(text: string): TimelineEntry[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const m = line.match(/^([^｜|]*)[｜|](.*)$/);
    if (!m) return [];
    const year = m[1].trim();
    const event = m[2].trim();
    return year && event ? [{ year, event }] : [];
  });
}
