import { defineFunction } from '@aws-amplify/backend';

export const reviewMember = defineFunction({
  name: 'review-member',
  entry: './handler.ts',
  timeoutSeconds: 30,
  // データの裏側から呼ばれ、データも読み書きするので、同じまとまりに置く
  resourceGroupName: 'data',
});
