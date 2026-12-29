import { describe, expect, test } from 'vitest'

import {
  getRecommendationTopPick,
  RECOMMENDATION_TOP_PICK_MINIMUM_SCORE,
} from '#src/app/utils/recommendation'

const now = new Date('2026-01-01T00:00:00.000Z')

const createRecommendation = ({
  matchScore,
  start,
}: {
  matchScore?: number
  start: string
}) => ({ event: { start }, matchScore })

describe('getRecommendationTopPick', () => {
  test('accepts a score at the minimum and a start on the last day ahead', () => {
    const recommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE,
      start: '2026-01-31T23:59:59.999Z',
    })

    expect(getRecommendationTopPick([recommendation], now)).toBe(recommendation)
  })

  test('rejects a recommendation without a match score', () => {
    expect(
      getRecommendationTopPick(
        [createRecommendation({ start: '2026-01-02T00:00:00.000Z' })],
        now,
      ),
    ).toBeUndefined()
  })

  test.each([Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects the non-finite match score %s',
    (matchScore) => {
      expect(
        getRecommendationTopPick(
          [
            createRecommendation({
              matchScore,
              start: '2026-01-02T00:00:00.000Z',
            }),
          ],
          now,
        ),
      ).toBeUndefined()
    },
  )

  test('rejects a score just below the minimum', () => {
    expect(
      getRecommendationTopPick(
        [
          createRecommendation({
            matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE - 0.01,
            start: '2026-01-02T00:00:00.000Z',
          }),
        ],
        now,
      ),
    ).toBeUndefined()
  })

  test('rejects a start one day beyond the last day ahead', () => {
    expect(
      getRecommendationTopPick(
        [
          createRecommendation({
            matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE,
            start: '2026-02-01T00:00:00.000Z',
          }),
        ],
        now,
      ),
    ).toBeUndefined()
  })

  test('accepts an ongoing event', () => {
    const recommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE,
      start: '2025-12-31T00:00:00.000Z',
    })

    expect(getRecommendationTopPick([recommendation], now)).toBe(recommendation)
  })

  test('returns nothing for no recommendations', () => {
    expect(getRecommendationTopPick([], now)).toBeUndefined()
  })

  test('picks the highest scoring candidate, not the first recommendation', () => {
    const firstRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE + 0.01,
      start: '2026-01-02T00:00:00.000Z',
    })
    const highestScoringRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE + 0.15,
      start: '2026-01-03T00:00:00.000Z',
    })
    const lowestScoringRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE - 0.01,
      start: '2026-01-04T00:00:00.000Z',
    })

    expect(
      getRecommendationTopPick(
        [
          firstRecommendation,
          highestScoringRecommendation,
          lowestScoringRecommendation,
        ],
        now,
      ),
    ).toBe(highestScoringRecommendation)
  })

  test('picks a lower score inside the window over a higher score beyond it', () => {
    const highestScoringRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE + 0.15,
      start: '2026-02-01T00:00:00.000Z',
    })
    const lowerScoringRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE,
      start: '2026-01-31T00:00:00.000Z',
    })

    expect(
      getRecommendationTopPick(
        [highestScoringRecommendation, lowerScoringRecommendation],
        now,
      ),
    ).toBe(lowerScoringRecommendation)
  })

  test('picks the earlier recommendation when candidates share the highest score', () => {
    const earlierRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE + 0.15,
      start: '2026-01-02T00:00:00.000Z',
    })
    const laterRecommendation = createRecommendation({
      matchScore: RECOMMENDATION_TOP_PICK_MINIMUM_SCORE + 0.15,
      start: '2026-01-03T00:00:00.000Z',
    })

    expect(
      getRecommendationTopPick(
        [earlierRecommendation, laterRecommendation],
        now,
      ),
    ).toBe(earlierRecommendation)
  })
})
