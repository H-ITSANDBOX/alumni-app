export type StackInfo = { name: string; lastUpdated: Date; owner?: string };
export type IdleSandbox = { name: string; owner?: string; idleDays: number };

const DAY_MS = 24 * 60 * 60 * 1000;

// Amplify の sandbox（名前が amplify- で始まり -sandbox- を含む）のうち、days 日以上更新のないものを返す
export function findIdleSandboxes(stacks: StackInfo[], now: Date, days = 14): IdleSandbox[] {
  return stacks
    .filter((s) => s.name.startsWith('amplify-') && s.name.includes('-sandbox-'))
    .map((s) => ({ name: s.name, owner: s.owner, idleDays: Math.floor((now.getTime() - s.lastUpdated.getTime()) / DAY_MS) }))
    .filter((s) => s.idleDays >= days);
}
