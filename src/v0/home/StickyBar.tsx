// 下に出る登録の帯
import { HOME } from '../../hp/content'
import { RegisterButton, type Go } from './parts'

export function StickyBar({ go }: { go: Go }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-navy bg-white">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-2 md:px-8">
        <p className="text-[14px] font-bold leading-snug md:text-[16px]">{HOME.stickyText}</p>
        <RegisterButton compact onClick={() => void go('/register')} label={HOME.stickyButton} />
      </div>
    </div>
  )
}
