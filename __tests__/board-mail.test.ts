import { handler as boardApi } from '../amplify/functions/board-api/handler';
import { handler as weeklyMail } from '../amplify/functions/board-weekly-mail/handler';
import { sendMail, weeklyMailText } from '../amplify/functions/shared/mail';

const mockSend = jest.fn();
jest.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: jest.fn(() => ({ send: (command: unknown, options: unknown) => mockSend(command, options) })),
  SendEmailCommand: jest.fn((input) => ({ input })),
}));
const mockModels = {
  Member: { get: jest.fn(), list: jest.fn() },
  BoardPost: { get: jest.fn(), listBoardPostsByYear: jest.fn() },
  BoardReport: { create: jest.fn() },
};
jest.mock('../amplify/functions/shared/data-client', () => ({
  ...jest.requireActual('../amplify/functions/shared/data-client'),
  createDataClient: async () => ({
    get models() {
      return mockModels;
    },
  }),
}));
jest.mock('@aws-amplify/backend/function/runtime', () => ({ getAmplifyDataClientConfig: jest.fn() }));
jest.mock('aws-amplify', () => ({ Amplify: { configure: jest.fn() } }));
jest.mock('aws-amplify/data', () => ({ generateClient: jest.fn() }));

const member = (id: string, over: object = {}) => ({
  id,
  name: `氏名${id}`,
  gradYear: 2008,
  seminar: '品質管理',
  isPublic: true,
  status: 'approved',
  email: `${id}@example.com`,
  ...over,
});
const post = (id: string, over: object = {}) => ({
  id,
  gradYear: 2008,
  authorId: 'writer',
  parentId: null,
  body: `ひみつの本文${id}`,
  deleted: null,
  createdAt: '2026-12-25T00:00:00.000Z',
  ...over,
});

// 送ったメールを、宛先・件名・本文の形にする
const sent = () =>
  mockSend.mock.calls.map(([command]) => ({
    from: command.input.FromEmailAddress,
    to: command.input.Destination.ToAddresses,
    subject: command.input.Content.Simple.Subject.Data,
    text: command.input.Content.Simple.Body.Text.Data,
  }));

const env = { ...process.env };
let logged: jest.SpyInstance[];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-27T00:00:00.000Z') });
  process.env.MAIL_FROM = 'info@example.com';
  process.env.APP_URL = 'https://app.example.com';
  process.env.ADMIN_NOTIFY_EMAIL = 'boss@example.com';
  mockSend.mockReset().mockResolvedValue({});
  Object.values(mockModels).forEach((model) => Object.values(model).forEach((f) => f.mockReset()));
  logged = [jest.spyOn(console, 'error').mockImplementation(() => {}), jest.spyOn(console, 'log').mockImplementation(() => {})];
});
afterEach(() => {
  jest.useRealTimers();
  logged.forEach((spy) => spy.mockRestore());
  process.env = { ...env };
});

const allLogs = () => JSON.stringify(logged.flatMap((spy) => spy.mock.calls));

describe('メールの部品', () => {
  it('週1回のメールは、卒業年・件数・掲示板のアドレス・止め方だけを伝える', () => {
    const { subject, text } = weeklyMailText(2008, 3, 'https://x/board');
    expect(subject).toBe('【経営工学 同窓会】2008年卒の掲示板に新しい書き込みが3件あります');
    expect(text).toContain('https://x/board');
    expect(text).toContain('このメールを止めるには、アプリの「自分の情報」で「掲示板の新しい書き込みをメールで受け取る」のチェックを外してください。');
  });

  it('送り主が決まっていれば SES で送る', async () => {
    await expect(sendMail('a@example.com', '件名', '本文')).resolves.toBe('sent');
    expect(sent()).toEqual([{ from: 'info@example.com', to: ['a@example.com'], subject: '件名', text: '本文' }]);
  });

  it('SES が5秒返事をしなければ、打ち切って失敗にする', async () => {
    // 打ち切りの合図が来るまで返事をしない SES
    mockSend.mockImplementation(
      (_command, options) =>
        new Promise((_resolve, reject) => {
          options?.abortSignal?.addEventListener('abort', () => reject(new Error('打ち切り')));
        }),
    );
    let result = '待っている';
    void sendMail('a@example.com', '件名', '本文').then(
      () => (result = '送れた'),
      (e: Error) => (result = e.message),
    );
    await jest.advanceTimersByTimeAsync(4999);
    expect(result).toBe('待っている');
    await jest.advanceTimersByTimeAsync(1);
    expect(result).toBe('打ち切り');
  });

  it('送り主が空なら、SES を呼ばずに skipped', async () => {
    process.env.MAIL_FROM = '';
    await expect(sendMail('a@example.com', '件名', '本文')).resolves.toBe('skipped');
    delete process.env.MAIL_FROM;
    await expect(sendMail('a@example.com', '件名', '本文')).resolves.toBe('skipped');
    expect(mockSend).not.toHaveBeenCalled();
  });
});

describe('週1回のお知らせ', () => {
  let posts: ReturnType<typeof post>[];

  beforeEach(() => {
    mockModels.Member.list.mockResolvedValue({
      data: [
        member('a'),
        member('b'),
        member('off', { boardMail: false }),
        member('pending', { status: null }),
        member('other', { gradYear: 1995 }),
        member('writer'),
      ],
    });
    posts = [post('p1'), post('p2')];
    mockModels.BoardPost.listBoardPostsByYear.mockImplementation(async ({ gradYear }) => ({
      data: posts.filter((p) => p.gradYear === gradYear),
    }));
  });

  it('過去7日の書き込みを読み、送る相手にだけ送る', async () => {
    await weeklyMail();
    expect(mockModels.BoardPost.listBoardPostsByYear).toHaveBeenCalledWith(
      { gradYear: 2008, createdAt: { gt: '2026-12-20T00:00:00.000Z' } },
      expect.anything(),
    );
    // 受け取らない人・承認されていない人・書き込みの無い年・自分の書き込みだけの人には送らない
    expect(sent().map((m) => m.to)).toEqual([['a@example.com'], ['b@example.com']]);
    expect(sent()[0].subject).toContain('2件');
    expect(sent()[0].text).toContain('https://app.example.com/board');
    expect(sent()[0].text).not.toContain('ひみつの本文');
    expect(sent()[0].text).not.toContain('氏名');
  });

  it('1人に送れなくてもほかの人には送り、ログに宛先を出さない', async () => {
    mockSend.mockRejectedValueOnce(Object.assign(new Error('a@example.com は使えません'), { name: 'MessageRejected' }));
    await expect(weeklyMail()).resolves.toBeUndefined();
    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(allLogs()).toContain('MessageRejected');
    expect(allLogs()).not.toContain('@example.com');
  });

  it('送り主が空なら、何も読まず何も送らない', async () => {
    process.env.MAIL_FROM = '';
    await weeklyMail();
    expect(mockModels.Member.list).not.toHaveBeenCalled();
    expect(mockSend).not.toHaveBeenCalled();
  });
});

describe('通報の知らせ', () => {
  const report = () =>
    boardApi({ info: { fieldName: 'reportBoardPost' }, identity: { sub: 'a', groups: ['members'] }, arguments: { postId: 'p1' } });

  beforeEach(() => {
    mockModels.Member.get.mockResolvedValue({ data: member('a') });
    mockModels.BoardPost.get.mockResolvedValue({ data: post('p1') });
    mockModels.BoardReport.create.mockResolvedValue({ data: {} });
  });

  it('会長に知らせる。書き込みの本文と通報した人は入れない', async () => {
    await expect(report()).resolves.toEqual({ ok: true });
    expect(sent()).toEqual([
      {
        from: 'info@example.com',
        to: ['boss@example.com'],
        subject: '【同窓会アプリ】掲示板の書き込みが通報されました',
        text: '管理画面の「通報」で確かめてください',
      },
    ]);
  });

  it('メールを送れなくても通報は成り立ち、ログに個人の情報を出さない', async () => {
    mockSend.mockRejectedValue(Object.assign(new Error('boss@example.com は使えません'), { name: 'MessageRejected' }));
    await expect(report()).resolves.toEqual({ ok: true });
    expect(mockModels.BoardReport.create).toHaveBeenCalled();
    expect(allLogs()).toContain('MessageRejected');
    expect(allLogs()).not.toContain('@example.com');
  });

  it.each([
    ['MAIL_FROM', '送り主'],
    ['ADMIN_NOTIFY_EMAIL', '通知先'],
  ])('%s（%s）が無ければ送らずに通報だけ受ける', async (name) => {
    delete process.env[name];
    await expect(report()).resolves.toEqual({ ok: true });
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('通報を保存できなかったときは知らせない', async () => {
    mockModels.BoardReport.create.mockResolvedValue({ errors: [{ errorType: 'X' }] });
    await expect(report()).rejects.toThrow('通報できませんでした');
    expect(mockSend).not.toHaveBeenCalled();
  });
});
