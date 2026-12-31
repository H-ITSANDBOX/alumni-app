// AI と一緒に作り、AI が運営する同窓会の話と道のり
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { LineButton, Section } from './parts'
import { Roadmap } from './Roadmap'

export function AiStory({ aiStory, githubUrl, go, openUrl }: Pick<HomePageProps, 'aiStory' | 'githubUrl' | 'go' | 'openUrl'>) {
  return (
    <Section id="ai" title={HOME.aiTitle}>
      <p className="max-w-[42em] text-pretty text-[17px] leading-[1.9] whitespace-pre-line">{aiStory}</p>
      <Roadmap />
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <LineButton filled onClick={() => void go('/join')}>
          {HOME.joinButton}
        </LineButton>
        <LineButton onClick={() => void openUrl(githubUrl)}>{HOME.codeButton}</LineButton>
      </div>
    </Section>
  )
}
