import { defineFunction } from '@aws-amplify/backend';

export const boardWeeklyMail = defineFunction({
  name: 'board-weekly-mail',
  entry: './handler.ts',
  // 曜日は会長が決めるまで Amplify の既定のまま
  schedule: 'every week',
  timeoutSeconds: 120,
  // データを読むので、ほかの掲示板の関数と同じまとまりに置く
  resourceGroupName: 'data',
});
