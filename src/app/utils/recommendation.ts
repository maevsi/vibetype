export const RECOMMENDATION_TOP_PICK_MINIMUM_SCORE = 0.8
export const RECOMMENDATION_TOP_PICK_MAXIMUM_DAYS_AHEAD = 30

const getCalendarDay = (date: Date): number =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

const isWithinMaximumDaysAhead = (start: string, now: Date): boolean => {
  const startDate = new Date(start)
  const maximumDate = new Date(now)
  maximumDate.setUTCDate(
    maximumDate.getUTCDate() + RECOMMENDATION_TOP_PICK_MAXIMUM_DAYS_AHEAD,
  )

  return getCalendarDay(startDate) <= getCalendarDay(maximumDate)
}

const getRecommendationMatchScoreInWindow = <
  Recommendation extends { event: { start: string }; matchScore?: number },
>(
  recommendation: Recommendation,
  now: Date,
): number | undefined => {
  const { matchScore } = recommendation

  if (
    matchScore === undefined ||
    !Number.isFinite(matchScore) ||
    matchScore < RECOMMENDATION_TOP_PICK_MINIMUM_SCORE ||
    !isWithinMaximumDaysAhead(recommendation.event.start, now)
  )
    return undefined

  return matchScore
}

export const getRecommendationTopPick = <
  Recommendation extends { event: { start: string }; matchScore?: number },
>(
  recommendations: readonly Recommendation[],
  now: Date = new Date(),
): Recommendation | undefined =>
  recommendations.reduce<
    { matchScore: number; recommendation: Recommendation } | undefined
  >((topPick, recommendation) => {
    const matchScore = getRecommendationMatchScoreInWindow(recommendation, now)

    return matchScore === undefined ||
      (topPick !== undefined && topPick.matchScore >= matchScore)
      ? topPick
      : { matchScore, recommendation }
  }, undefined)?.recommendation
