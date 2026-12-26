'use dom';
// 仮のトップページ。v0 で作ったものが届いたら、まるごと置き換える（計画の作業4）
import { useEffect, useState } from 'react';
import { homeSections, showRegisterBar } from '../hp/homeSections';
import './global.css';
import type { HomePageProps } from './types';

type Props = HomePageProps & { dom?: import('expo/dom').DOMProps };

const link = 'min-h-11 inline-flex items-center underline text-[#1F3A93]';

export default function HomePage(p: Props) {
  const show = homeSections(p);
  const [bar, setBar] = useState(false);
  useEffect(() => {
    const onScroll = () => setBar(showRegisterBar(window.scrollY, p.signedIn));
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [p.signedIn]);

  return (
    <main className="text-[#222] text-base leading-relaxed">
      <section className="bg-[#1F3A93] text-white px-6 py-16">
        <p className="text-sm">{p.siteName}</p>
        <h1 className="text-3xl font-bold mt-2">おかえり、経営工学の仲間へ</h1>
        <button onClick={() => p.go('/register')} className="mt-6 min-h-11 rounded-full bg-[#F39800] px-6 font-bold text-[#1A1A1A]">
          無料・1分で登録
        </button>
      </section>
      <div className="max-w-[720px] mx-auto px-6 py-8 flex flex-col gap-8">
        <p className="whitespace-pre-line">{p.intro}</p>
        <section>
          <h2 className="text-xl font-bold">参加は3ステップ</h2>
          <ol className="flex flex-col sm:flex-row gap-4 mt-3">
            <li>登録する</li>
            <li>「やりたい」を押す・言い出す</li>
            <li>
              <button className={link} onClick={() => p.go('/subsidy')}>集まって 1人1,000円の補助</button>
            </li>
          </ol>
        </section>
        <section>
          <h2 className="text-xl font-bold">いまの動き</h2>
          <p className="whitespace-pre-line mt-2">{p.now}</p>
        </section>
        <section>
          <h2 className="text-xl font-bold">新しいお知らせ</h2>
          {p.notices === 'loading' ? <p>読み込み中…</p> : null}
          {p.notices === 'error' ? <p>いまはお知らせを読み込めません</p> : null}
          {Array.isArray(p.notices) && p.notices.length === 0 ? <p>まだお知らせはありません</p> : null}
          {Array.isArray(p.notices)
            ? p.notices.map((n) => (
                <button key={n.id} className={`${link} block`} onClick={() => p.go(`/notices/${n.id}`)}>
                  {n.date}　{n.title}
                </button>
              ))
            : null}
          <button className={link} onClick={() => p.go('/notices')}>お知らせの一覧へ</button>
        </section>
        {show.seasonPhotos ? (
          <section>
            <h2 className="text-xl font-bold">キャンパスの季節</h2>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {p.seasonPhotos.map((ph) => (
                <figure key={ph.src}>
                  <img src={ph.src} alt={ph.caption} />
                  <figcaption className="text-sm">{ph.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}
        <section>
          <h2 className="text-xl font-bold">AIと一緒に作る同窓会</h2>
          <p className="whitespace-pre-line mt-2">{p.aiStory}</p>
          <button onClick={() => p.go('/join')} className="mt-3 min-h-11 rounded-full bg-[#F39800] px-6 font-bold text-[#1A1A1A]">
            仲間になる（学生も歓迎）
          </button>
          <button className={`${link} ml-4`} onClick={() => p.openUrl(p.githubUrl)}>コードを見る（GitHub）</button>
        </section>
        <section>
          <h2 className="text-xl font-bold">SNS でつながる</h2>
          <button className={link} onClick={() => p.openUrl(p.facebookUrl)}>Facebook</button>
          {show.instagram && p.instagramUrl ? (
            <button className={`${link} ml-4`} onClick={() => p.openUrl(p.instagramUrl as string)}>Instagram</button>
          ) : null}
        </section>
        {show.timeline ? (
          <section>
            <h2 className="text-xl font-bold">学科の50年</h2>
            <ol className="flex gap-4 overflow-x-auto mt-3">
              {p.timeline.map((t) => (
                <li key={`${t.year}-${t.event}`} className="min-w-[150px]">
                  <b>{t.year}</b>
                  <br />
                  {t.event}
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        <nav className="flex flex-wrap gap-4">
          {[['/about', '同窓会について'], ['/subsidy', '集まりへの補助'], ['/login', 'ログイン'], ['/install', 'スマホのホーム画面に置く']].map(([to, label]) => (
            <button key={to} className={link} onClick={() => p.go(to)}>{label}</button>
          ))}
        </nav>
        <footer className="flex gap-4">
          <button className={link} onClick={() => p.go('/contact')}>問い合わせ</button>
          <button className={link} onClick={() => p.go('/privacy')}>個人情報の扱い</button>
        </footer>
      </div>
      {bar ? (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t p-3 text-center">
          <button onClick={() => p.go('/register')} className="min-h-11 rounded-full bg-[#F39800] px-6 font-bold text-[#1A1A1A]">登録する</button>
        </div>
      ) : null}
    </main>
  );
}
