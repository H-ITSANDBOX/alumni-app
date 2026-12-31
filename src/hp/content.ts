// HP の短い文章はここだけに書く（導入文・要点の表・メニュー・トップの見出しなど）。
// 部品には文章を書かず、ここから渡す。長い本文は管理画面の「HP の文章」で直す

export type Fact = { label: string; value: string };
export type PageLink = { label: string; href: string };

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

// 誰でも見られるページの題・導入文・要点の表・関連する項目（右の列のリンク）。事実だけを書き、決めていない約束は書かない
export const PUBLIC_PAGES: Record<PublicPageKey, { title: string; lead: string; facts: Fact[]; links: PageLink[] }> = {
  about: {
    title: '同窓会について',
    lead: '法政大学 工学部経営工学科と理工学部経営システム工学科の卒業生の集まりです。卒業生は全員が会員です。',
    facts: [
      { label: '対象', value: '全卒業生・在学生' },
      { label: '会費', value: '無料' },
      { label: '活動', value: 'ネットが中心' },
    ],
    links: [
      { label: '登録する', href: '/register' },
      { label: '集まりへの補助', href: '/subsidy' },
      { label: '一緒に作りませんか', href: '/join' },
    ],
  },
  subsidy: {
    title: '集まりへの補助',
    lead: '卒業生どうしの集まりに、同窓会から補助を出します。',
    facts: [
      { label: '補助', value: '1人1,000円' },
      { label: '数え方', value: '実際に来た人数' },
    ],
    links: [
      { label: '問い合わせ', href: '/contact' },
      { label: '登録する', href: '/register' },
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
    links: [
      { label: '問い合わせ', href: '/contact' },
      { label: '登録する', href: '/register' },
    ],
  },
  contact: {
    title: '問い合わせ',
    lead: '同窓会への質問や相談を送れます。返事は、入れていただいたメールアドレスに送ります。',
    facts: [{ label: '返事', value: '会長から' }],
    links: [{ label: '個人情報の扱い', href: '/privacy' }],
  },
  join: {
    title: '一緒に作りませんか',
    lead: 'アプリづくりに参加する人を募集しています。学生も歓迎です。',
    facts: [
      { label: '作り方', value: 'AI と一緒に' },
      { label: 'コード', value: 'GitHub で公開' },
    ],
    links: [],
  },
  install: {
    title: 'ホーム画面に置く',
    lead: 'スマホのホーム画面に置くと、アプリのように開けます。',
    facts: [],
    links: [
      { label: '登録する', href: '/register' },
      { label: 'ログイン', href: '/login' },
    ],
  },
  // ログインの画面には今、説明文が無いので空にする
  login: {
    title: 'ログイン',
    lead: '',
    facts: [],
    links: [
      { label: 'パスワードを忘れた方', href: '/forgot' },
      { label: 'まだ登録していない方はこちら', href: '/register' },
    ],
  },
  register: {
    title: '登録する',
    lead: '連絡先を同窓会に知らせるための登録です。会長が卒業生であることを確かめて、承認します。',
    facts: [
      { label: '会費', value: '無料' },
      { label: '入力', value: 'メール・名前・卒業年・ゼミ' },
      { label: '承認', value: '会長が確かめます' },
    ],
    links: [
      { label: '登録済みの方はログイン', href: '/login' },
      { label: '個人情報の扱い', href: '/privacy' },
    ],
  },
  forgot: { title: 'パスワードを忘れた方', lead: '登録したメールアドレスに、確認コードを送ります。', facts: [], links: [] },
  notices: { title: 'お知らせ', lead: '同窓会からのお知らせです。', facts: [], links: [] },
};

// 誰でも見られるページの上の帯
export const PUBLIC_CRUMB_HOME = 'トップ'; // パンくずの先頭
export const PUBLIC_CRUMB_SEP = '/'; // パンくずの区切り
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

// amount は本文の中の金額。オレンジの地で目立たせる
const uses: { title: string; body: string; href: string; amount?: string }[] = [
  { title: '掲示板で話す', body: '卒業年の掲示板で、近況や集まりの相談ができます。', href: '/board' },
  { title: 'お知らせ', body: '同窓会からのお知らせを読めます。', href: '/notices' },
  { title: '集まりへの補助', body: '卒業生どうしの集まりに、1人1,000円の補助を出します。', href: '/subsidy', amount: '1人1,000円' },
];

// 「これから」のものは、今できることと混ざらないように「目指しています」で終える
// label は枠の下の札（v0 と同じ言葉）
const roadmap: { title: string; body: string; when: 'いま' | 'これから'; label: string }[] = [
  { title: 'AIと一緒に作る', body: '会長と AI が一緒に、この HP とアプリを作り、直しています。', when: 'いま', label: '実施中' },
  { title: 'AIが事務を手伝う', body: 'AI が事務の下ごしらえをして、人が確かめる形を目指しています。', when: 'これから', label: '次の段階' },
  {
    title: 'AIが運営する同窓会',
    body: '日々の運営は AI が回し、人は集まって話すことを楽しめる同窓会を目指しています。',
    when: 'これから',
    label: '目指す姿',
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

  joinTitle: 'ネットから、同窓会に加わる',
  joinNote: '流れ図で読む、新しい参加のかたち',
  joinBody:
    'これまで同窓会に顔を出したことがない人も、案内が届かなかった人も、ここから加われます。会場へ行かなくても、スマホから登録すれば、同期やゼミの仲間とつながる機能が使えるようになります。',
  // 端子（角の丸い枠）と処理（四角い枠）。label は枠の下に出す図の記号の説明
  joinFlow: [
    { shape: 'terminal', title: 'これまで', sub: '案内が届かない・連絡先がわからない', label: '端子：いまの状態' },
    { shape: 'process', title: 'スマホで登録', sub: 'メール・名前・卒業年・ゼミ。会費はいりません', label: '処理：ネットから参加' },
    { shape: 'terminal', title: 'つながる機能が使える', sub: '会長が卒業生だと確かめたら使えます', label: '端子：利用開始' },
  ] as { shape: 'terminal' | 'process'; title: string; sub: string; label: string }[],

  usesTitle: '登録すると使えること',
  uses,

  noticesTitle: '新しいお知らせ',
  noticesButton: 'お知らせの一覧へ',
  noticesLoading: 'お知らせを読み込み中です',
  noticesLoadingShort: '読み込み中です…',
  noticesErrorTitle: 'お知らせを読み込めませんでした。',
  noticesErrorBody: '通信の具合かもしれません。少し時間をおいて、もう一度開いてください。',
  noticesEmpty: 'まだお知らせはありません。',

  board: {
    title: '掲示板',
    note: '書き込みはアプリの中で',
    body: '掲示板の書き込みは、誰でも見られるページには載せていません。登録して承認された会員だけが、このアプリの中で読み書きできます。近況や集まりの相談を、仲間うちで安心して話せるようにするためです。',
    // 破線の枠は誰でも見られるもの、実線の枠は会員だけのもの
    diagram: {
      open: { title: 'このホームページ', sub: '誰でも見られる。お知らせや写真を載せます' },
      members: { title: '卒業年の掲示板', sub: '承認された会員だけ。書き込みには名前・卒業年・ゼミが出ます' },
    },
    legend: '破線は誰でも見られる、実線は承認された会員だけ',
    registerButton: '登録して掲示板を使う',
    button: '掲示板へ',
  },

  seasonTitle: 'キャンパスの季節',
  seasonNote: 'いまの小金井と、あの頃の写真',
  currentPhotosTitle: 'いまのキャンパス',
  oldPhotosTitle: '昔の写真',
  creditPrefix: '出典：',

  aiTitle: 'AIと一緒に作り、AIが運営する同窓会へ',
  roadmapTitle: 'これからの道のり',
  roadmap,
  // この段は「まだできないこと」として破線で出す
  roadmapPlanned: 'これから',
  roadmapLegend: '実線は実施中、破線はこれから取り組むこと',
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
