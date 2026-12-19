import { a, defineData, type ClientSchema } from '@aws-amplify/backend';

const schema = a.schema({
  // お知らせ：誰でも読める。書く・直す・消すのは admins だけ
  Notice: a
    .model({
      title: a.string().required(),
      body: a.string().required(),
      publishedAt: a.datetime().required(),
    })
    .authorization((allow) => [allow.guest().to(['read']), allow.group('admins')]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'identityPool' },
});
