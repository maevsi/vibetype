import { UAParser } from 'ua-parser-js'

import { getIsIos } from './ios'

export const getBrowserPlatform = (navigator: {
  maxTouchPoints: number
  platform: string
  userAgent: string
}) => {
  if (UAParser(navigator.userAgent).os.is('Android')) return 'android'
  if (getIsIos(navigator)) return 'ios'

  return undefined
}
