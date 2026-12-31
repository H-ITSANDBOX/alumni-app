// HP の短い文章はここだけに書く（導入文・要点の表・メニュー・トップの見出しなど）。
// 部品には文章を書かず、ここから渡す。長い本文は管理画面の「HP の文章」で直す

export type Fact = { label: string; value: string };

export type PublicPageKey =
  | 'about'
  | 'subsidy'
  | 'privacy'
  | 'contact'
  | 'join'
  | 'install'
  | 'login'
  | 'register'
  | 'forgot'
  | 'notices';

// 誰でも見られるページの題・導入文・要点の表。事実だけを書き、決めていない約束は書かない
export const PUBLIC_PAGES: Record<PublicPageKey, { title: string; lead: string; facts: Fact[] }> = {
  about: {
    title: '同窓会について',
    lead: '法政大学 工学部経営工学科と理工学部経営システム工学科の卒業生の集まりです。卒業生は全員が会員です。',
    facts: [
      { label: '対象', value: '全卒業生・在学生' },
      { label: '会費', value: '無料' },
      { label: '活動', value: 'ネットが中心' },
    ],
  },
  subsidy: {
    title: '集まりへの補助',
    lead: '卒業生どうしの集まりに、同窓会から補助を出します。',
    facts: [
      { label: '補助', value: '1人1,000円' },
      { label: '数え方', value: '実際に来た人数' },
    ],
  },
  privacy: {
    title: '個人情報の扱い',
    lead: '登録していただいた内容の扱いです。',
    facts: [
      { label: '会員の一覧', value: '公開を選んだ方だけ' },
      { label: '掲示板', value: '書くと名前・卒業年・ゼミが出ます' },
      { label: 'すべて見られる人', value: '会長' },
    ],
  },
  contact: {
    title: '問い合わせ',
    lead: '同窓会への質問や相談を送れます。返事は、入れていただいたメールアドレスに送ります。',
    facts: [{ label: '返事', value: '会長から' }],
  },
  join: {
    title: '一緒に作りませんか',
    lead: 'アプリづくりに参加する人を募集しています。学生も歓迎です。',
    facts: [
      { label: '作り方', value: 'AI と一緒に' },
      { label: 'コード', value: 'GitHub で公開' },
    ],
  },
  install: {
    title: 'ホーム画面に置く',
    lead: 'スマホのホーム画面に置くと、アプリのように開けます。',
    facts: [],
  },
  // ログインの画面には今、説明文が無いので空にする
  login: { title: 'ログイン', lead: '', facts: [] },
  register: {
    title: '登録する',
    lead: '連絡先を同窓会に知らせるための登録です。会長が卒業生であることを確かめて、承認します。',
    facts: [
      { label: '会費', value: '無料' },
      { label: '入力', value: 'メール・名前・卒業年・ゼミ' },
      { label: '承認', value: '会長が確かめます' },
    ],
  },
  forgot: { title: 'パスワードを忘れた方', lead: '登録したメールアドレスに、確認コードを送ります。', facts: [] },
  notices: { title: 'お知らせ', lead: '同窓会からのお知らせです。', facts: [] },
};

// 誰でも見られるページの上の帯
export const PUBLIC_CRUMB_HOME = 'トップ'; // パンくずの先頭
export const PUBLIC_CRUMB_SEP = '＞'; // パンくずの区切り
export const PUBLIC_NAV: { label: string; href: string }[] = [
  { label: '掲示板', href: '/board' },
  { label: 'お知らせ', href: '/notices' },
  { label: '同窓会について', href: '/about' },
];

export const PUBLIC_NAV_CTA = {
  signedOut: { label: '登録', href: '/register' },
  signedIn: { label: '自分の情報', href: '/me' },
};

// ログイン後の下のメニュー（admin は会長だけに出す）
export const MEMBER_NAV: { key: 'board' | 'members' | 'notices' | 'me' | 'admin'; label: string; href: string }[] = [
  { key: 'board', label: '掲示板', href: '/board' },
  { key: 'members', label: '会員の一覧', href: '/members' },
  { key: 'notices', label: 'お知らせ', href: '/notices' },
  { key: 'me', label: '自分の情報', href: '/me' },
  { key: 'admin', label: '管理画面', href: '/admin' },
];

const heroFacts: Fact[] = [
  { label: '名称', value: '同窓会 再始動' },
  { label: '対象', value: '全卒業生・在学生' },
  { label: '会費', value: '無料' },
  { label: '入力', value: 'メール・名前・卒業年・ゼミ' },
];

const uses: { title: string; body: string; href: string }[] = [
  { title: '掲示板で話す', body: '卒業年の掲示板で、近況や集まりの相談ができます。', href: '/board' },
  { title: 'お知らせ', body: '同窓会からのお知らせを読めます。', href: '/notices' },
  { title: '集まりへの補助', body: '卒業生どうしの集まりに、1人1,000円の補助を出します。', href: '/subsidy' },
];

// 「これから」のものは、今できることと混ざらないように「目指しています」で終える
const roadmap: { title: string; body: string; when: 'いま' | 'これから' }[] = [
  { title: 'AIと一緒に作る', body: '会長と AI が一緒に、この HP とアプリを作り、直しています。', when: 'いま' },
  { title: 'AIが事務を手伝う', body: 'AI が事務の下ごしらえをして、人が確かめる形を目指しています。', when: 'これから' },
  {
    title: 'AIが運営する同窓会',
    body: '日々の運営は AI が回し、人は集まって話すことを楽しめる同窓会を目指しています。',
    when: 'これから',
  },
];

// 見出しは、狭い画面で切れ目のよい所で折り返すように2つに分ける
const heroTitleLines = ['おかえり、', '経営工学の仲間へ'];

// トップの見出しと決まった文言
export const HOME = {
  heroTitle: heroTitleLines.join(''),
  heroTitleLines,
  heroRegisterButton: '無料・1分で登録',
  heroLoginLink: '登録済みの方はログイン',
  heroPhotoPrefix: '写真：',
  heroFacts,

  stepsTitle: '参加は3ステップ',
  stepsNote: '流れ図で読む、参加のしかた',
  steps: [
    { title: '登録する' },
    { title: '「やりたい」を押す・言い出す' },
    { title: '集まって', amount: '1人1,000円', amountSuffix: 'の補助', more: '補助の詳しい条件を見る' },
  ],

  usesTitle: '登録すると使えること',
  uses,

  nowTitle: 'いまの動き',

  noticesTitle: '新しいお知らせ',
  noticesButton: 'お知らせの一覧へ',
  noticesLoading: 'お知らせを読み込み中です',
  noticesLoadingShort: '読み込み中です…',
  noticesErrorTitle: 'お知らせを読み込めませんでした。',
  noticesErrorBody: '通信の具合かもしれません。少し時間をおいて、もう一度開いてください。',
  noticesEmpty: 'まだお知らせはありません。',

  board: {
    title: '卒業年の掲示板',
    body: '登録して承認された会員が、このアプリの中で使えます。書き込みには名前・卒業年・ゼミが出ます。',
    button: '掲示板へ',
  },

  seasonTitle: 'キャンパスの季節',
  seasonNote: '小金井の正門、なじみの店、同窓会の旗',
  currentPhotosTitle: 'いまのキャンパス',
  oldPhotosTitle: '昔の写真',
  creditPrefix: '出典：',

  aiTitle: 'AIと一緒に作り、AIが運営する同窓会へ',
  roadmapTitle: 'これからの道のり',
  roadmap,
  // この段は「まだできないこと」として破線で出す
  roadmapPlanned: 'これから',
  joinButton: '仲間になる（学生も歓迎）',
  codeButton: 'コードを見る（GitHub）',

  snsTitle: 'SNS でつながる',
  facebookButton: 'Facebook を開く',
  instagramButton: 'Instagram を開く',

  historyTitle: '学科の50年',
  historyNote: '横に動かして読めます',
  historyScrollLabel: '学科の年表。横に動かして読めます',

  moreTitle: 'そのほか',
  moreLinks: [
    { label: '同窓会について', href: '/about' },
    { label: '集まりへの補助', href: '/subsidy' },
    { label: 'ログイン', href: '/login' },
    { label: 'スマホのホーム画面に置く', href: '/install' },
  ],

  footerLinks: [
    { label: '問い合わせ', href: '/contact' },
    { label: '個人情報の扱い', href: '/privacy' },
  ],

  stickyText: '無料・1分で終わります',
  stickyButton: '登録する',
};
