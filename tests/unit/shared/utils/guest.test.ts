import { describe, expect, test } from 'vitest'

import { getGuestCompanionPatch } from '#src/shared/utils/guest'

describe('getGuestCompanionPatch', () => {
  test('requests a total above the approval', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 3 })).toEqual({
      companionCountRequested: 3,
    })
  })

  test('withdraws the request at the approval', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 2 })).toEqual({
      companionCount: 2,
      companionCountRequested: null,
    })
  })

  test('lowers the approval below it', () => {
    expect(getGuestCompanionPatch({ companionCount: 2, total: 0 })).toEqual({
      companionCount: 0,
      companionCountRequested: null,
    })
  })
})
