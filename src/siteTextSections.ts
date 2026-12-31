// 文章を「【見出し】」だけの行で区切る。公開ページで、区切りごとに下線つきの見出しを付けて出す
export type TextSection = { title: string | null; body: string };
export function splitTextSections(text: string): TextSection[] {
  const sections: TextSection[] = [];
  let current: { title: string | null; lines: string[] } = { title: null, lines: [] };
  const flush = () => {
    const body = current.lines.join('\n').trim();
    if (current.title !== null || body) sections.push({ title: current.title, body });
  };
  for (const line of text.split('\n')) {
    const m = line.trim().match(/^【(.+)】$/);
    if (m) {
      flush();
      current = { title: m[1], lines: [] };
    } else current.lines.push(line);
  }
  flush();
  return sections;
}
