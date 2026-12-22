import { fireEvent, render, screen } from '@testing-library/react-native';
import Contact from '../src/app/contact';
import { sendInquiry } from '../src/inquiries';

jest.mock('../src/inquiries', () => ({ sendInquiry: jest.fn() }));
beforeEach(() => jest.mocked(sendInquiry).mockReset());

async function fill(body: string) {
  await render(<Contact />);
  await fireEvent.changeText(screen.getByLabelText('名前'), '佐藤');
  await fireEvent.changeText(screen.getByLabelText('メールアドレス'), 'sato@example.com');
  await fireEvent.changeText(screen.getByLabelText('問い合わせの内容'), body);
  await fireEvent.press(screen.getByRole('button', { name: '送る' }));
}

it('内容が空なら、送らずに案内が出る', async () => {
  await fill('');
  expect(await screen.findByText('問い合わせの内容を入れてください')).toBeTruthy();
  expect(sendInquiry).not.toHaveBeenCalled();
});

it('正しく入れると1回だけ送られ、入力欄が閉じる', async () => {
  jest.mocked(sendInquiry).mockResolvedValue();
  await fill('質問です');
  expect(await screen.findByText('送りました。会長から返事をします')).toBeTruthy();
  expect(sendInquiry).toHaveBeenCalledTimes(1);
  expect(sendInquiry).toHaveBeenCalledWith({ name: '佐藤', email: 'sato@example.com', body: '質問です' });
  expect(screen.queryByRole('button', { name: '送る' })).toBeNull();
});

it('送れなかったら、書いた内容を残して案内が出る', async () => {
  jest.mocked(sendInquiry).mockRejectedValue(new Error('通信できない'));
  await fill('質問です');
  expect(await screen.findByText('送れませんでした。時間をおいてもう一度お試しください')).toBeTruthy();
  expect(screen.getByLabelText('問い合わせの内容').props.value).toBe('質問です');
});
