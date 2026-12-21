import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { deleteMyRegistration } from '../functions/delete-my-registration/resource';
import { listPublicMembers } from '../functions/list-public-members/resource';
import { reviewMember } from '../functions/review-member/resource';

const schema = a
  .schema({
    // お知らせ：誰でも読める（ゲストはそのまま、ログイン中はログインの証明で）。書く・直す・消すのは admins だけ
    Notice: a
      .model({
        title: a.string().required(),
        body: a.string().required(),
        publishedAt: a.datetime().required(),
      })
      .authorization((allow) => [
        allow.guest().to(['read']),
        allow.authenticated().to(['read']),
        allow.group('admins'),
      ]),

    // 卒業生の登録（個人情報）。本人と会長だけが読める。ほかの会員に見せるのは listPublicMembers だけ
    Member: a
      .model({
        // 本人の番号（sub）を id にして、1人1件にする。書いておかないと、作るときに id を渡せない
        id: a.id().required(),
        name: a.string().required(),
        gradYear: a.integer().required(),
        seminar: a.string().required(),
        email: a.string().required(),
        isPublic: a.boolean().required(),
        shareContacts: a.string(),
        // approved・rejected。空は「承認待ち」。本人は読めるだけで、書けるのは会長だけ
        // （項目ごとの認可は enum に付けられないので string にしている）
        status: a.string().authorization((allow) => [allow.owner().to(['read']), allow.group('admins')]),
        // 登録した本人。あとから他人に付け替えられないようにする
        owner: a.string().authorization((allow) => [allow.owner().to(['create', 'read']), allow.group('admins')]),
      })
      .authorization((allow) => [allow.owner().to(['create', 'read', 'update']), allow.group('admins')]),

    // HP の文章。誰でも読める。直せるのは admins だけ
    SiteText: a
      .model({
        key: a.string().required(),
        body: a.string().required(),
      })
      .identifier(['key'])
      .authorization((allow) => [
        allow.guest().to(['read']),
        allow.authenticated().to(['read']),
        allow.group('admins'),
      ]),

    // 問い合わせ。誰でも送れる。読めるのは admins だけ。長さは裏側でも止める
    Inquiry: a
      .model({
        name: a.string().required().validate((v) => v.maxLength(100)),
        email: a.string().required().validate((v) => v.maxLength(254)),
        body: a.string().required().validate((v) => v.maxLength(2000)),
      })
      .authorization((allow) => [
        allow.guest().to(['create']),
        allow.authenticated().to(['create']),
        allow.group('admins'),
      ]),

    PublicMember: a.customType({
      name: a.string().required(),
      gradYear: a.integer().required(),
      seminar: a.string().required(),
    }),
    ReviewResult: a.customType({ ok: a.boolean().required(), status: a.string().required() }),
    DeleteResult: a.customType({ ok: a.boolean().required(), reason: a.string() }),

    // 登録の承認・却下（会長だけ）
    reviewMember: a
      .mutation()
      .arguments({ memberId: a.id().required(), decision: a.string().required() })
      .returns(a.ref('ReviewResult').required())
      .authorization((allow) => [allow.group('admins')])
      .handler(a.handler.function(reviewMember)),

    // 会員の一覧（承認された会員と会長だけ）
    listPublicMembers: a
      .query()
      .returns(a.ref('PublicMember').required().array().required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(listPublicMembers)),

    // 自分の登録を消す（ログインした本人）
    deleteMyRegistration: a
      .mutation()
      .returns(a.ref('DeleteResult').required())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(deleteMyRegistration)),
  })
  .authorization((allow) => [
    allow.resource(reviewMember),
    allow.resource(listPublicMembers),
    allow.resource(deleteMyRegistration),
  ]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'identityPool' },
});
