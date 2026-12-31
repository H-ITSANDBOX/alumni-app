import { Link, type Href } from 'expo-router';
import { useContext, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { loadBoardAccess } from '../boardAccess';
import type { MEMBER_NAV } from '../hp/content';
import { COLORS, SIZES } from '../hp/theme';
import { memberNavItems } from '../memberNav';
import { webFont } from './webStyle';

// ログイン後の画面の下に固定するメニュー。承認された人にだけ出る
export function MemberNav({ current }: { current: (typeof MEMBER_NAV)[number]['key'] }) {
  const [items, setItems] = useState<typeof MEMBER_NAV>([]);
  const insets = useContext(SafeAreaInsetsContext);

  useEffect(() => {
    // 承認された直後でも出るように、ログイン情報を取り直して確かめる
    loadBoardAccess(true)
      .then((access) => setItems(memberNavItems(access)))
      .catch(() => setItems([]));
  }, []);

  if (items.length === 0) return null;
  return (
    <View testID="member-nav" role="navigation" style={[styles.nav, { paddingBottom: insets?.bottom ?? 0 }]}>
      {items.map((item) => {
        const selected = item.key === current;
        return (
          // 行き来しても画面が積み重ならないように、前に開いた画面があればそこまで戻る
          <Link key={item.key} href={item.href as Href} dismissTo asChild>
            <Pressable
              role="link"
              accessibilityLabel={item.label}
              aria-selected={selected}
              // asChild の中には、1つにまとめた見た目を渡す決まり
              style={StyleSheet.flatten([styles.item, selected && styles.current])}
            >
              <Text style={[styles.label, selected && styles.currentLabel]}>{item.label}</Text>
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', backgroundColor: COLORS.white, borderTopWidth: SIZES.border, borderColor: COLORS.navy },
  // 幅320でも5つの項目が1行ずつに入るように、文字の長さに合わせて分ける
  item: {
    flexGrow: 1,
    minHeight: 52,
    paddingHorizontal: 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 4,
    borderTopColor: COLORS.white,
  },
  current: { borderTopColor: COLORS.navy },
  label: { ...webFont, color: COLORS.navy, fontSize: SIZES.small },
  currentLabel: { fontWeight: '900' },
});
