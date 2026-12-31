// 新しいお知らせ（3件まで）
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { LineButton, Section, type Go } from './parts'

function NoticeList({
  notices,
  go,
}: {
  notices: HomePageProps['notices']
  go: Go
}) {
  if (notices === 'loading') {
    return (
      <div aria-busy="true" aria-live="polite">
        <p className="sr-only">{HOME.noticesLoading}</p>
        <ul className="border-y border-navy">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex min-h-[64px] items-center gap-6 border-b border-navy/30 last:border-b-0">
              <span className="h-4 w-24 animate-pulse bg-navy/15" />
              <span className="h-4 flex-1 animate-pulse bg-navy/10" />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[14px]" aria-hidden="true">{HOME.noticesLoadingShort}</p>
      </div>
    )
  }

  if (notices === 'error') {
    return (
      <div role="status" className="border-2 border-dashed border-navy px-5 py-6">
        <p className="font-bold">{HOME.noticesErrorTitle}</p>
        <p className="mt-1 text-[16px] leading-relaxed">
          {HOME.noticesErrorBody}
        </p>
      </div>
    )
  }

  // 並べ替えはアプリ側で済んでいる（日付が「2026年12月5日」の形で、文字の並べ替えでは順がずれるため）
  const latest = notices.slice(0, 3)

  if (latest.length === 0) {
    return <p className="border-y border-navy py-6">{HOME.noticesEmpty}</p>
  }

  return (
    <ul className="border-y border-navy">
      {latest.map((n) => (
        <li key={n.id} className="border-b border-navy/30 last:border-b-0">
          <button
            type="button"
            onClick={() => void go('/notices/' + n.id)}
            className="hp-focus flex min-h-[64px] w-full flex-col items-start gap-1 py-4 text-left transition-colors hover:bg-pale-navy md:flex-row md:items-center md:gap-8 md:px-3"
          >
            <span className="hp-mono shrink-0 text-[15px] md:w-32">{n.date}</span>
            <span className="text-pretty text-[17px] font-bold leading-snug">{n.title}</span>
            <span aria-hidden="true" className="hp-mono ml-auto hidden text-[18px] md:inline">
              {'→'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Notices({ notices, go }: { notices: HomePageProps['notices']; go: Go }) {
  return (
    <Section id="notices" title={HOME.noticesTitle}>
      <NoticeList notices={notices} go={go} />
      <div className="mt-6">
        <LineButton onClick={() => void go('/notices')}>
          {HOME.noticesButton}
          <span aria-hidden="true" className="hp-mono">{'→'}</span>
        </LineButton>
      </div>
    </Section>
  )
}
