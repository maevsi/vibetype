import { describe, expect, test, vi } from 'vitest'

const createMock = vi.fn()

vi.stubGlobal('useOpenAi', () => ({
  client: { moderations: { create: createMock } },
}))
vi.stubGlobal(
  'createAppError',
  ({ status, statusText }: { status: number; statusText: string }) =>
    Object.assign(new Error(statusText), { status }),
)

// isModerationFlagged relies on Nuxt auto-imports, stubbed above, that the type checker can't resolve outside of Nuxt either, so the import path is kept opaque to it
const MODERATION_MODULE_PATH = '#src/server/utils/moderation'
const { isModerationFlagged } = (await import(MODERATION_MODULE_PATH)) as {
  isModerationFlagged: (input: string[]) => Promise<boolean>
}

const respond = (...scores: Record<string, number>[]) =>
  createMock.mockResolvedValueOnce({
    results: scores.map((categoryScores) => ({
      category_scores: categoryScores,
      flagged: true, // ignored in favor of the scores
    })),
  })

describe('isModerationFlagged', () => {
  test('passes scores below the threshold despite the flagged verdict', async () => {
    respond({ harassment: 0.1, violence: 0.49 })

    expect(await isModerationFlagged(['Murder mystery dinner'])).toBe(false)
  })

  test('flags a score at the threshold in any input', async () => {
    respond({ violence: 0.1 }, { hate: 0.5 })

    expect(await isModerationFlagged(['a', 'b'])).toBe(true)
  })

  test('fails closed when OpenAI is unavailable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    createMock.mockRejectedValueOnce(new Error('timeout'))

    await expect(isModerationFlagged(['a'])).rejects.toMatchObject({
      status: 503,
    })
  })
})
