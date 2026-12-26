import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { PrimaryLinkButton, ui } from '../src/components/ui';

it('オレンジのボタンは、オレンジ地に濃い文字で、押しやすい高さ', async () => {
  await render(<PrimaryLinkButton href="/register" label="無料・1分で登録" />);
  const style = StyleSheet.flatten(screen.getByRole('link', { name: '無料・1分で登録' }).props.style);
  expect(style.backgroundColor).toBe('#F39800');
  expect(style.color).toBe('#1A1A1A');
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
});

it('小さな文字も 14px 以上、ボタンは高さ 44px 以上', () => {
  expect(ui.hint.fontSize).toBeGreaterThanOrEqual(14);
  expect(ui.date.fontSize).toBeGreaterThanOrEqual(14);
  expect(ui.button.minHeight).toBeGreaterThanOrEqual(44);
  expect(ui.linkButton.minHeight).toBeGreaterThanOrEqual(44);
  expect(ui.buttonText.fontSize).toBeGreaterThanOrEqual(16);
});
