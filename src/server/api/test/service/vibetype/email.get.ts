import { defineEventHandler } from 'nuxt/server'
import { z } from 'zod'

const emailGetQuerySchema = z.object({
  locale: z.enum(AppLocale).default(AppLocale.EN),
  name: EMAIL_NAMES.optional(),
})

const getDemoEmailProps = (locale: AppLocale) =>
  ({
    [EMAIL_NAMES.enum.account_password_reset_request]: {
      emailAddress: 'user@example.com',
      locale,
      passwordResetVerificationLink:
        'https://example.com/reset-password?token=abcd1234',
      stackDomain: 'example.com',
      timeZone: 'Europe/Berlin',
      username: 'john_doe',
      validUntil: '2024-12-31T23:59:59Z',
    },
    [EMAIL_NAMES.enum.account_registration]: {
      emailAddress: 'newuser@example.com',
      emailAddressVerificationLink:
        'https://example.com/verify-email?token=verify5678',
      locale,
      stackDomain: 'example.com',
      timeZone: 'Europe/Berlin',
      username: 'john_doe',
      validUntil: '2024-12-31T23:59:59Z',
    },
    [EMAIL_NAMES.enum.event_invitation]: {
      emailAddress: 'invitee@example.com',
      eventAttendanceType: 'in-person',
      eventAuthorProfileHref: 'https://example.com/profiles/author123',
      eventAuthorProfilePictureSrc: new URL(
        EMAIL_IMAGE_PATH_PROFILE_PICTURE_JONAS,
        useSiteUrl().siteUrl,
      ).href,
      eventAuthorUsername: 'john_doe',
      eventDescription:
        'Join us for an exciting event on the future of technology and innovation.',
      eventEnd: '2024-10-15T16:00:00Z',
      eventLink: 'https://example.com/events/tech-event',
      eventName: 'Future of Tech 2024',
      eventStart: '2024-10-15T14:00:00Z',
      eventTimeZone: 'Europe/Berlin',
      eventVisibility: 'public',
      locale,
      stackDomain: 'example.com',
      timeZone: 'America/New_York',
    },
    [EMAIL_NAMES.enum.friendship_accepted]: {
      emailAddress: 'user@example.com',
      friendshipLink: 'https://example.com/account/view/jane_doe',
      locale,
      senderUsername: 'jane_doe',
    },
    [EMAIL_NAMES.enum.friendship_requested]: {
      emailAddress: 'user@example.com',
      friendshipLink: 'https://example.com/account/view/john_doe/friend',
      locale,
      senderUsername: 'jane_doe',
    },
  }) as const

const generateEmailContent = async (
  emailNames: EmailName[],
  locale: AppLocale,
): Promise<string> => {
  const demoEmailProps = getDemoEmailProps(locale)
  const allEmails = await Promise.all(
    emailNames.map(async (name) => {
      const demoProps = demoEmailProps[name]
      const { html, text } = await getEmail({ name, props: demoProps })
      return `<h2>${name}</h2>${html}<hr/><span style="white-space: pre;">${text}</span><hr/>`
    }),
  )
  return `<h1>Email preview</h1>${allEmails.join()}`
}

export default defineEventHandler(async (event) => {
  const query = await getQuerySafe({ event, schema: emailGetQuerySchema })
  const emailName = query.name
  const locale = query.locale
  const emailContent = emailName
    ? await generateEmailContent([emailName], locale)
    : await generateEmailContent(EMAIL_NAMES.options, locale)

  // h3 v2 sends a string as plain text
  event.res.headers.set('content-type', 'text/html; charset=utf-8')
  return emailContent
})
