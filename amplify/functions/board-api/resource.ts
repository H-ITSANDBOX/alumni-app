import { defineFunction } from '@aws-amplify/backend';

export const boardApi = defineFunction({
  name: 'board-api',
  entry: './handler.ts',
  timeoutSeconds: 30,
  // データの裏側から呼ばれ、データも読み書きするので、同じまとまりに置く
  resourceGroupName: 'data',
});
