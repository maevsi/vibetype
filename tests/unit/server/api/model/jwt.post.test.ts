import { beforeEach, describe, expect, test, vi } from 'vitest'

const urqlMutateMock = vi.fn()

vi.mock('~~/gql/generated', () => ({ graphql: () => ({}) }))
vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
vi.stubGlobal('getBodySafe', () => ({ password: 'a', username: 'b' }))
vi.stubGlobal('urqlMutate', urqlMutateMock)
vi.stubGlobal(
  'getGraphQLErrorCode',
  (graphqlError: { extensions?: { errcode?: string } }) =>
    graphqlError.extensions?.errcode,
)
vi.stubGlobal('getJwtFromResult', () => 'jwt')
vi.stubGlobal(
  'createAppError',
  ({ data, status }: { data?: unknown; status: number }) =>
    Object.assign(new Error(), { data, status }),
)
vi.stubGlobal('useJsonWebToken', () => ({
  setJwtCookie: vi.fn(),
  verifyJwt: () => ({ exp: 1 }),
}))

// the handler relies on Nuxt auto-imports, stubbed above, that the type checker can't resolve outside of Nuxt either, so the import path is kept opaque to it
const JWT_POST_MODULE_PATH = '#src/server/api/model/jwt.post'
const { default: handler } = (await import(JWT_POST_MODULE_PATH)) as {
  default: (event: unknown) => Promise<unknown>
}

describe('jwt.post', () => {
  beforeEach(() => {
    urqlMutateMock.mockReset()
  })

  test('answers 401 when the credentials yield no token', async () => {
    urqlMutateMock.mockResolvedValue({ data: { jwtCreate: { result: null } } })

    await expect(handler({})).rejects.toMatchObject({ status: 401 })
  })

  test('answers 403 with the code when the email address is unverified', async () => {
    urqlMutateMock.mockResolvedValue({
      error: { graphQLErrors: [{ extensions: { errcode: 'VTAEV' } }] },
    })

    await expect(handler({})).rejects.toMatchObject({
      data: { errcode: 'VTAEV' },
      status: 403,
    })
  })

  test('answers 429 with the code when sign-ins are rate limited', async () => {
    urqlMutateMock.mockResolvedValue({
      error: { graphQLErrors: [{ extensions: { errcode: 'VTRLE' } }] },
    })

    await expect(handler({})).rejects.toMatchObject({
      data: { errcode: 'VTRLE' },
      status: 429,
    })
  })

  test.each([401, 422])(
    'answers 422 when the captcha check fails with %i',
    async (status) => {
      urqlMutateMock.mockResolvedValue({
        error: { graphQLErrors: [], response: { status } },
      })

      await expect(handler({})).rejects.toMatchObject({
        data: { errcode: 'captcha' },
        status: 422,
      })
    },
  )

  test('leaves other errors to the shared handling', async () => {
    urqlMutateMock.mockResolvedValue({
      error: { graphQLErrors: [{ extensions: { errcode: 'XXXXX' } }] },
    })

    await expect(handler({})).resolves.toEqual({ jwtPayload: { exp: 1 } })
  })
})
