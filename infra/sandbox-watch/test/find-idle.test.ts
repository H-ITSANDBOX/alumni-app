import { findIdleSandboxes } from '../lambda/find-idle';

const now = new Date('2026-12-19T00:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

it('14日以上更新のない sandbox だけを返す', () => {
  const result = findIdleSandboxes(
    [
      { name: 'amplify-alumniapp-tanaka-sandbox-aaa', lastUpdated: daysAgo(13), owner: 'tanaka' },
      { name: 'amplify-alumniapp-suzuki-sandbox-bbb', lastUpdated: daysAgo(14), owner: 'suzuki' },
    ],
    now,
  );
  expect(result).toEqual([{ name: 'amplify-alumniapp-suzuki-sandbox-bbb', owner: 'suzuki', idleDays: 14 }]);
});

it('sandbox 以外のスタック（CDKToolkit など）は含まない', () => {
  const result = findIdleSandboxes(
    [
      { name: 'CDKToolkit', lastUpdated: daysAgo(100) },
      { name: 'AlumniSandboxWatch', lastUpdated: daysAgo(100) },
    ],
    now,
  );
  expect(result).toEqual([]);
});

it('Owner タグが無くても落ちない', () => {
  const result = findIdleSandboxes([{ name: 'amplify-alumniapp-x-sandbox-ccc', lastUpdated: daysAgo(20) }], now);
  expect(result).toEqual([{ name: 'amplify-alumniapp-x-sandbox-ccc', owner: undefined, idleDays: 20 }]);
});

it('日数を変えて呼べる（試験用に 0 日）', () => {
  const result = findIdleSandboxes([{ name: 'amplify-alumniapp-y-sandbox-ddd', lastUpdated: daysAgo(0) }], now, 0);
  expect(result).toHaveLength(1);
});
