import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDate } from '../format';
import { COLORS, SIZES } from '../hp/theme';
import { gridBackground, webFont } from './webStyle';

// どの画面でも使う部品と見た目
// footer は画面の下に固定する（下のメニュー）。中身と重ならないように、場所を分ける
export function Page({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const scroll = (
    <ScrollView
      testID="page"
      contentInsetAdjustmentBehavior="automatic"
      // 方眼の地は画面いっぱいに敷き、中身は中央の欄に置く
      contentContainerStyle={[ui.content, gridBackground]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={ui.container}>{children}</View>
    </ScrollView>
  );
  if (!footer) return scroll;
  return (
    <View style={ui.screen}>
      {scroll}
      {footer}
    </View>
  );
}

// quiet は、めったに使わない操作（通報など）のための、塗りつぶさない目立たない形
type ButtonProps = { label: string; onPress: () => void; danger?: boolean; quiet?: boolean; disabled?: boolean };
export function Button({ label, onPress, danger, quiet, disabled }: ButtonProps) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[ui.button, danger && ui.danger, quiet && ui.quiet, disabled && ui.disabled]}
    >
      <Text style={[ui.buttonText, danger && ui.dangerText, quiet && ui.quietText]}>{label}</Text>
    </Pressable>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secure?: boolean;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  hint?: string;
};
export function Field(props: FieldProps) {
  return (
    <View style={ui.field}>
      <Text style={ui.label}>{props.label}</Text>
      {props.hint ? <Text style={ui.hint}>{props.hint}</Text> : null}
      <TextInput
        accessibilityLabel={props.label}
        value={props.value}
        onChangeText={props.onChangeText}
        secureTextEntry={props.secure}
        multiline={props.multiline}
        keyboardType={props.keyboardType}
        autoCapitalize="none"
        style={[ui.input, props.multiline && ui.multiline]}
      />
    </View>
  );
}

type CheckboxProps = { label: string; checked: boolean; onChange: (v: boolean) => void };
export function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <Pressable
      role="checkbox"
      accessibilityLabel={label}
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      style={ui.checkRow}
    >
      <Text style={ui.checkMark}>{checked ? '☑' : '☐'}</Text>
      <Text style={ui.checkLabel}>{label}</Text>
    </Pressable>
  );
}

// 近況の本文と更新した日。日付が途中で折り返さないように、別の行に分ける
export function NoteText({ note, updatedAt }: { note: string; updatedAt?: string | null }) {
  return (
    <View>
      <Text style={ui.hint}>{`「${note}」`}</Text>
      {updatedAt ? <Text style={ui.hint}>{`${formatDate(updatedAt)} 更新`}</Text> : null}
    </View>
  );
}

export function LinkButton({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} style={ui.linkButton}>
      {label}
    </Link>
  );
}

// 大事な入り口だけに使うオレンジのボタン（1つの欄に1つまで）
export function PrimaryLinkButton({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} style={[ui.linkButton, ui.primary]}>
      {label}
    </Link>
  );
}

export function TextLink({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} style={ui.link}>
      {label}
    </Link>
  );
}

export function ExternalLink({ url, label }: { url: string; label: string }) {
  return (
    <Text role="link" style={ui.link} onPress={() => Linking.openURL(url)}>
      {label}
    </Text>
  );
}

const navyText = { ...webFont, color: COLORS.navy };
// 角の無い2pxの紺の枠（ボタンの形）
const frame = { borderRadius: 0, borderWidth: SIZES.border, borderColor: COLORS.navy };

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  content: { flexGrow: 1 },
  container: { padding: 24, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  section: { gap: 12 },
  title: { ...navyText, fontSize: 22, fontWeight: 'bold' },
  heading: { ...navyText, fontSize: 18, fontWeight: 'bold', marginTop: 8 },
  body: { ...navyText, fontSize: 16, lineHeight: 26 },
  label: { ...navyText, fontSize: 16, fontWeight: 'bold' },
  field: { gap: 4 },
  hint: { ...webFont, color: COLORS.muted, fontSize: 14, lineHeight: 20 },
  input: {
    ...webFont,
    borderWidth: SIZES.border,
    borderColor: COLORS.navy,
    borderRadius: 0,
    backgroundColor: COLORS.white,
    minHeight: SIZES.tap,
    padding: 10,
    fontSize: 16,
  },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  checkRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 6, minHeight: SIZES.tap },
  checkMark: { fontSize: 24, color: COLORS.navy },
  checkLabel: { ...navyText, fontSize: 16, flexShrink: 1 },
  button: { ...frame, backgroundColor: COLORS.navy, minHeight: SIZES.tap, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 18 },
  danger: { backgroundColor: COLORS.white, borderColor: COLORS.danger },
  quiet: { backgroundColor: 'transparent', borderWidth: 0, paddingLeft: 0, paddingRight: 16 },
  disabled: { opacity: 0.5 },
  buttonText: { ...webFont, color: COLORS.white, fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  dangerText: { color: COLORS.danger },
  quietText: { color: COLORS.muted, fontSize: 14, fontWeight: 'normal', textDecorationLine: 'underline' },
  linkButton: {
    ...frame,
    ...webFont,
    padding: 12,
    minHeight: SIZES.tap,
    backgroundColor: COLORS.navy,
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    overflow: 'hidden',
  },
  primary: { backgroundColor: COLORS.orange, color: COLORS.onOrange },
  // 押せる文字も高さ 44px（行の高さ 24 + 上下 10）
  link: { ...navyText, textDecorationLine: 'underline', fontSize: 16, lineHeight: 24, paddingVertical: 10, minHeight: SIZES.tap },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderColor: COLORS.rule, gap: 6 },
  itemTitle: { ...navyText, fontSize: 16, fontWeight: 'bold' },
  date: { ...webFont, color: COLORS.muted, fontSize: 14 },
  message: { ...navyText },
  error: { ...webFont, color: COLORS.danger },
});
