// 一番下の帯
import { HOME } from '../../hp/content'
import type { Go } from './parts'

export function Footer({ siteName, stickyBar, go }: { siteName: string; stickyBar: boolean; go: Go }) {
  return (
    <footer className={`bg-navy text-white ${stickyBar ? 'pb-24' : ''}`}>
      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <p className="hp-head text-[18px]">{siteName}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {HOME.footerLinks.map((l) => (
            <li key={l.href}>
              <button
                type="button"
                onClick={() => void go(l.href)}
                className="min-h-[44px] text-[16px] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {l.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
