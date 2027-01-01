import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { getSession } from '../auth';
import { formatDate } from '../format';
import { photoSrc } from '../hp/homeSections';
import { HERO_SLIDES, OLD_PHOTOS, SEASON_PHOTOS, TIMELINE_PHOTOS, type Photo } from '../hp/photos';
import { parseTimeline } from '../hp/timeline';
import { listNotices } from '../notices';
import { SITE } from '../site';
import { getSiteText } from '../siteText';
import HomePage from '../v0/HomePage';
import type { HomePageProps, HomePhoto } from '../v0/types';

const toHomePhoto = (p: Photo): HomePhoto => ({ src: photoSrc(p.source), caption: p.caption });

// トップページ。データを読んで、見た目の部品（v0 で作るもの）に渡す
export default function Home() {
  const [texts, setTexts] = useState({ intro: '', now: '', aiStory: '', timeline: '' });
  const [notices, setNotices] = useState<HomePageProps['notices']>('loading');
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    Promise.all([getSiteText('intro'), getSiteText('now'), getSiteText('aiStory'), getSiteText('timeline')]).then(
      ([intro, now, aiStory, timeline]) => setTexts({ intro, now, aiStory, timeline }),
    );
    listNotices()
      .then((all) => setNotices(all.slice(0, 3).map((n) => ({ id: n.id, title: n.title, date: formatDate(n.publishedAt) }))))
      .catch(() => setNotices('error'));
    getSession()
      .then((s) => setSignedIn(s.signedIn))
      .catch(() => setSignedIn(false));
  }, []);

  return (
    <HomePage
      siteName={SITE.name}
      intro={texts.intro}
      now={texts.now}
      aiStory={texts.aiStory}
      notices={notices}
      timeline={parseTimeline(texts.timeline)}
      heroSlides={HERO_SLIDES.map((s) => ({ ...toHomePhoto(s), kind: s.kind, decade: s.decade, credit: s.credit }))}
      seasonPhotos={SEASON_PHOTOS.map(toHomePhoto)}
      timelinePhotos={TIMELINE_PHOTOS.map(toHomePhoto)}
      oldPhotos={OLD_PHOTOS.map((p) => ({ ...toHomePhoto(p), decade: p.decade, credit: p.credit }))}
      facebookUrl={SITE.facebookUrl}
      instagramUrl={SITE.instagramUrl}
      githubUrl={SITE.githubUrl}
      signedIn={signedIn}
      go={async (path) => router.push(path as Href)}
      openUrl={async (url) => {
        await Linking.openURL(url);
      }}
      dom={{ style: { flex: 1 } }}
    />
  );
}
