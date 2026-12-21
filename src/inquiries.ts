import { currentReadAuthMode, getClient, throwIfErrors } from './api';
import type { InquiryInput } from './validation';

export type Inquiry = InquiryInput & { id: string; createdAt: string };

// 誰でも送れる。送った人は中身を読み返せないので、成功したかどうかだけを見る
export async function sendInquiry(input: InquiryInput): Promise<void> {
  const res = await getClient().models.Inquiry.create(
    { name: input.name.trim(), email: input.email.trim(), body: input.body.trim() },
    { authMode: await currentReadAuthMode() },
  );
  throwIfErrors(res.errors);
}

// ここから下は admins だけが使える
export async function listInquiries(): Promise<Inquiry[]> {
  const all: Inquiry[] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: Awaited<ReturnType<ReturnType<typeof getClient>['models']['Inquiry']['list']>> =
      await getClient().models.Inquiry.list({ nextToken, authMode: 'userPool' });
    throwIfErrors(res.errors);
    all.push(...res.data.map(({ id, name, email, body, createdAt }) => ({ id, name, email, body, createdAt })));
    nextToken = res.nextToken;
  } while (nextToken);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteInquiry(id: string): Promise<void> {
  const res = await getClient().models.Inquiry.delete({ id }, { authMode: 'userPool' });
  throwIfErrors(res.errors);
}
