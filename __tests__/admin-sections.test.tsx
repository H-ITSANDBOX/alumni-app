import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApprovalSection } from '../src/admin/ApprovalSection';
import { InquirySection } from '../src/admin/InquirySection';
import { ReportSection } from '../src/admin/ReportSection';
import { SiteTextSection } from '../src/admin/SiteTextSection';
import { listReports, resolveReport } from '../src/board';
import { deleteInquiry, listInquiries } from '../src/inquiries';
import { clearMemberNote, listAllMembers, reviewMember, type MyMember } from '../src/members';
import { loadSiteTextForEdit, saveSiteText } from '../src/siteText';

jest.mock('../src/board', () => ({ listReports: jest.fn(), resolveReport: jest.fn() }));
jest.mock('../src/members', () => ({
  listAllMembers: jest.fn(),
  reviewMember: jest.fn(),
  clearMemberNote: jest.fn(),
}));
jest.mock('../src/inquiries', () => ({ listInquiries: jest.fn(), deleteInquiry: jest.fn() }));
jest.mock('../src/siteText', () => ({ loadSiteTextForEdit: jest.fn(), saveSiteText: jest.fn() }));

const member = (over: Partial<MyMember>): MyMember => ({
  id: 'm1', name: '山田 太郎', gradYear: 2008, seminar: '品質管理', email: 'yamada@example.com',
  isPublic: false, shareContacts: '', status: 'pending', note: '', noteUpdatedAt: null, boardMail: true, ...over,
});
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(listAllMembers).mockResolvedValue([member({})]);
});

it('承認待ちの人が、名前・卒業年・ゼミ・メールで出る', async () => {
  await render(<ApprovalSection />);
  expect(await screen.findByText('山田 太郎')).toBeTruthy();
  expect(screen.getByText('2008年卒 ／ 品質管理 ／ yamada@example.com')).toBeTruthy();
});

it('承認は、確認を経てから', async () => {
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  await press('山田 太郎 を承認する');
  expect(screen.getByText('本当に承認しますか？')).toBeTruthy();
  expect(reviewMember).not.toHaveBeenCalled();
  await press('承認する');
  expect(await screen.findByText('承認しました')).toBeTruthy();
  expect(reviewMember).toHaveBeenCalledWith('m1', 'approve');
  expect(listAllMembers).toHaveBeenCalledTimes(2);
});

it('却下も、確認を経てから', async () => {
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  await press('山田 太郎 を却下する');
  expect(screen.getByText('本当に却下しますか？掲示板の書き込みと近況は消え、戻りません。')).toBeTruthy();
  await press('却下する');
  expect(await screen.findByText('却下しました')).toBeTruthy();
  expect(reviewMember).toHaveBeenCalledWith('m1', 'reject');
});

it('承認待ちがいなければそう出て、却下した人はあとから承認できる', async () => {
  jest.mocked(listAllMembers).mockResolvedValue([
    member({ id: 'm2', name: '佐藤 次郎', status: 'rejected' }),
    member({ id: 'm3', name: '鈴木 花子', status: 'approved' }),
  ]);
  await render(<ApprovalSection />);
  expect(await screen.findByText('承認待ちの人はいません')).toBeTruthy();
  expect(screen.getByText('鈴木 花子')).toBeTruthy();
  expect(screen.getByRole('button', { name: '佐藤 次郎 を承認する' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '鈴木 花子 を承認する' })).toBeNull();
  expect(screen.queryByRole('button', { name: '佐藤 次郎 を却下する' })).toBeNull();
});

it('間違えて承認した人は、確認を経て承認を取り消せる', async () => {
  jest.mocked(listAllMembers).mockResolvedValue([member({ status: 'approved' })]);
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  await press('山田 太郎 の承認を取り消す');
  expect(screen.getByText('本当に承認を取り消しますか？掲示板の書き込みと近況は消え、戻りません。')).toBeTruthy();
  await press('承認を取り消す');
  expect(await screen.findByText('承認を取り消しました')).toBeTruthy();
  expect(reviewMember).toHaveBeenCalledWith('m1', 'reject');
});

it('承認に失敗したら、案内が出る', async () => {
  jest.mocked(reviewMember).mockRejectedValue(new Error('x'));
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  await press('山田 太郎 を承認する');
  await press('承認する');
  expect(await screen.findByText('できませんでした。もう一度押してください')).toBeTruthy();
});

it('近況を消すボタンは、近況のある承認した人にだけ出る', async () => {
  jest.mocked(listAllMembers).mockResolvedValue([
    member({ id: 'm1', status: 'approved' }),
    member({ id: 'm2', name: '佐藤 次郎', status: 'pending', note: '承認待ちの近況' }),
    member({ id: 'm3', name: '鈴木 花子', status: 'rejected', note: '却下の近況' }),
  ]);
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  expect(screen.queryByRole('button', { name: '近況を消す' })).toBeNull();
});

it('承認した人には、近況の本文と更新した日が出る。承認待ちと却下した人には出ない', async () => {
  jest.mocked(listAllMembers).mockResolvedValue([
    member({ id: 'm1', status: 'approved', note: '元気です', noteUpdatedAt: '2026-12-20T03:00:00.000Z' }),
    member({ id: 'm2', name: '佐藤 次郎', status: 'pending', note: '承認待ちの近況' }),
    member({ id: 'm3', name: '鈴木 花子', status: 'rejected', note: '却下の近況' }),
  ]);
  await render(<ApprovalSection />);
  expect(await screen.findByText('「元気です」')).toBeTruthy();
  expect(screen.getByText('2026年12月20日 更新')).toBeTruthy();
  expect(screen.queryByText(/承認待ちの近況/)).toBeNull();
  expect(screen.queryByText(/却下の近況/)).toBeNull();
  await press('近況を消す');
  expect(screen.getByText('「元気です」')).toBeTruthy();
});

it('近況は、確認を経て消せる', async () => {
  jest.mocked(listAllMembers).mockResolvedValue([member({ status: 'approved', note: '元気です' })]);
  await render(<ApprovalSection />);
  await screen.findByText('山田 太郎');
  await press('近況を消す');
  expect(screen.getByText('この人の近況を消します。元に戻せません。')).toBeTruthy();
  expect(clearMemberNote).not.toHaveBeenCalled();
  await press('消す');
  expect(await screen.findByText('近況を消しました')).toBeTruthy();
  expect(clearMemberNote).toHaveBeenCalledWith('m1');
  expect(reviewMember).not.toHaveBeenCalled();
  expect(listAllMembers).toHaveBeenCalledTimes(2);
});

it('問い合わせを読んで、確認を経てから消せる', async () => {
  jest.mocked(listInquiries).mockResolvedValue([
    { id: 'q1', name: '佐藤', email: 'sato@example.com', body: '質問です', createdAt: '2026-12-20T00:00:00.000Z' },
  ]);
  await render(<InquirySection />);
  expect(await screen.findByText('質問です')).toBeTruthy();
  expect(screen.getByText('佐藤 ／ sato@example.com')).toBeTruthy();
  await press('佐藤 の問い合わせを消す');
  expect(deleteInquiry).not.toHaveBeenCalled();
  await press('消す');
  expect(await screen.findByText('消しました')).toBeTruthy();
  expect(deleteInquiry).toHaveBeenCalledWith('q1');
});

it('HP の文章を選んで直し、保存できる', async () => {
  jest.mocked(loadSiteTextForEdit).mockImplementation(async (key) => `${key} の今の文章`);
  await render(<SiteTextSection />);
  await press('集まりへの補助');
  expect((await screen.findByLabelText('集まりへの補助 の文章')).props.value).toBe('subsidy の今の文章');
  await fireEvent.changeText(screen.getByLabelText('集まりへの補助 の文章'), ' ');
  await press('文章を保存する');
  expect(await screen.findByText('文章を入れてください')).toBeTruthy();
  expect(saveSiteText).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('集まりへの補助 の文章'), '新しい文章');
  await press('文章を保存する');
  expect(await screen.findByText('保存しました')).toBeTruthy();
  expect(saveSiteText).toHaveBeenCalledWith('subsidy', '新しい文章');
});

it('今の文章を読めないときは、書き換えの欄を出さない', async () => {
  jest.mocked(loadSiteTextForEdit).mockRejectedValue(new Error('x'));
  await render(<SiteTextSection />);
  await press('トップの紹介');
  expect(await screen.findByText('今の文章を読み込めませんでした。もう一度選んでください')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '文章を保存する' })).toBeNull();
});

const report = {
  id: 'r1', postId: 'p1', postBody: '通報された本文', postGradYear: 2008, createdAt: '2026-12-26T15:00:00.000Z',
};

it('通報が、掲示板の卒業年・日付・本文で並ぶ', async () => {
  jest.mocked(listReports).mockResolvedValue([report]);
  await render(<ReportSection />);
  expect(await screen.findByText('通報された本文')).toBeTruthy();
  expect(screen.getByText('2008年卒の掲示板')).toBeTruthy();
  expect(screen.getByText('2026年12月27日')).toBeTruthy();
});

it('通報された書き込みは、確認を経てから消せる', async () => {
  jest.mocked(listReports).mockResolvedValueOnce([report]).mockResolvedValue([]);
  await render(<ReportSection />);
  await screen.findByText('通報された本文');
  await press('書き込みを消す');
  expect(screen.getByText('本当に消しますか？消した書き込みは戻りません。')).toBeTruthy();
  expect(resolveReport).not.toHaveBeenCalled();
  await press('消す');
  expect(await screen.findByText('書き込みを消しました')).toBeTruthy();
  expect(resolveReport).toHaveBeenCalledWith('r1', true);
  expect(await screen.findByText('通報はありません')).toBeTruthy();
});

it('通報された書き込みを、そのままにできる', async () => {
  jest.mocked(listReports).mockResolvedValue([report]);
  await render(<ReportSection />);
  await screen.findByText('通報された本文');
  await press('そのままにする');
  expect(await screen.findByText('そのままにしました')).toBeTruthy();
  expect(resolveReport).toHaveBeenCalledWith('r1', false);
});

it('通報が無ければ、そう出る', async () => {
  jest.mocked(listReports).mockResolvedValue([]);
  await render(<ReportSection />);
  expect(await screen.findByText('通報はありません')).toBeTruthy();
});

it('通報を読み込めないときは、「通報はありません」と出さない', async () => {
  jest.mocked(listReports).mockRejectedValue(new Error('x'));
  await render(<ReportSection />);
  expect(await screen.findByText('通報を読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
  expect(screen.queryByText('通報はありません')).toBeNull();
});

it('通報の対応に失敗したら、案内が出る', async () => {
  jest.mocked(listReports).mockResolvedValue([report]);
  jest.mocked(resolveReport).mockRejectedValue(new Error('x'));
  await render(<ReportSection />);
  await screen.findByText('通報された本文');
  await press('そのままにする');
  expect(await screen.findByText('できませんでした。もう一度押してください')).toBeTruthy();
});
