import { describe, expect, test } from 'vitest'

import {
  getDuration,
  getEmailDateTimeFormatter,
  groupByDay,
  hasSameUtcOffset,
} from '#src/shared/utils/dateTime'

describe('getDuration', () => {
  test('returns zero duration for same date', () => {
    const now = new Date('2023-01-01T00:00:00Z')
    const result = getDuration(now, now)
    expect(result).toEqual({
      years: 0,
      months: 0,
      weeks: 0,
      days: 0,
      hours: 0,
      minutes: 0,
    })
  })

  test('handles simple duration under a month', () => {
    const from = new Date('2023-01-01T00:00:00Z')
    const to = new Date('2023-01-15T12:30:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 0,
      months: 0,
      weeks: 2,
      days: 0,
      hours: 12,
      minutes: 30,
    })
  })

  test('handles full years and months', () => {
    const from = new Date('2020-01-01T00:00:00Z')
    const to = new Date('2023-04-01T00:00:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 3,
      months: 3,
      weeks: 0,
      days: 0,
      hours: 0,
      minutes: 0,
    })
  })

  test('handles crossing year boundary with negative month diff', () => {
    const from = new Date('2022-12-01T00:00:00Z')
    const to = new Date('2023-02-01T00:00:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 0,
      months: 2,
      weeks: 0,
      days: 0,
      hours: 0,
      minutes: 0,
    })
  })

  test('handles time difference with hours and minutes', () => {
    const from = new Date('2023-01-01T10:00:00Z')
    const to = new Date('2023-01-01T15:45:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 0,
      months: 0,
      weeks: 0,
      days: 0,
      hours: 5,
      minutes: 45,
    })
  })

  test('handles reverse dates (from > to)', () => {
    const to = new Date('2023-01-01T10:00:00Z')
    const from = new Date('2022-12-01T10:00:00Z')
    const result = getDuration(from, to)
    const reversedResult = getDuration(to, from)
    expect(result).toEqual(reversedResult)
  })

  test('handles duration with partial weeks and days', () => {
    const from = new Date('2023-01-01T00:00:00Z')
    const to = new Date('2023-01-12T00:00:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 0,
      months: 0,
      weeks: 1,
      days: 4,
      hours: 0,
      minutes: 0,
    })
  })

  test('handles leap year difference correctly', () => {
    const from = new Date('2020-02-29T00:00:00Z')
    const to = new Date('2021-02-28T00:00:00Z')
    const result = getDuration(from, to)
    expect(result).toEqual({
      years: 0,
      months: 11,
      weeks: 4,
      days: 2,
      hours: 0,
      minutes: 0,
    })
  })
})

describe('getEmailDateTimeFormatter', () => {
  const testDate = new Date(Date.UTC(2023, 6, 10, 14, 30))

  test('should return a formatter instance of Intl.DateTimeFormat', () => {
    const formatter = getEmailDateTimeFormatter('en-US')
    expect(formatter).toBeInstanceOf(Intl.DateTimeFormat)
  })

  test('should format date correctly in en-US locale', () => {
    const formatter = getEmailDateTimeFormatter('en-US')
    const formatted = formatter.format(testDate)
    expect(formatted).toMatch(/Jul \d{1,2}, 2023,? \d{1,2}:\d{2} [AP]M UTC/)
  })

  test('should format date correctly in de-DE locale', () => {
    const formatter = getEmailDateTimeFormatter('de-DE')
    const formatted = formatter.format(testDate)
    expect(formatted).toMatch(/10. Juli 2023, \d{2}:\d{2} UTC/)
  })

  test('should use UTC time zone regardless of locale', () => {
    const enFormatter = getEmailDateTimeFormatter('en-US')
    const frFormatter = getEmailDateTimeFormatter('de-DE')

    const enFormatted = enFormatter.format(testDate)
    const frFormatted = frFormatter.format(testDate)

    expect(enFormatted).toContain('UTC')
    expect(frFormatted).toContain('UTC')
  })

  test('should format date in the given time zone when provided', () => {
    const formatter = getEmailDateTimeFormatter('en-US', 'America/New_York')

    expect(formatter.resolvedOptions().timeZone).toBe('America/New_York')

    const parts = formatter.formatToParts(testDate)
    const hourPart = parts.find((part) => part.type === 'hour')
    const minutePart = parts.find((part) => part.type === 'minute')
    expect(hourPart?.value).toBe('10')
    expect(minutePart?.value).toBe('30')
  })

  test('should fall back to UTC for an invalid time zone', () => {
    const formatter = getEmailDateTimeFormatter('en-US', 'not-a-time-zone')
    expect(formatter.resolvedOptions().timeZone).toBe('UTC')
  })
})

describe('groupByDay', () => {
  test('groups consecutive items by their calendar day in the time zone', () => {
    const groups = groupByDay({
      getDate: (start) => start,
      items: [
        '2026-11-16T22:00:00Z',
        '2026-11-17T04:59:00Z', // 23:59 in New York, but already the next day in UTC
        '2026-11-17T05:00:00Z',
        '2026-11-19T18:00:00Z',
        '2026-11-22T18:00:00Z', // the last day of the coming week
        '2026-11-23T18:00:00Z', // a week from today
        '2026-11-15T18:00:00Z', // yesterday
        '2026-11-16T23:00:00Z',
      ],
      now: new Date('2026-11-16T20:00:00Z'),
      timeZone: 'America/New_York',
    })

    expect(groups).toEqual([
      {
        day: new Date('2026-11-16T00:00:00Z'),
        items: ['2026-11-16T22:00:00Z', '2026-11-17T04:59:00Z'],
        relativeDay: 'today',
      },
      {
        day: new Date('2026-11-17T00:00:00Z'),
        items: ['2026-11-17T05:00:00Z'],
        relativeDay: 'tomorrow',
      },
      {
        day: new Date('2026-11-19T00:00:00Z'),
        items: ['2026-11-19T18:00:00Z'],
        relativeDay: 'week',
      },
      {
        day: new Date('2026-11-22T00:00:00Z'),
        items: ['2026-11-22T18:00:00Z'],
        relativeDay: 'week',
      },
      {
        day: new Date('2026-11-23T00:00:00Z'),
        items: ['2026-11-23T18:00:00Z'],
        relativeDay: undefined,
      },
      {
        day: new Date('2026-11-15T00:00:00Z'),
        items: ['2026-11-15T18:00:00Z'],
        relativeDay: undefined,
      },
      {
        day: new Date('2026-11-16T00:00:00Z'),
        items: ['2026-11-16T23:00:00Z'],
        relativeDay: 'today',
      },
    ])
  })
})

describe('hasSameUtcOffset', () => {
  test('compares offsets at the given moment, not zone names', () => {
    const summer = new Date('2026-07-15T18:00:00Z')
    const winter = new Date('2026-01-15T18:00:00Z')

    expect(hasSameUtcOffset('Europe/Berlin', 'Europe/Paris', summer)).toBe(true)
    expect(hasSameUtcOffset('Europe/Berlin', 'Europe/London', summer)).toBe(
      false,
    )
    expect(hasSameUtcOffset('Europe/London', 'UTC', summer)).toBe(false)
    expect(hasSameUtcOffset('Europe/London', 'UTC', winter)).toBe(true)
    expect(hasSameUtcOffset('Europe/Berlin', 'Not/AZone', summer)).toBe(false)
  })
})
