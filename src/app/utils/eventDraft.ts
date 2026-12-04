import { z } from 'zod'

import { SITE_NAME } from '~~/node/static'
import type { EventImported } from '~/utils/eventImport'

export const EVENT_DRAFT_STORAGE_KEY = `${SITE_NAME}-event-draft`

export const EVENT_DRAFT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000

const addressNullable = z.string().nullish()

// every field is optional so that a draft written by an older version still restores what it has
const eventDraftValuesSchema = z.object({
  address: z
    .object({
      city: addressNullable,
      country: addressNullable,
      line1: addressNullable,
      line2: addressNullable,
      postalCode: addressNullable,
      region: addressNullable,
    })
    .optional(),
  categoryIds: z.array(z.string()).optional(),
  description: z.string().optional(),
  end: z.string().optional(),
  feedbackDeadline: z.string().optional(),
  formatIds: z.array(z.string()).optional(),
  guestCountMaximum: z.string().optional(),
  invitationText: z.string().optional(),
  isInPerson: z.boolean().optional(),
  isRemote: z.boolean().optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }).nullish(),
  locationName: z.string().optional(),
  name: z.string().optional(),
  publication: z.enum(['draft', 'now', 'schedule']).optional(),
  publishedAt: z.string().optional(),
  slug: z.string().optional(),
  start: z.string().optional(),
  timeZone: z.string().optional(),
  url: z.string().optional(),
  visibility: z.string().optional(),
})

export type EventDraftValues = z.infer<typeof eventDraftValuesSchema>

/** Serializes the form values for storage, leaving out the header image, which belongs to an account's uploads. */
export const serializeEventDraft = (
  // `headerImage*` and `rowId` are dropped by the schema
  values: Record<string, unknown>,
  now = Date.now(),
) =>
  JSON.stringify({
    savedAt: now,
    values: eventDraftValuesSchema.parse(values),
  })

/** The values stored by `serializeEventDraft`, unless they are malformed or older than `EVENT_DRAFT_MAX_AGE_MS`. */
export const parseEventDraft = (
  raw: string | null | undefined,
  now = Date.now(),
): EventDraftValues | undefined => {
  if (!raw) return

  try {
    const { savedAt, values } = JSON.parse(raw) as {
      savedAt?: unknown
      values?: unknown
    }

    if (typeof savedAt !== 'number' || now - savedAt > EVENT_DRAFT_MAX_AGE_MS)
      return

    const result = eventDraftValuesSchema.safeParse(values)

    return result.success ? result.data : undefined
  } catch {
    return
  }
}

/** Builds the prefill the event form takes from stored draft values. */
export const getEventDraftImported = (
  values: EventDraftValues,
): NonNullable<EventImported> => ({
  addressByAddressId: {
    ...values.address,
    location: values.location,
    name: values.locationName,
  },
  description: values.description || null,
  end: values.end || null,
  eventCategoryMappingsByEventId: {
    nodes: (values.categoryIds ?? []).map((categoryId) => ({ categoryId })),
  },
  eventFormatMappingsByEventId: {
    nodes: (values.formatIds ?? []).map((formatId) => ({ formatId })),
  },
  feedbackDeadline: values.feedbackDeadline || null,
  guestCountMaximum: values.guestCountMaximum
    ? Number(values.guestCountMaximum)
    : null,
  invitationText: values.invitationText,
  isInPerson: values.isInPerson ?? false,
  isRemote: values.isRemote ?? false,
  name: values.name ?? '',
  publication: values.publication,
  publishedAt: values.publishedAt || null,
  rowId: '', // without a `rowId` the form still creates a new event
  slug: values.slug ?? '',
  start: values.start ?? '',
  timeZone: values.timeZone,
  url: values.url || null,
  visibility: (values.visibility ??
    'PUBLIC') as NonNullable<EventImported>['visibility'],
})

export const getEventDraftStored = () => {
  try {
    return parseEventDraft(localStorage.getItem(EVENT_DRAFT_STORAGE_KEY))
  } catch {
    return
  }
}

export const setEventDraftStored = (values: Record<string, unknown>) => {
  try {
    localStorage.setItem(EVENT_DRAFT_STORAGE_KEY, serializeEventDraft(values))
  } catch {
    // without storage the draft lasts until the page closes
  }
}

export const removeEventDraftStored = () => {
  try {
    localStorage.removeItem(EVENT_DRAFT_STORAGE_KEY)
  } catch {
    // nothing stored then
  }
}
