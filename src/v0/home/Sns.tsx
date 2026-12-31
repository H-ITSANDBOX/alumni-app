// SNS へのボタン。Instagram は出すときだけ URL を渡す
import { HOME } from '../../hp/content'
import type { HomePageProps } from '../types'
import { LineButton, Section } from './parts'

export function Sns({ facebookUrl, instagramUrl, openUrl }: Pick<HomePageProps, 'facebookUrl' | 'instagramUrl' | 'openUrl'>) {
  return (
    <Section id="sns" title={HOME.snsTitle}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <LineButton onClick={() => void openUrl(facebookUrl)}>{HOME.facebookButton}</LineButton>
        {instagramUrl ? (
          <LineButton onClick={() => void openUrl(instagramUrl)}>{HOME.instagramButton}</LineButton>
        ) : null}
      </div>
    </Section>
  )
}
