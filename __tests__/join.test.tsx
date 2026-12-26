import { render, screen } from '@testing-library/react-native';
import Join from '../src/app/join';

beforeEach(async () => {
  await render(<Join />);
});

it('学生も歓迎と書いてある', () => {
  expect(screen.getAllByText(/学生/).length).toBeGreaterThan(0);
});

it('同窓生であることの確認とは書かない', () => {
  expect(screen.queryByText(/同窓生であることを確認/)).toBeNull();
});

it('申し込みは問い合わせから', () => {
  const link = screen.getByRole('link', { name: '仲間になる（学生も歓迎）' });
  expect(link.props.href).toBe('/contact?topic=join');
});

it('コードを見る入り口がある', () => {
  expect(screen.getByRole('link', { name: 'コードを見る（GitHub）' })).toBeTruthy();
});

it('Facebook のメッセージで申し込むとは書かない', () => {
  expect(screen.queryByText(/Facebook ページに、メッセージ/)).toBeNull();
});
