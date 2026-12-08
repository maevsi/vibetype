import type { ModerationMultiModalInput } from 'openai/resources/moderations'

// Free of charge (https://platform.openai.com/docs/pricing#moderation).
const MODERATION_MODEL = 'omni-moderation-latest'
// OpenAI's own `flagged` verdict rejects harmless events, such as memorials for victims of violence or a murder mystery dinner, while a score of 0.5 in any category still catches harmful content.
const MODERATION_SCORE_THRESHOLD = 0.5

export const isModerationFlagged = async (
  input: string[] | ModerationMultiModalInput[],
) => {
  const { client } = useOpenAi()
  const moderation = await client.moderations
    .create({ input, model: MODERATION_MODEL })
    .catch((error: unknown) => {
      console.error('Moderation failed', error)

      throw createAppError({
        status: 503,
        statusText: 'Moderation unavailable',
      })
    })

  return moderation.results.some((result) =>
    Object.values(result.category_scores).some(
      (score) => score >= MODERATION_SCORE_THRESHOLD,
    ),
  )
}
