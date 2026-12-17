import { beforeEach, describe, expect, test, vi } from 'vitest'

const CLIENT_ID = '4b6c1b3e-6f6a-4b64-8f4d-0c4e0f5f3c11'
const CLIENT_SECRET = 'secret'

const mutationMock = vi.fn()

vi.mock('~~/gql/generated', () => ({ graphql: () => ({}) }))
vi.stubGlobal(
  'getGraphQLErrorCode',
  (graphqlError: { extensions?: { errcode?: string } }) =>
    graphqlError.extensions?.errcode,
)

// the handler relies on Nuxt auto-imports, stubbed above, that the type checker can't resolve outside of Nuxt either, so the import path is kept opaque to it
const TOKEN_POST_MODULE_PATH = '#src/server/api/oauth/token.post'
const { default: handler } = (await import(TOKEN_POST_MODULE_PATH)) as {
  default: (event: unknown) => Promise<Record<string, unknown>>
}

const createAccessToken = (exp: number) =>
  `header.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.signature`

const createEvent = ({
  body,
  headers = {},
}: {
  body?: Record<string, string> | string
  headers?: Record<string, string>
}) => {
  const isJson = typeof body === 'object' && !headers['content-type']

  return {
    context: { $urql: { value: { mutation: mutationMock } } },
    req: new Request('https://app.example.com/api/oauth/token', {
      body:
        typeof body === 'string'
          ? body
          : body
            ? isJson
              ? JSON.stringify(body)
              : new URLSearchParams(body).toString()
            : undefined,
      headers: {
        ...(isJson ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      method: 'POST',
    }),
    res: { headers: new Headers(), status: 200 },
  }
}

const basic = (clientId: string, clientSecret: string) => ({
  authorization: `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`).toString('base64')}`,
})

const FORM = { 'content-type': 'application/x-www-form-urlencoded' }

describe('oauth token.post', () => {
  beforeEach(() => {
    mutationMock.mockReset()
    mutationMock.mockReturnValue({
      toPromise: () =>
        Promise.resolve({
          data: {
            jwtCreateApp: {
              result: createAccessToken(Math.floor(Date.now() / 1000) + 3600),
            },
          },
        }),
    })
  })

  test('answers a JSON body with client credentials', async () => {
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials',
      },
    })

    const response = await handler(event)

    expect(response).toMatchObject({ token_type: 'Bearer' })
    expect(response['access_token']).toEqual(expect.any(String))
    expect(response['expires_in']).toBeGreaterThan(3590)
    expect(response['expires_in']).toBeLessThanOrEqual(3600)
    expect(event.res.status).toBe(200)
    expect(event.res.headers.get('cache-control')).toBe('no-store')
    expect(event.res.headers.get('pragma')).toBe('no-cache')
    expect(mutationMock).toHaveBeenCalledWith(expect.anything(), {
      input: { clientId: CLIENT_ID, clientSecret: CLIENT_SECRET },
    })
  })

  test('answers a form body with client credentials', async () => {
    const response = await handler(
      createEvent({
        body: {
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          grant_type: 'client_credentials',
        },
        headers: FORM,
      }),
    )

    expect(response).toMatchObject({ token_type: 'Bearer' })
  })

  test('accepts client_secret_basic with form-encoded parts', async () => {
    const response = await handler(
      createEvent({
        body: { grant_type: 'client_credentials' },
        headers: { ...FORM, ...basic(CLIENT_ID, 'se:cret/+ü') },
      }),
    )

    expect(response).toMatchObject({ token_type: 'Bearer' })
    expect(mutationMock).toHaveBeenCalledWith(expect.anything(), {
      input: { clientId: CLIENT_ID, clientSecret: 'se:cret/+ü' },
    })
  })

  test('answers 400 unsupported_grant_type for other grants', async () => {
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'password',
      },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'unsupported_grant_type',
    })
    expect(event.res.status).toBe(400)
    expect(mutationMock).not.toHaveBeenCalled()
  })

  test('answers 400 invalid_request without a grant type', async () => {
    const event = createEvent({
      body: { client_id: CLIENT_ID, client_secret: CLIENT_SECRET },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_request',
    })
    expect(event.res.status).toBe(400)
  })

  test('answers 400 invalid_request for a body that is no JSON', async () => {
    const event = createEvent({
      body: '{',
      headers: { 'content-type': 'application/json' },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_request',
    })
    expect(event.res.status).toBe(400)
  })

  test('answers 400 invalid_request for repeated parameters', async () => {
    const event = createEvent({
      body: 'grant_type=client_credentials&grant_type=client_credentials',
      headers: FORM,
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_request',
    })
  })

  test('answers 400 invalid_request for two authentication methods', async () => {
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials',
      },
      headers: { ...FORM, ...basic(CLIENT_ID, CLIENT_SECRET) },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_request',
    })
    expect(mutationMock).not.toHaveBeenCalled()
  })

  test('answers 400 invalid_scope for a scope', async () => {
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials',
        scope: 'read',
      },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_scope',
    })
    expect(event.res.status).toBe(400)
  })

  test.each<Record<string, string>>([
    { client_secret: CLIENT_SECRET },
    { client_id: CLIENT_ID },
    { client_id: 'not-a-uuid', client_secret: CLIENT_SECRET },
  ])(
    'answers 401 invalid_client for incomplete credentials %j',
    async (credentials) => {
      const event = createEvent({
        body: { grant_type: 'client_credentials', ...credentials },
      })

      await expect(handler(event)).resolves.toMatchObject({
        error: 'invalid_client',
      })
      expect(event.res.status).toBe(401)
      expect(event.res.headers.get('www-authenticate')).toBeNull()
      expect(mutationMock).not.toHaveBeenCalled()
    },
  )

  test('answers 401 invalid_client with the scheme when the credentials are wrong', async () => {
    mutationMock.mockReturnValue({
      toPromise: () =>
        Promise.resolve({ data: { jwtCreateApp: { result: null } } }),
    })
    const event = createEvent({
      body: { grant_type: 'client_credentials' },
      headers: { ...FORM, ...basic(CLIENT_ID, 'wrong') },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'invalid_client',
    })
    expect(event.res.status).toBe(401)
    expect(event.res.headers.get('www-authenticate')).toMatch(/^Basic/)
  })

  test('answers 429 when attempts are rate limited', async () => {
    mutationMock.mockReturnValue({
      toPromise: () =>
        Promise.resolve({
          error: { graphQLErrors: [{ extensions: { errcode: 'VTRLE' } }] },
        }),
    })
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials',
      },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'temporarily_unavailable',
    })
    expect(event.res.status).toBe(429)
  })

  test('answers 503 when the exchange fails otherwise', async () => {
    mutationMock.mockReturnValue({
      toPromise: () =>
        Promise.resolve({
          error: { graphQLErrors: [{ extensions: { errcode: 'XXXXX' } }] },
        }),
    })
    const event = createEvent({
      body: {
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        grant_type: 'client_credentials',
      },
    })

    await expect(handler(event)).resolves.toMatchObject({
      error: 'server_error',
    })
    expect(event.res.status).toBe(503)
  })
})
