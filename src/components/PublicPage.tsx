import { Link, type Href } from 'expo-router';
import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { getSession } from '../auth';
import { HOME, PUBLIC_CRUMB_HOME, PUBLIC_CRUMB_SEP, PUBLIC_NAV, PUBLIC_NAV_CTA, PUBLIC_PAGES, type PageLink, type PublicPageKey } from '../hp/content';
import { COLORS, SIZES } from '../hp/theme';
import { SITE } from '../site';
import { gridBackground, monoFont, webFont } from './webStyle';

// これより広い画面は、帯を1行にし、要点の表を題の右に置く
const WIDE = 768;
// これより広い画面は、関連する項目を本文の右に置く（狭いと本文の下）
const WIDEST = 1024;

export function publicCta(signedIn: boolean): { label: string; href: string } {
  return signedIn ? PUBLIC_NAV_CTA.signedIn : PUBLIC_NAV_CTA.signedOut;
}

function BarLink({ href, label, style }: { href: string; label: string; style: object | object[] }) {
  return (
    <Link href={href as Href} style={StyleSheet.flatten([styles.link, style])}>
      {label}
    </Link>
  );
}

// 本文の1つの区切り。下線つきの見出しと、その下の中身
export function PublicSection({ title, children }: { title: string; children: ReactNode }) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.section}>
      <Text role="heading" aria-level={2} style={[styles.subHead, width >= WIDE && styles.subHeadWide]}>
        {title}
      </Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

// 関連する項目。押せる行の右に矢印
function RelatedLinks({ links }: { links: PageLink[] }) {
  return (
    <View testID="links" style={styles.links}>
      {links.map((l) => (
        <Link key={l.href} href={l.href as Href} asChild>
          <Pressable role="link" aria-label={l.label} style={styles.linkRow}>
            <Text style={styles.linkLabel}>{l.label}</Text>
            <Text style={styles.linkArrow} aria-hidden>
              {'→'}
            </Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

// 誰でも見られるページの共通の枠。上の帯・パンくず・題と要点の表・中身と関連する項目・下の帯
// links を渡すと、content.ts の関連する項目の代わりにそれを出す（登録の途中の画面など）
export function PublicPage({ page, links, children }: { page: PublicPageKey; links?: PageLink[]; children: ReactNode }) {
  const { title, lead, facts } = PUBLIC_PAGES[page];
  const related = links ?? PUBLIC_PAGES[page].links;
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const widest = width >= WIDEST;
  const insets = useContext(SafeAreaInsetsContext);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    getSession()
      .then((s) => setSignedIn(s.signedIn))
      .catch(() => setSignedIn(false));
  }, []);

  const cta = publicCta(signedIn);
  // オレンジは画面に1つだけ。仲間の募集は自分のボタンがあり、登録の画面の「登録」は今いる画面なので塗らない
  const accent = page !== 'join' && page !== 'register';
  const gutter = { paddingHorizontal: wide ? 32 : 20 };
  // iPhone は contentInsetAdjustmentBehavior が空けるので、Android だけ上下の端を空ける
  const edges = Platform.OS === 'android' && insets ? { paddingTop: insets.top, paddingBottom: insets.bottom } : null;

  const nav = (
    <View style={styles.nav}>
      {PUBLIC_NAV.map((n) => (
        <BarLink key={n.href} href={n.href} label={n.label} style={styles.navLink} />
      ))}
    </View>
  );

  return (
    <ScrollView
      testID="page"
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, gridBackground, edges]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.bar}>
        <View style={[styles.inner, gutter, styles.barRow]}>
          <BarLink href="/" label={SITE.shortName} style={styles.brand} />
          <View style={styles.barRight}>
            {wide ? nav : null}
            <BarLink href={cta.href} label={cta.label} style={[styles.cta, accent ? styles.ctaAccent : styles.ctaPlain]} />
          </View>
        </View>
        {wide ? null : <View style={[styles.narrowNav, gutter]}>{nav}</View>}
      </View>

      <View style={[styles.inner, gutter, styles.head]}>
        <View style={styles.crumbs}>
          <BarLink href="/" label={PUBLIC_CRUMB_HOME} style={styles.crumbLink} />
          <Text style={styles.crumbSep}>{PUBLIC_CRUMB_SEP}</Text>
          <Text style={styles.crumbHere}>{title}</Text>
        </View>
        <View style={[styles.box, wide && styles.boxWide]}>
          <View style={[styles.boxMain, wide && styles.boxMainWide]}>
            <Text role="heading" aria-level={1} style={[styles.title, wide && styles.titleWide, width < 360 && styles.titleSmall]}>
              {title}
            </Text>
            {lead ? (
              <Text testID="lead" style={styles.lead}>
                {lead}
              </Text>
            ) : null}
          </View>
          {facts.length > 0 ? (
            <View testID="facts" style={[styles.facts, wide ? styles.factsWide : styles.factsNarrow]}>
              {facts.map((f) => (
                <View key={f.label} style={[styles.fact, !wide && styles.factNarrow]}>
                  <Text style={styles.factLabel}>{f.label}</Text>
                  <Text style={styles.factValue}>{f.value}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        <View style={styles.dimension} aria-hidden>
          <View style={styles.dimensionLine} />
        </View>
      </View>

      <View style={[styles.inner, gutter, styles.main, widest && styles.mainWidest]}>
        <View style={[styles.body, widest && styles.bodyWidest]}>{children}</View>
        {related.length > 0 ? (
          <View style={widest ? styles.asideWidest : styles.aside}>
            <RelatedLinks links={related} />
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={[styles.inner, gutter, styles.footerRow]}>
          <Text style={styles.footerName}>{SITE.name}</Text>
          <View style={styles.nav}>
            {HOME.footerLinks.map((l) => (
              <BarLink key={l.href} href={l.href} label={l.label} style={styles.footerLink} />
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const text = { ...webFont, color: COLORS.navy, fontSize: SIZES.body };
// 押せる文字は高さ 44px（行の高さ 24 + 上下 10）
const pressable = { lineHeight: 24, paddingVertical: 10, minHeight: SIZES.tap };

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: COLORS.white },
  content: { flexGrow: 1 },
  inner: { width: '100%', maxWidth: SIZES.maxWidth, alignSelf: 'center' },
  link: { ...text, ...pressable },

  bar: { backgroundColor: COLORS.white, borderBottomWidth: SIZES.border, borderColor: COLORS.navy },
  barRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 8 },
  barRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { fontWeight: '900', flexShrink: 1 },
  nav: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  navLink: { fontWeight: 'bold' },
  narrowNav: { borderTopWidth: 1, borderColor: COLORS.navy },
  cta: { fontWeight: '900', lineHeight: 20, paddingHorizontal: 16, borderWidth: SIZES.border, borderColor: COLORS.navy, textAlign: 'center' },
  ctaAccent: { backgroundColor: COLORS.orange, color: COLORS.onOrange },
  ctaPlain: { backgroundColor: COLORS.white },

  head: { paddingTop: 32 },
  crumbs: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, marginBottom: 16 },
  crumbLink: { fontSize: SIZES.small, textDecorationLine: 'underline' },
  crumbSep: { ...text, ...monoFont, fontSize: SIZES.small },
  crumbHere: { ...text, fontSize: SIZES.small, fontWeight: 'bold' },

  box: { borderWidth: SIZES.border, borderColor: COLORS.navy, backgroundColor: COLORS.white },
  boxWide: { flexDirection: 'row' },
  boxMain: { paddingHorizontal: 20, paddingVertical: 24, gap: 16 },
  boxMainWide: { flex: 1, padding: 32 },
  title: { ...text, fontSize: 32, lineHeight: 40, fontWeight: '900' },
  titleWide: { fontSize: 52, lineHeight: 62 },
  titleSmall: { fontSize: 24, lineHeight: 32 }, // 幅320でも9文字の題が1行に入る
  lead: { ...text, lineHeight: 30, maxWidth: 640 },

  facts: { borderColor: COLORS.navy },
  factsNarrow: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1 },
  factsWide: { width: 260, borderLeftWidth: SIZES.border },
  fact: { paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: COLORS.navy, marginTop: -1 },
  // スマホは2列。項目が奇数のときは最後の1つが横いっぱいになる
  factNarrow: { flexBasis: '50%', flexGrow: 1, borderRightWidth: 1, marginRight: -1 },
  factLabel: { ...text, fontSize: SIZES.small, fontWeight: 'bold' },
  factValue: { ...text, ...monoFont, fontSize: SIZES.small },

  // 図面の寸法線
  dimension: { height: 12, marginTop: 12, borderLeftWidth: 1, borderRightWidth: 1, borderColor: COLORS.navy, justifyContent: 'center' },
  dimensionLine: { height: 1, backgroundColor: COLORS.navy },

  main: { flexGrow: 1, paddingTop: 40, paddingBottom: 80, gap: 48 },
  mainWidest: { flexDirection: 'row', alignItems: 'flex-start' },
  body: { width: '100%', maxWidth: 720, gap: 16 },
  bodyWidest: { flex: 1 },
  aside: { width: '100%' },
  asideWidest: { width: 300 },

  section: { gap: 16, marginBottom: 32 }, // 区切りの間は 16 + 32 = 48（v0 と同じ）
  subHead: { ...text, fontSize: 22, lineHeight: 30, fontWeight: '900', paddingBottom: 8, borderBottomWidth: 1, borderColor: COLORS.navy },
  subHeadWide: { fontSize: 24, lineHeight: 32 },
  sectionBody: { gap: 12, maxWidth: 672 },

  links: { borderTopWidth: SIZES.border, borderColor: COLORS.navy },
  linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: COLORS.navy },
  linkLabel: { ...text, fontWeight: 'bold', flexShrink: 1 },
  linkArrow: { ...text, ...monoFont },

  footer: { backgroundColor: COLORS.navy },
  footerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingVertical: 24 },
  footerName: { ...text, color: COLORS.white, fontWeight: '900', flexShrink: 1 },
  footerLink: { color: COLORS.white, textDecorationLine: 'underline' },
});
