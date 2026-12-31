// AI と一緒に作る話
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { LineButton, Section } from './parts'

export function AiStory({ aiStory, githubUrl, go, openUrl }: Pick<HomePageProps, 'aiStory' | 'githubUrl' | 'go' | 'openUrl'>) {
  return (
    <Section id="ai" title={HOME.aiTitleNow}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9] whitespace-pre-line">{aiStory}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <LineButton filled onClick={() => void go('/join')}>
          {HOME.joinButton}
        </LineButton>
        <LineButton onClick={() => void openUrl(githubUrl)}>{HOME.codeButton}</LineButton>
      </div>
    </Section>
  )
}
