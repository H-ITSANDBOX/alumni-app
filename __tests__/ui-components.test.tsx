import { readFileSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { Page, PrimaryLinkButton, ui } from '../src/components/ui';
import { gridBackground } from '../src/components/webStyle';
import { COLORS } from '../src/hp/theme';

it('オレンジのボタンは、オレンジ地に濃い文字で、押しやすい高さ', async () => {
  await render(<PrimaryLinkButton href="/register" label="無料・1分で登録" />);
  const style = StyleSheet.flatten(screen.getByRole('link', { name: '無料・1分で登録' }).props.style);
  expect(style.backgroundColor).toBe('#F39800');
  expect(style.color).toBe('#14254F');
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
});

it('小さな文字も 14px 以上、ボタンは高さ 44px 以上', () => {
  expect(ui.hint.fontSize).toBeGreaterThanOrEqual(14);
  expect(ui.date.fontSize).toBeGreaterThanOrEqual(14);
  expect(ui.button.minHeight).toBeGreaterThanOrEqual(44);
  expect(ui.linkButton.minHeight).toBeGreaterThanOrEqual(44);
  expect(ui.buttonText.fontSize).toBeGreaterThanOrEqual(16);
});

it('ボタンと入力欄は角の無い枠。危ないボタンは白地に危険の色', () => {
  expect(ui.button.borderRadius).toBe(0);
  expect(ui.button.borderWidth).toBe(2);
  expect(ui.linkButton.borderRadius).toBe(0);
  expect(ui.input.borderRadius).toBe(0);
  expect(ui.input.borderWidth).toBe(2);
  expect(ui.danger).toEqual({ backgroundColor: '#FFFFFF', borderColor: '#B03A2E' });
  expect(ui.dangerText.color).toBe('#B03A2E');
});

it('ログイン後の画面の地は、画面いっぱいの方眼（ネイティブは白）', async () => {
  await render(
    <Page>
      <Text>中身</Text>
    </Page>,
  );
  const content = StyleSheet.flatten(screen.getByTestId('page').props.contentContainerStyle);
  expect(content).toMatchObject({ ...gridBackground, flexGrow: 1 });
  expect(content.maxWidth).toBeUndefined();
});

it('ログイン後の画面とその部品に、色と書体の指定が無い文字を置かない', () => {
  const files = [
    ...['board', 'board-year', 'board-write', 'members', 'me', 'admin/index'].map((n) => `app/${n}`),
    ...['ApprovalSection', 'InquirySection', 'ReportSection', 'SiteTextSection'].map((n) => `admin/${n}`),
    ...['BoardClosed', 'CodeForm', 'ConfirmRow', 'LoginForm', 'MemberExtras', 'ProfileForm', 'ui'].map((n) => `components/${n}`),
  ];
  for (const file of files) {
    expect([file, readFileSync(join(__dirname, `../src/${file}.tsx`), 'utf8').includes('<Text>')]).toEqual([file, false]);
  }
  expect(ui.checkLabel.color).toBe(COLORS.navy);
});
