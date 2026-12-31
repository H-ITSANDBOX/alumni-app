// 色などの見た目の値はこのファイルだけに書く（DOM の部品が使う src/v0/global.css の @theme も同じ値にする）
// HP の色。紺が土台、オレンジは大事なボタン・バッジ・数字だけの差し色
export const COLORS = {
  navy: '#1F3A93',
  orange: '#F39800',
  onOrange: '#14254F', // オレンジの上の文字。白は明るさの差が足りない
  text: '#222222',
  muted: '#555555',
  bg: '#FFFFFF',
  softNavy: '#EEF1FB',
  softOrange: '#FFF6E5',
  deepNavy: '#14254F', // 濃い紺
  paleNavy: '#EEF1F9', // 薄い紺の地
  midNavy: '#C9D3F2', // 掲示板の「書き込みがある年」の地
  danger: '#B03A2E',
  note: '#666666', // お知らせの日付
  line: '#BBBBBB', // 入力欄などの枠
  rule: '#DDDDDD', // 一覧の区切り線
  white: '#FFFFFF',
} as const;

// 方眼紙の線
export const GRID = {
  major: 'rgba(31,58,147,0.09)',
  minor: 'rgba(31,58,147,0.04)',
  majorSize: 120,
  minorSize: 24,
} as const;

// 大きさの決まり
export const SIZES = { body: 16, small: 14, tap: 44, border: 2, maxWidth: 1240 } as const;

// 書体（Web。Expo Go では端末の書体を使う）
export const FONTS = {
  web: "'Zen Kaku Gothic New', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
  cssImport:
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&display=swap',
} as const;
