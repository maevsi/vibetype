import { beforeEach, describe, expect, test, vi } from 'vitest'

class PermanentProcessingError extends Error {}

const sendMock = vi.fn()

vi.mock('@sentry/nuxt', () => ({ captureException: vi.fn() }))
vi.mock('#server/utils/notification', () => ({
  CHANNEL_NAME_ACCOUNT_PASSWORD_RESET: 'account_password_reset_request',
  CHANNEL_NAME_ACCOUNT_REGISTRATION: 'account_registration',
  CHANNEL_NAME_EVENT_INVITATION: 'event_invitation',
  CHANNEL_NAME_FRIENDSHIP_ACCEPTED: 'friendship_accepted',
  CHANNEL_NAME_FRIENDSHIP_REQUESTED: 'friendship_requested',
}))
vi.stubGlobal('PermanentProcessingError', PermanentProcessingError)
vi.stubGlobal('SITE_NAME', 'vibetype')
vi.stubGlobal('acquireRateLimitSlot', vi.fn())
vi.stubGlobal('getMailsSentLast24Hours', vi.fn())
vi.stubGlobal(
  'renderEmailComponent',
  vi.fn(async () => ({ html: '<p>Hi</p>', text: 'Hi' })),
)
vi.stubGlobal('sesClient', {
  config: { region: async () => 'eu-central-1' },
  send: sendMock,
})

// both modules rely on Nuxt auto-imports, stubbed above, that the type checker can't resolve outside of Nuxt either, so the import paths are kept opaque to it
const TRANSPORTER_MODULE_PATH = '#src/server/utils/dependencies/nodemailer'
const EMAIL_MODULE_PATH = '#src/server/utils/email'
vi.stubGlobal(
  'transporter',
  ((await import(TRANSPORTER_MODULE_PATH)) as { transporter: unknown })
    .transporter,
)
const { sendEmail } = (await import(EMAIL_MODULE_PATH)) as {
  sendEmail: (options: Record<string, unknown>) => Promise<void>
}

const send = (to: string) =>
  sendEmail({
    mailOptions: { fromName: 'Jane "J" <Doe>, Inc.', subject: 'Hi', to },
    name: 'account_registration',
    props: {},
    rateLimitPerDay: 1,
    rateLimitPerSecond: 1,
    redis: {},
  })

describe('sendEmail', () => {
  beforeEach(() => {
    sendMock.mockReset()
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  test('sends to a valid address', async () => {
    sendMock.mockResolvedValueOnce({ MessageId: 'id' })

    await send('john@example.com')

    expect(sendMock).toHaveBeenCalledOnce()
  })

  test('fails permanently for an address nodemailer refuses', async () => {
    await expect(send('john@example.com John')).rejects.toBeInstanceOf(
      PermanentProcessingError,
    )
    expect(sendMock).not.toHaveBeenCalled()
  })

  test('keeps a delivery failure retryable', async () => {
    const error = new Error('throttled')
    sendMock.mockRejectedValueOnce(error)

    await expect(send('john@example.com')).rejects.toBe(error)
  })
})
