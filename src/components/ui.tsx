import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDate } from '../format';
import { COLORS } from '../hp/theme';

// どの画面でも使う部品と見た目
export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      testID="page"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={ui.container}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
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
      <Text style={[ui.buttonText, quiet && ui.quietText]}>{label}</Text>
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
      <Text>{props.label}</Text>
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

export const ui = StyleSheet.create({
  container: { padding: 24, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  section: { gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold' },
  heading: { fontSize: 18, fontWeight: 'bold', marginTop: 8 },
  body: { fontSize: 16, lineHeight: 26 },
  field: { gap: 4 },
  hint: { color: COLORS.muted, fontSize: 14, lineHeight: 20 },
  input: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 6, padding: 10, fontSize: 16 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  checkRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 6 },
  checkMark: { fontSize: 24, color: COLORS.navy },
  checkLabel: { fontSize: 16, flexShrink: 1 },
  button: { backgroundColor: COLORS.navy, minHeight: 44, justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999 },
  danger: { backgroundColor: COLORS.danger },
  quiet: { backgroundColor: 'transparent', paddingLeft: 0, paddingRight: 16 },
  disabled: { opacity: 0.5 },
  buttonText: { color: COLORS.white, fontSize: 16, textAlign: 'center' },
  quietText: { color: COLORS.muted, fontSize: 14, textDecorationLine: 'underline' },
  linkButton: {
    padding: 14,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: COLORS.navy,
    color: COLORS.white,
    fontSize: 16,
    textAlign: 'center',
    overflow: 'hidden',
  },
  primary: { backgroundColor: COLORS.orange, color: COLORS.onOrange, fontWeight: 'bold' },
  link: { color: COLORS.navy, textDecorationLine: 'underline', fontSize: 16 },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderColor: COLORS.rule, gap: 6 },
  itemTitle: { fontSize: 16, fontWeight: 'bold' },
  date: { color: COLORS.muted, fontSize: 14 },
  message: { color: COLORS.navy },
  error: { color: COLORS.danger },
});
