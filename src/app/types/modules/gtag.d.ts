declare global {
  interface Window {
    [key: `ga-disable-${string}`]: boolean | undefined
    gtag?: (
      command: 'event',
      name: string,
      parameters: Record<string, boolean | string>,
    ) => void
  }
}

export {}
