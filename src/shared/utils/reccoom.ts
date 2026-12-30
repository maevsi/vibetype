export type ReccoomEventOccurrence = {
  slug: string
  start: string
  username?: string | null
}

export type ReccoomEvent = {
  dates: string[]
  description: string
  end: string | null
  event_id: string
  event_ids: string[]
  name: string
  occurrences?: ReccoomEventOccurrence[]
  start: string
  urls: string[]
}

export const getReccoomCookieHeader = ({
  cookieName,
  jwt,
}: {
  cookieName: string
  jwt?: string
}) => (jwt ? { cookie: `${cookieName}=${jwt}` } : undefined)

export const getReccoomUniqueUrls = ({
  fallbackUrl = undefined,
  urls = [],
}: {
  fallbackUrl?: string | null
  urls?: readonly (string | null | undefined)[]
}): string[] => [
  ...new Set(
    [...urls, fallbackUrl].filter(
      (url): url is string => typeof url === 'string' && url.length > 0,
    ),
  ),
]

// returns the occurrences that add to an event's scalar start, sorted chronologically
export const getRecurringDates = ({
  dates = [],
  start = undefined,
}: {
  dates?: readonly (string | null | undefined)[]
  start?: string | null
} = {}): string[] => {
  const uniqueDates = [
    ...new Set(
      dates.filter(
        (date): date is string => typeof date === 'string' && date.length > 0,
      ),
    ),
  ]
  const startTime = start ? Date.parse(start) : NaN
  const furtherDates = Number.isNaN(startTime)
    ? uniqueDates
    : uniqueDates.filter((date) => Date.parse(date) !== startTime)

  if (uniqueDates.length <= 1 && furtherDates.length === 0) return []

  return furtherDates.sort((a, b) => Date.parse(a) - Date.parse(b))
}
