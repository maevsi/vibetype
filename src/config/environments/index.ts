import type { DefineNuxtConfig } from 'nuxt/config'

import { developmentConfig } from './development.ts'
import { productionConfig } from './production.ts'

export const environmentsConfig: ReturnType<DefineNuxtConfig> = {
  ...developmentConfig,
  ...productionConfig,
}
