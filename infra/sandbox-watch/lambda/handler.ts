import { CloudFormationClient, ListStacksCommand, DescribeStacksCommand, type StackSummary } from '@aws-sdk/client-cloudformation';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { findIdleSandboxes, type StackInfo } from './find-idle';

const cfn = new CloudFormationClient({});
const sns = new SNSClient({});

const ACTIVE = ['CREATE_COMPLETE', 'UPDATE_COMPLETE', 'UPDATE_ROLLBACK_COMPLETE', 'ROLLBACK_COMPLETE'] as const;

async function listActiveStacks(): Promise<StackSummary[]> {
  const all: StackSummary[] = [];
  let NextToken: string | undefined;
  do {
    const res = await cfn.send(new ListStacksCommand({ StackStatusFilter: [...ACTIVE], NextToken }));
    all.push(...(res.StackSummaries ?? []));
    NextToken = res.NextToken;
  } while (NextToken);
  // 入れ子のスタック（Amplify の auth・data など）は親と一緒に扱うので除く
  return all.filter((s) => !s.ParentId);
}

export async function handler(event: { days?: number } = {}) {
  const days = event.days ?? Number(process.env.IDLE_DAYS ?? '14');
  const summaries = await listActiveStacks();
  const stacks: StackInfo[] = [];
  for (const s of summaries) {
    if (!s.StackName) continue;
    let owner: string | undefined;
    if (s.StackName.startsWith('amplify-') && s.StackName.includes('-sandbox-')) {
      const d = await cfn.send(new DescribeStacksCommand({ StackName: s.StackName }));
      owner = d.Stacks?.[0]?.Tags?.find((t) => t.Key === 'Owner')?.Value;
    }
    stacks.push({ name: s.StackName, lastUpdated: s.LastUpdatedTime ?? s.CreationTime ?? new Date(), owner });
  }

  const idle = findIdleSandboxes(stacks, new Date(), days);
  if (idle.length === 0) {
    return { idle: 0 };
  }

  const lines = idle.map((s) => `・${s.owner ?? '（持ち主不明）'}：${s.name}（${s.idleDays}日使われていません）`);
  await sns.send(
    new PublishCommand({
      TopicArn: process.env.TOPIC_ARN,
      Subject: '同窓会アプリ：使われていない試し場所があります',
      Message: [
        `${days}日以上使われていない sandbox（試し場所）があります。自動では消していません。`,
        '',
        ...lines,
        '',
        '本人に「使わないなら消してください」と声をかけてください（参加の手順 段階9）。',
        '連絡がつかないときの片付け方は、運用の手順 4章を見てください。',
      ].join('\n'),
    }),
  );
  return { idle: idle.length };
}
