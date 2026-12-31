import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { COLORS, FONTS, GRID, SIZES } from '../hp/theme';

// Web だけの書き方はここにまとめる。Expo Go（ネイティブ）では白地と端末の書体になる
const isWeb = Platform.OS === 'web';

const line = (to: 'right' | 'bottom', color: string) => `linear-gradient(to ${to}, ${color} 1px, transparent 1px)`;
const size = (px: number) => `${px}px ${px}px`;

// 方眼紙の地
export const gridBackground: ViewStyle = isWeb
  ? ({
      backgroundColor: COLORS.white,
      backgroundImage: [
        line('right', GRID.major),
        line('bottom', GRID.major),
        line('right', GRID.minor),
        line('bottom', GRID.minor),
      ].join(', '),
      backgroundSize: [GRID.majorSize, GRID.majorSize, GRID.minorSize, GRID.minorSize].map(size).join(', '),
    } as ViewStyle)
  : { backgroundColor: COLORS.white };

export const webFont: TextStyle = isWeb ? { fontFamily: FONTS.web } : {};
export const monoFont: TextStyle = isWeb ? { fontFamily: FONTS.mono } : {};

const FONT_LINK_ID = 'hp-web-fonts';

// Web 書体の読み込み（何度呼んでも1回だけ）
export function ensureWebFonts(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById(FONT_LINK_ID)) return;
  const link = document.createElement('link');
  link.id = FONT_LINK_ID;
  link.rel = 'stylesheet';
  link.href = FONTS.cssImport;
  document.head.appendChild(link);
}

// ログイン後の画面の見出しの下の線（ネイティブは端末の見出しの影のまま）
export const headerLine: ViewStyle = isWeb ? { borderBottomWidth: SIZES.border, borderBottomColor: COLORS.navy } : {};
