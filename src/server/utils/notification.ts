import type { useRuntimeConfig } from 'nuxt/server'
import type Redis from 'ioredis'
import camelcaseKeys from 'camelcase-keys'

import { EventVisibility } from '~~/gql/generated/graphcache'

const EVENT_DESCRIPTION_TRIM_LENGTH = 250

export const CHANNEL_NAME_ACCOUNT_PASSWORD_RESET =
  'account_password_reset_request'
export const CHANNEL_NAME_ACCOUNT_REGISTRATION = 'account_registration'
export const CHANNEL_NAME_EVENT_INVITATION = 'event_invitation'
export const CHANNEL_NAME_FRIENDSHIP_ACCEPTED = 'friendship_accepted'
export const CHANNEL_NAME_FRIENDSHIP_REQUESTED = 'friendship_requested'

export type Account = {
  email_address: string
  email_address_verification: string
  email_address_verification_valid_until: string
  password_reset_verification: string
  password_reset_verification_valid_until: string
  username: string
}

type Template = {
  language: AppLocale
  namespace: string
  time_zone?: string | null
  variables: Record<string, unknown>
}

type Event = {
  id: string
  createdBy: string
  description: string | null
  end: string | null // Date
  guestCountMaximum: number | null
  isArchived: boolean
  isInPerson: boolean
  isRemote: boolean
  name: string
  slug: string
  start: string // Date
  timeZone: string
  visibility: EventVisibility
}

type AccountPasswordResetRequestEvent = {
  channel: 'account_password_reset_request'
  payload: {
    account: Account
    template: Template
  }
}

type AccountRegistrationEvent = {
  channel: 'account_registration'
  payload: {
    account: Account
    template: Template
  }
}

type EventInvitationEvent = {
  channel: 'event_invitation'
  payload: {
    data: {
      contact: {
        emailAddress: string
        timeZone: string | null
      }
      event: Event
      eventCreatorDisplayName?: string | null
      eventCreatorProfilePictureUploadStorageKey: string
      eventCreatorUsername: string
      guest: {
        id: string
      }
    }
    template: Template
  }
}

type FriendshipPayload = {
  data: {
    friendship_id: string
    recipient: {
      account_id: string
      email_address: string
      username: string
    }
    sender: {
      account_id: string
      username: string
    }
  }
  template: {
    language: AppLocale
  }
}

type FriendshipAcceptedEvent = {
  channel: 'friendship_accepted'
  payload: FriendshipPayload
}

type FriendshipRequestedEvent = {
  channel: 'friendship_requested'
  payload: FriendshipPayload
}

type ChannelEvent =
  | AccountPasswordResetRequestEvent
  | AccountRegistrationEvent
  | EventInvitationEvent
  | FriendshipAcceptedEvent
  | FriendshipRequestedEvent

const locales = {
  [CHANNEL_NAME_ACCOUNT_PASSWORD_RESET]: {
    de: {
      subject: 'Passwort zurücksetzen',
    },
    en: {
      subject: 'Reset password',
    },
  },
  [CHANNEL_NAME_ACCOUNT_REGISTRATION]: {
    de: {
      subject: 'E-Mail-Adresse bestätigen',
    },
    en: {
      subject: 'Confirm your email',
    },
  },
  [CHANNEL_NAME_EVENT_INVITATION]: {
    de: {
      eventAttendanceTypeInPerson: 'vor Ort',
      eventAttendanceTypeRemote: 'digital',
      eventIsArchived: 'archiviert',
      eventVisibilityIsPrivate: 'private',
      eventVisibilityIsPublic: 'öffentliche',
      subject: (eventName: string) => `Einladung: ${eventName}`,
    },
    en: {
      eventAttendanceTypeInPerson: 'in person',
      eventAttendanceTypeRemote: 'remote',
      eventIsArchived: 'archived',
      eventVisibilityIsPrivate: 'a private',
      eventVisibilityIsPublic: 'a public',
      subject: (eventName: string) => `Invitation: ${eventName}`,
    },
  },
  [CHANNEL_NAME_FRIENDSHIP_ACCEPTED]: {
    de: {
      pushBody: (username: string) =>
        `${username} hat deine Freundschaftsanfrage angenommen.`,
      subject: 'Freundschaftsanfrage angenommen',
    },
    en: {
      pushBody: (username: string) =>
        `${username} accepted your friend request.`,
      subject: 'Friend request accepted',
    },
  },
  [CHANNEL_NAME_FRIENDSHIP_REQUESTED]: {
    de: {
      pushBody: (username: string) =>
        `${username} möchte mit dir befreundet sein.`,
      subject: 'Neue Freundschaftsanfrage',
    },
    en: {
      pushBody: (username: string) =>
        `${username} wants to be friends with you.`,
      subject: 'New friend request',
    },
  },
} as const

export const processNotification = async ({
  channelEvent,
  id,
  isAcknowledged,
  redis,
  runtimeConfig,
  siteUrl,
  tusdFilesUrl,
}: {
  channelEvent: ChannelEvent
  id: string
  isAcknowledged?: boolean
  redis: Redis
  runtimeConfig: ReturnType<typeof useRuntimeConfig>
  siteUrl: string
  tusdFilesUrl: string
}) => {
  if (isAcknowledged) return

  // TODO(major): remove `limit24h` fallback in the next major version
  const limit24hLegacy =
    runtimeConfig.public[SITE_NAME].email.limit24h !== ''
      ? +runtimeConfig.public[SITE_NAME].email.limit24h
      : undefined

  const rateLimitPerDayConfigured =
    runtimeConfig.public[SITE_NAME].email.rateLimit.perDay !== ''
      ? +runtimeConfig.public[SITE_NAME].email.rateLimit.perDay
      : undefined

  const rateLimitPerDayParsed =
    rateLimitPerDayConfigured !== undefined && !isNaN(rateLimitPerDayConfigured)
      ? rateLimitPerDayConfigured
      : limit24hLegacy

  const rateLimitPerDay =
    rateLimitPerDayParsed !== undefined && !isNaN(rateLimitPerDayParsed)
      ? rateLimitPerDayParsed
      : MAEVSI_EMAIL_RATE_LIMIT_PER_DAY

  const rateLimitPerSecondParsed =
    +runtimeConfig.public[SITE_NAME].email.rateLimit.perSecond
  const rateLimitPerSecond =
    !isNaN(rateLimitPerSecondParsed) && rateLimitPerSecondParsed > 0
      ? rateLimitPerSecondParsed
      : MAEVSI_EMAIL_RATE_LIMIT_PER_SECOND

  if (rateLimitPerDayParsed === undefined || isNaN(rateLimitPerDayParsed)) {
    console.warn(
      `daily email limit is not a number, using default: ${MAEVSI_EMAIL_RATE_LIMIT_PER_DAY}`,
    )
  }

  const { channel, payload } = channelEvent
  const locale = payload.template.language

  switch (channel) {
    case CHANNEL_NAME_ACCOUNT_PASSWORD_RESET:
      await sendEmail({
        mailOptions: {
          subject: locales[channel][locale].subject,
          to: payload.account.email_address,
        },
        name: channel,
        props: {
          emailAddress: payload.account.email_address,
          locale,
          passwordResetVerificationLink: `${siteUrl}${getLocalePrefix(
            payload.template.language,
          )}/account/password/reset?code=${
            payload.account.password_reset_verification
          }`,
          timeZone: payload.template.time_zone ?? undefined,
          username: payload.account.username,
          validUntil: payload.account.password_reset_verification_valid_until,
        },
        rateLimitPerDay,
        rateLimitPerSecond,
        redis,
      })
      break
    case CHANNEL_NAME_ACCOUNT_REGISTRATION:
      await sendEmail({
        mailOptions: {
          subject: locales[channel][locale].subject,
          to: payload.account.email_address,
        },
        name: channel,
        props: {
          emailAddress: payload.account.email_address,
          emailAddressVerificationLink: `${siteUrl}${getLocalePrefix(
            payload.template.language,
          )}/account/verify?code=${payload.account.email_address_verification}`,
          locale,
          timeZone: payload.template.time_zone ?? undefined,
          username: payload.account.username,
          validUntil: payload.account.email_address_verification_valid_until,
        },
        rateLimitPerDay,
        rateLimitPerSecond,
        redis,
      })
      break
    case CHANNEL_NAME_EVENT_INVITATION:
      await sendEventInvitationMail({
        channelEvent,
        rateLimitPerDay,
        rateLimitPerSecond,
        redis,
        siteUrl,
        tusdFilesUrl,
      })
      break
    case CHANNEL_NAME_FRIENDSHIP_ACCEPTED:
    case CHANNEL_NAME_FRIENDSHIP_REQUESTED: {
      const { recipient, sender } = payload.data
      const { pushBody, subject } = locales[channel][locale]

      await sendEmail({
        mailOptions: {
          subject,
          to: recipient.email_address,
        },
        name: channel,
        props: {
          emailAddress: recipient.email_address,
          friendshipLink: `${siteUrl}${getLocalePrefix(locale)}/account/view/${
            channel === CHANNEL_NAME_FRIENDSHIP_REQUESTED
              ? `${recipient.username}/friend`
              : sender.username
          }`,
          locale,
          senderUsername: sender.username,
        },
        rateLimitPerDay,
        rateLimitPerSecond,
        redis,
      })
      await sendPushNotification({
        accountId: recipient.account_id,
        notification: { body: pushBody(sender.username), title: subject },
      })
      break
    }
    default:
      throw new Error(`Unexpected channel: ${channel}`)
  }

  await ack({
    id,
  })
}

const ack = async ({ id }: { id: string }) => {
  // best-effort: the email was already sent above, so a failed ack must not
  // throw here, that would trigger a retry and resend it. The Redis dedupe
  // key is the actual guard against reprocessing; a lost ack only matters if
  // that key expires (24h) before the notification row is touched again.
  try {
    await sql`SELECT vibetype.notification_acknowledge(${id}::uuid, true)`
  } catch (error) {
    console.error(`Could not ack due to error: "${error}"`)
  }
}

export type NotificationMessageKey = { payload: { id: string } }
export type NotificationMessageValue = {
  payload: {
    after: {
      channel:
        | typeof CHANNEL_NAME_ACCOUNT_PASSWORD_RESET
        | typeof CHANNEL_NAME_ACCOUNT_REGISTRATION
        | typeof CHANNEL_NAME_EVENT_INVITATION
        | typeof CHANNEL_NAME_FRIENDSHIP_ACCEPTED
        | typeof CHANNEL_NAME_FRIENDSHIP_REQUESTED
      is_acknowledged: boolean | null
      payload: string
    }
  }
} | null

export const processRawNotification = async ({
  key,
  redis,
  runtimeConfig,
  siteUrl,
  tusdFilesUrl,
  value,
}: {
  key: NotificationMessageKey | null
  redis: Redis
  runtimeConfig: ReturnType<typeof useRuntimeConfig>
  siteUrl: string
  tusdFilesUrl: string
  value: NotificationMessageValue
}) => {
  if (!key) {
    throw new PermanentProcessingError('Notification message missing key')
  }

  // a null value is a Debezium delete tombstone, nothing to process
  if (!value) return

  if (value.payload.after.payload === '__debezium_unavailable_value') {
    return
  }

  const dedupeKey = `dedupe:notification:${key.payload.id}`
  if (await hasBeenProcessed(redis, dedupeKey)) {
    console.info(
      `Notification ${key.payload.id} already processed, skipping duplicate delivery`,
    )
    return
  }

  await processNotification({
    channelEvent: {
      channel: value.payload.after.channel,
      payload: JSON.parse(value.payload.after.payload),
    },
    id: key.payload.id,
    isAcknowledged: !!value.payload.after.is_acknowledged,
    redis,
    runtimeConfig,
    siteUrl,
    tusdFilesUrl,
  })

  // best-effort: the notification was already fully processed above, so a
  // failure to record that shouldn't cause a (duplicate-sending) retry
  try {
    await markProcessed(redis, dedupeKey, EVENT_STREAM_DEDUPE_TTL_SECONDS)
  } catch (error) {
    console.warn(
      `Failed to record notification ${key.payload.id} as processed: ${error}`,
    )
  }
}

export const sendEventInvitationMail = async ({
  channelEvent,
  rateLimitPerDay,
  rateLimitPerSecond,
  redis,
  siteUrl,
  tusdFilesUrl,
}: {
  channelEvent: EventInvitationEvent
  rateLimitPerDay: number
  rateLimitPerSecond: number
  redis: Redis
  siteUrl: string
  tusdFilesUrl: string
}) => {
  const { channel, payload } = channelEvent
  const payloadCamelCased = camelcaseKeys(payload, { deep: true })

  const {
    contact,
    event,
    guest,
    eventCreatorDisplayName,
    eventCreatorProfilePictureUploadStorageKey,
    eventCreatorUsername,
  } = payloadCamelCased.data
  const { emailAddress, timeZone } = contact
  const guestId = guest.id
  const language = payloadCamelCased.template.language

  const icalFetch = await fetch(
    `http://${SITE_NAME}:3000/api/model/event/ical`,
    {
      body: JSON.stringify({
        event: {
          ...event,
          accountByCreatedBy: {
            username: eventCreatorUsername,
          },
          rowId: event.id,
          visibility: event.visibility,
        },
        guest: {
          rowId: guestId,
        },
        language,
      }),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    },
  )

  if (!icalFetch.ok) {
    console.error(`Could not get ical data!`, event)
  }

  const icalText = icalFetch.ok ? await icalFetch.text() : undefined

  if (!guestId) {
    console.error(`Could not get guest id ${guestId}!`)
    return
  }

  if (!emailAddress) {
    console.error(`Could not get email address ${emailAddress}!`)
    return
  }

  if (!event) {
    console.error(`Could not get contact ${event}!`)
    return
  }

  const t = locales[CHANNEL_NAME_EVENT_INVITATION][language]

  const eventAttendanceType = [
    ...(event.isInPerson ? [t.eventAttendanceTypeInPerson] : []),
    ...(event.isRemote ? [t.eventAttendanceTypeRemote] : []),
  ].join(', ')

  let eventDescription

  if (event.description !== null) {
    eventDescription = HTML_TO_TEXT(event.description)

    if (event.description.length > EVENT_DESCRIPTION_TRIM_LENGTH) {
      eventDescription =
        eventDescription.substring(0, EVENT_DESCRIPTION_TRIM_LENGTH) + '…'
    }
  }

  let eventVisibility

  if (event.isArchived) {
    eventVisibility = t.eventIsArchived
  } else if (event.visibility === EventVisibility.Public) {
    eventVisibility = t.eventVisibilityIsPublic
  } else if (event.visibility === EventVisibility.Private) {
    eventVisibility = t.eventVisibilityIsPrivate
  } else {
    throw new Error(
      `Event is neither archived nor has it a visibility of public or private: ${event}`,
    )
  }

  await sendEmail({
    rateLimitPerDay,
    mailOptions: {
      fromName: eventCreatorDisplayName || eventCreatorUsername,
      ...(icalText
        ? {
            icalEvent: {
              content: icalText,
              filename: eventCreatorUsername + '_' + event.slug + '.ics',
              method: 'publish',
            },
          }
        : {}),
      subject: t.subject(event.name),
      to: emailAddress,
    },
    name: channel,
    props: {
      emailAddress,
      eventAttendanceType,
      eventAuthorDisplayName: eventCreatorDisplayName ?? undefined,
      eventAuthorProfileHref: `${siteUrl}${getLocalePrefix(language)}/account/view/${eventCreatorUsername}`,
      eventAuthorProfilePictureSrc: eventCreatorProfilePictureUploadStorageKey
        ? tusdFilesUrl + eventCreatorProfilePictureUploadStorageKey
        : 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4KPCFET0NUWVBFIHN2ZyAgUFVCTElDICctLy9XM0MvL0RURCBTVkcgMS4xLy9FTicgICdodHRwOi8vd3d3LnczLm9yZy9HcmFwaGljcy9TVkcvMS4xL0RURC9zdmcxMS5kdGQnPgo8c3ZnIHdpZHRoPSI0MDFweCIgaGVpZ2h0PSI0MDFweCIgZW5hYmxlLWJhY2tncm91bmQ9Im5ldyAzMTIuODA5IDAgNDAxIDQwMSIgdmVyc2lvbj0iMS4xIiB2aWV3Qm94PSIzMTIuODA5IDAgNDAxIDQwMSIgeG1sOnNwYWNlPSJwcmVzZXJ2ZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgdHJhbnNmb3JtPSJtYXRyaXgoMS4yMjMgMCAwIDEuMjIzIC00NjcuNSAtODQzLjQ0KSI+Cgk8cmVjdCB4PSI2MDEuNDUiIHk9IjY1My4wNyIgd2lkdGg9IjQwMSIgaGVpZ2h0PSI0MDEiIGZpbGw9IiNFNEU2RTciLz4KCTxwYXRoIGQ9Im04MDIuMzggOTA4LjA4Yy04NC41MTUgMC0xNTMuNTIgNDguMTg1LTE1Ny4zOCAxMDguNjJoMzE0Ljc5Yy0zLjg3LTYwLjQ0LTcyLjktMTA4LjYyLTE1Ny40MS0xMDguNjJ6IiBmaWxsPSIjQUVCNEI3Ii8+Cgk8cGF0aCBkPSJtODgxLjM3IDgxOC44NmMwIDQ2Ljc0Ni0zNS4xMDYgODQuNjQxLTc4LjQxIDg0LjY0MXMtNzguNDEtMzcuODk1LTc4LjQxLTg0LjY0MSAzNS4xMDYtODQuNjQxIDc4LjQxLTg0LjY0MWM0My4zMSAwIDc4LjQxIDM3LjkgNzguNDEgODQuNjR6IiBmaWxsPSIjQUVCNEI3Ii8+CjwvZz4KPC9zdmc+Cg==',
      eventAuthorUsername: eventCreatorUsername,
      eventDescription,
      eventEnd: event.end || undefined,
      // TODO: add event group (https://github.com/maevsi/vibetype/issues/92)
      eventLink: `${siteUrl}${getLocalePrefix(language)}/guest/view/${guestId}`,
      eventName: event.name,
      eventStart: event.start,
      eventTimeZone: event.timeZone,
      eventVisibility,
      locale: payloadCamelCased.template.language,
      timeZone: timeZone ?? undefined,
    },
    rateLimitPerSecond,
    redis,
  })
}
