// v0 で作るトップページの部品との約束（docs/v0-prompts/top-page.md と同じ。名前を変えない）
export type HomePhoto = { src: string; caption: string };

export type HomeOldPhoto = HomePhoto & { decade: string; credit: string };

export type HomePageProps = {
  siteName: string;
  intro: string;
  now: string;
  aiStory: string;
  notices: { id: string; title: string; date: string }[] | 'loading' | 'error';
  timeline: { year: string; event: string }[];
  heroPhoto: HomePhoto | null;
  seasonPhotos: HomePhoto[];
  timelinePhotos: HomePhoto[];
  oldPhotos: HomeOldPhoto[];
  facebookUrl: string;
  instagramUrl: string | null;
  githubUrl: string;
  signedIn: boolean;
  go: (path: string) => Promise<void>;
  openUrl: (url: string) => Promise<void>;
};
