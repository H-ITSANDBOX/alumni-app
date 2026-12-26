import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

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

type ButtonProps = { label: string; onPress: () => void; danger?: boolean; disabled?: boolean };
export function Button({ label, onPress, danger, disabled }: ButtonProps) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[ui.button, danger && ui.danger, disabled && ui.disabled]}
    >
      <Text style={ui.buttonText}>{label}</Text>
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

export function LinkButton({ href, label }: { href: Href; label: string }) {
  return (
    <Link href={href} style={ui.linkButton}>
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
  hint: { color: '#666', fontSize: 13, lineHeight: 19 },
  input: { borderWidth: 1, borderColor: '#bbb', borderRadius: 6, padding: 10, fontSize: 16 },
  multiline: { minHeight: 140, textAlignVertical: 'top' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  checkRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 6 },
  checkMark: { fontSize: 24, color: '#1F3A93' },
  checkLabel: { fontSize: 16, flexShrink: 1 },
  button: { backgroundColor: '#1F3A93', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 6 },
  danger: { backgroundColor: '#B03A2E' },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 15, textAlign: 'center' },
  linkButton: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#1F3A93',
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    overflow: 'hidden',
  },
  link: { color: '#1F3A93', textDecorationLine: 'underline', fontSize: 16 },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderColor: '#ddd', gap: 6 },
  itemTitle: { fontSize: 16, fontWeight: 'bold' },
  date: { color: '#666', fontSize: 13 },
  message: { color: '#1F3A93' },
  error: { color: '#B03A2E' },
});
