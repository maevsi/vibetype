export const getIsIos = (navigator: {
  maxTouchPoints: number
  platform: string
  userAgent: string
}) =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  // iPadOS reports itself as a Mac
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
