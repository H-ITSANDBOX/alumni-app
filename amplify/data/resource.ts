import { a, defineData, type ClientSchema } from '@aws-amplify/backend';
import { boardApi } from '../functions/board-api/resource';
import { boardWeeklyMail } from '../functions/board-weekly-mail/resource';
import { deleteMyRegistration } from '../functions/delete-my-registration/resource';
import { listPublicMembers } from '../functions/list-public-members/resource';
import { reviewMember } from '../functions/review-member/resource';
import { saveMyRegistration } from '../functions/save-my-registration/resource';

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

    // 卒業生の登録（個人情報）。本人と会長だけが読める。ほかの会員に見せるのは listPublicMembers だけ。
    // 書くのは saveMyRegistration・reviewMember・deleteMyRegistration だけ（メールや承認の状態を本人が偽れないように）
    Member: a
      .model({
        // 本人の番号（sub）。1人1件にする
        id: a.id().required(),
        owner: a.string().required(),
        name: a.string().required(),
        gradYear: a.integer().required(),
        seminar: a.string().required(),
        // 確認済みのログインのメール
        email: a.string().required(),
        isPublic: a.boolean().required(),
        shareContacts: a.string(),
        // approved・rejected。空は「承認待ち」
        status: a.string(),
        // 近況のひとことと、直した日時
        note: a.string(),
        noteUpdatedAt: a.datetime(),
        // 掲示板の週1回のメール。空は「受け取る」
        boardMail: a.boolean(),
      })
      .authorization((allow) => [allow.owner().to(['read']), allow.group('admins').to(['read', 'delete'])]),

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

    // 卒業年の掲示板の書き込みと返事。会員は直接読み書きできず、board-api を通す
    BoardPost: a
      .model({
        gradYear: a.integer().required(),
        // 消した書き込みは、本文と書いた人が空になる
        authorId: a.string(),
        parentId: a.id(),
        body: a.string(),
        deleted: a.boolean(),
        createdAt: a.datetime(),
      })
      .secondaryIndexes((i) => [i('gradYear').sortKeys(['createdAt']).queryField('listBoardPostsByYear')])
      .authorization((allow) => [allow.group('admins')]),

    // 書き込みの通報。会員は直接読み書きできない
    BoardReport: a
      .model({
        postId: a.id().required(),
        reporterId: a.string().required(),
        resolved: a.boolean(),
      })
      .authorization((allow) => [allow.group('admins')]),

    BoardThreadPost: a.customType({
      id: a.id().required(),
      authorName: a.string().required(),
      authorGradYear: a.integer(),
      authorSeminar: a.string().required(),
      body: a.string().required(),
      deleted: a.boolean().required(),
      createdAt: a.string().required(),
      mine: a.boolean().required(),
    }),
    BoardThread: a.customType({
      id: a.id().required(),
      authorName: a.string().required(),
      authorGradYear: a.integer(),
      authorSeminar: a.string().required(),
      body: a.string().required(),
      deleted: a.boolean().required(),
      createdAt: a.string().required(),
      mine: a.boolean().required(),
      replies: a.ref('BoardThreadPost').required().array().required(),
    }),
    BoardPage: a.customType({
      year: a.integer(),
      threads: a.ref('BoardThread').required().array().required(),
      nextToken: a.string(),
    }),
    BoardYear: a.customType({
      year: a.integer().required(),
      members: a.integer().required(),
      recent: a.integer().required(),
    }),
    BoardResult: a.customType({ ok: a.boolean().required(), reason: a.string() }),
    BoardReportView: a.customType({
      id: a.id().required(),
      postId: a.id().required(),
      postBody: a.string().required(),
      postGradYear: a.integer().required(),
      createdAt: a.string().required(),
    }),

    PublicMember: a.customType({
      name: a.string().required(),
      gradYear: a.integer().required(),
      seminar: a.string().required(),
      // 近況は、見てよい人にだけ入る
      note: a.string(),
      noteUpdatedAt: a.string(),
    }),
    SaveResult: a.customType({
      ok: a.boolean().required(),
      reason: a.string(),
      email: a.string(),
      status: a.string(),
    }),
    ReviewResult: a.customType({ ok: a.boolean().required(), status: a.string().required() }),
    DeleteResult: a.customType({ ok: a.boolean().required(), reason: a.string() }),

    // 自分の登録を作る・直す（ログインした本人）
    saveMyRegistration: a
      .mutation()
      .arguments({
        name: a.string().required(),
        gradYear: a.integer().required(),
        seminar: a.string().required(),
        isPublic: a.boolean().required(),
        shareContacts: a.string(),
      })
      .returns(a.ref('SaveResult').required())
      .authorization((allow) => [allow.authenticated()])
      .handler(a.handler.function(saveMyRegistration)),

    // 登録の承認・却下・承認の取り消し（会長だけ）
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

    // ここから掲示板・近況。承認の状態と卒業年は board-api で確かめる
    listBoard: a
      .query()
      .arguments({ gradYear: a.integer(), nextToken: a.string() })
      .returns(a.ref('BoardPage').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    listBoardYears: a
      .query()
      .returns(a.ref('BoardYear').required().array().required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    writeBoardPost: a
      .mutation()
      .arguments({ body: a.string().required(), parentId: a.id() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    removeBoardPost: a
      .mutation()
      .arguments({ postId: a.id().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    reportBoardPost: a
      .mutation()
      .arguments({ postId: a.id().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    saveMyNote: a
      .mutation()
      .arguments({ note: a.string().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),
    setBoardMail: a
      .mutation()
      .arguments({ enabled: a.boolean().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.groups(['members', 'admins'])])
      .handler(a.handler.function(boardApi)),

    // 通報の確認（会長だけ）
    listReportedPosts: a
      .query()
      .returns(a.ref('BoardReportView').required().array().required())
      .authorization((allow) => [allow.group('admins')])
      .handler(a.handler.function(boardApi)),
    resolveBoardReport: a
      .mutation()
      .arguments({ reportId: a.id().required(), removePost: a.boolean().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.group('admins')])
      .handler(a.handler.function(boardApi)),
    // 会員の近況を消す（会長だけ）
    clearMemberNote: a
      .mutation()
      .arguments({ memberId: a.id().required() })
      .returns(a.ref('BoardResult').required())
      .authorization((allow) => [allow.group('admins')])
      .handler(a.handler.function(boardApi)),
  })
  .authorization((allow) => [
    allow.resource(saveMyRegistration),
    allow.resource(reviewMember),
    allow.resource(listPublicMembers).to(['query']),
    allow.resource(deleteMyRegistration),
    allow.resource(boardApi),
    allow.resource(boardWeeklyMail).to(['query']),
  ]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'identityPool' },
});
