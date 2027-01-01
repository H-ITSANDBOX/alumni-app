import { fireEvent, render, screen } from '@testing-library/react-native';
import Contact from '../src/app/contact';
import { sendInquiry } from '../src/inquiries';

jest.mock('../src/inquiries', () => ({ sendInquiry: jest.fn() }));
let mockTopic: string | undefined;
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: () => (mockTopic === undefined ? {} : { topic: mockTopic }),
}));
beforeEach(() => {
  jest.mocked(sendInquiry).mockReset();
  mockTopic = undefined;
});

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
  expect(await screen.findByText('送りました。同窓会から返事をします')).toBeTruthy();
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

it('topic=join なら本文の初めに【仲間になりたい】が入る', async () => {
  mockTopic = 'join';
  await render(<Contact />);
  expect(screen.getByLabelText('問い合わせの内容').props.value).toBe('【仲間になりたい】\n');
});

it.each([undefined, 'x', 'constructor', '__proto__', 'toString'])('topic が %s なら本文は空', async (topic) => {
  mockTopic = topic;
  await render(<Contact />);
  expect(screen.getByLabelText('問い合わせの内容').props.value).toBe('');
});
