import type { ScreeningConfig, ScreeningProvider } from '@/domain/screening'
import screeningConfig from '../../../config/screening.json'
import { fixtureProvider } from './fixture'
import { openSanctionsProvider } from './opensanctions'

export const screeningCfg: ScreeningConfig = screeningConfig

export function getScreeningProvider(): ScreeningProvider {
  if (process.env.SCREENING_PROVIDER !== 'opensanctions') return fixtureProvider
  const key = process.env.OPENSANCTIONS_API_KEY
  // Never fall back to the fictional list: real listed parties would screen clear.
  if (!key) throw new Error('OpenSanctions is not configured')
  return openSanctionsProvider(key)
}
