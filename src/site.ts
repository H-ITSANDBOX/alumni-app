export const SITE: {
  name: string;
  shortName: string;
  tagline: string;
  facebookUrl: string;
  instagramUrl: string | null;
  deptUrl: string | null;
  rikeiAlumniUrl: string | null;
  githubUrl: string;
} = {
  name: '法政大学理工学部経営システム工学科&法政大学工学部経営工学科同窓会',
  // 帯などの狭い所で使う名前（public/manifest.json の short_name と同じ）
  shortName: '経営工学 同窓会',
  tagline: '工学部の卒業生が、AI と一緒に自分たちで作って遊ぶ同窓会アプリです。',
  facebookUrl: 'https://www.facebook.com/HoseiISadmin',
  githubUrl: 'https://github.com/H-ITSANDBOX/alumni-app',
  // 下の3つは、会長からアドレスを聞いたら入れる。null のあいだはリンクを出さない
  instagramUrl: null,
  deptUrl: null,
  rikeiAlumniUrl: null,
};
