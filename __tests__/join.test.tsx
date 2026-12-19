import { render, screen } from '@testing-library/react-native';
import Join from '../src/app/join';

it('参加ページに Facebook へのリンクと申し込み方が出る', async () => {
  await render(<Join />);
  expect(screen.getByRole('link', { name: 'Facebook ページを開く' })).toBeTruthy();
  expect(screen.getByText(/氏名・卒業年/)).toBeTruthy();
});
