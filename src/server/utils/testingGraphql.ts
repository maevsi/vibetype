import { importPKCS8, SignJWT } from 'jose'
import { z } from 'zod'
import type { RequestEvent } from 'nuxt/server'

// mirrors postgraphile's global object identifiers
const getNodeId = (typeName: string, ...keys: string[]) =>
  btoa([typeName, ...keys].join(':'))

const ACCOUNT = {
  displayName: null,
  id: TESTING_ACCOUNT_ID,
  rowId: TESTING_ACCOUNT_ROW_ID,
  username: TESTING_ACCOUNT_USERNAME,
  __typename: 'Account',
}
const FRIENDSHIP_ACCOUNTS = Object.entries(TESTING_FRIENDSHIP_ACCOUNTS).map(
  ([friendshipState, account]) => ({
    ...account,
    friendshipState,
    id: getNodeId('Account', account.rowId),
    __typename: 'Account',
  }),
)
// the testing account requested every friendship but the one it received
const getFriendship = (account: (typeof FRIENDSHIP_ACCOUNTS)[number]) => {
  if (account.friendshipState === 'none') return null

  const isAccepted = account.friendshipState === 'accepted'
  const isReceived = account.friendshipState === 'requestReceived'
  const accountIds = getFriendshipAccountIds(ACCOUNT.rowId, account.rowId)

  return {
    ...accountIds,
    accountByAAccountId:
      accountIds.aAccountId === ACCOUNT.rowId ? ACCOUNT : account,
    accountByBAccountId:
      accountIds.bAccountId === ACCOUNT.rowId ? ACCOUNT : account,
    createdBy: isReceived ? account.rowId : ACCOUNT.rowId,
    id: getNodeId('Friendship', account.rowId),
    status: isAccepted ? 'accepted' : 'requested',
    __typename: 'Friendship',
  }
}
// every friendship is between the testing account and another account
const getFriendshipConnection = () => {
  const nodes = FRIENDSHIP_ACCOUNTS.map(getFriendship).filter(
    (friendship) => friendship !== null,
  )

  return {
    nodes,
    pageInfo: {
      endCursor: null,
      hasNextPage: false,
      __typename: 'PageInfo',
    },
    totalCount: nodes.length,
    __typename: 'FriendshipConnection',
  }
}
const EVENT_CATEGORY = {
  id: getNodeId('EventCategory', '11111111-1111-1111-1111-111111111111'),
  name: 'music-and-entertainment',
  rowId: '11111111-1111-1111-1111-111111111111',
  __typename: 'EventCategory',
}
const EVENT_FORMAT = {
  id: getNodeId('EventFormat', '33333333-3333-3333-3333-333333333333'),
  name: 'meetup',
  rowId: '33333333-3333-3333-3333-333333333333',
  __typename: 'EventFormat',
}
const EVENT_CATEGORY_MAPPING_ID = getNodeId(
  'EventCategoryMapping',
  TESTING_EVENT_ROW_ID,
  EVENT_CATEGORY.rowId,
)
const EVENT_FORMAT_MAPPING_ID = getNodeId(
  'EventFormatMapping',
  TESTING_EVENT_ROW_ID,
  EVENT_FORMAT.rowId,
)
const EVENT = {
  createdBy: TESTING_ACCOUNT_ROW_ID,
  description: '<p>Meet the community behind vibetype.</p>',
  end: '2030-06-15T21:00:00+00:00',
  guestCountMaximum: 20,
  id: getNodeId('Event', TESTING_EVENT_ROW_ID),
  isArchived: false,
  isInPerson: true,
  isRemote: false,
  name: TESTING_EVENT_NAME,
  publishedAt: '2020-01-01T00:00:00.000Z',
  rowId: TESTING_EVENT_ROW_ID,
  slug: TESTING_EVENT_SLUG,
  start: '2030-06-15T18:00:00+00:00',
  timeZone: 'Europe/Berlin',
  url: 'https://example.com/community-meetup',
  visibility: 'public',
  __typename: 'Event',
}
const EVENT_UPLOADS = {
  nodes: [],
  __typename: 'EventUploadConnection',
}
const EVENT_LIST_ITEM = {
  eventCategoryMappingsByEventId: {
    nodes: [
      {
        eventCategoryByCategoryId: {
          id: EVENT_CATEGORY.id,
          name: EVENT_CATEGORY.name,
          __typename: 'EventCategory',
        },
        id: EVENT_CATEGORY_MAPPING_ID,
        __typename: 'EventCategoryMapping',
      },
    ],
    __typename: 'EventCategoryMappingConnection',
  },
  eventFavoritesByEventId: {
    nodes: [],
    __typename: 'EventFavoriteConnection',
  },
  eventFormatMappingsByEventId: {
    nodes: [
      {
        eventFormatByFormatId: {
          id: EVENT_FORMAT.id,
          name: EVENT_FORMAT.name,
          __typename: 'EventFormat',
        },
        id: EVENT_FORMAT_MAPPING_ID,
        __typename: 'EventFormatMapping',
      },
    ],
    __typename: 'EventFormatMappingConnection',
  },
  eventUploadsByEventId: EVENT_UPLOADS,
  guestsByEventId: {
    nodes: [],
    __typename: 'GuestConnection',
  },
  id: EVENT.id,
  name: EVENT.name,
  rowId: EVENT.rowId,
  slug: EVENT.slug,
  start: EVENT.start,
  timeZone: EVENT.timeZone,
  __typename: 'Event',
}
const EVENT_RECOMMENDATIONS = [
  {
    name: 'Summer Rooftop Party',
    rowId: TESTING_EVENT_RECOMMENDATION_ROW_IDS[0],
    slug: 'summer-rooftop-party',
    start: '2030-07-20T19:00:00+00:00',
  },
  {
    name: 'Board Game Night',
    rowId: TESTING_EVENT_RECOMMENDATION_ROW_IDS[1],
    slug: 'board-game-night',
    start: '2030-08-10T17:30:00+00:00',
  },
].map((event) => ({
  ...EVENT_LIST_ITEM,
  accountByCreatedBy: ACCOUNT,
  addressByAddressId: null,
  eventCategoryMappingsByEventId: {
    ...EVENT_LIST_ITEM.eventCategoryMappingsByEventId,
    nodes: [
      {
        ...EVENT_LIST_ITEM.eventCategoryMappingsByEventId.nodes[0],
        id: getNodeId(
          'EventCategoryMapping',
          event.rowId,
          EVENT_CATEGORY.rowId,
        ),
      },
    ],
  },
  eventFormatMappingsByEventId: {
    ...EVENT_LIST_ITEM.eventFormatMappingsByEventId,
    nodes: [
      {
        ...EVENT_LIST_ITEM.eventFormatMappingsByEventId.nodes[0],
        id: getNodeId('EventFormatMapping', event.rowId, EVENT_FORMAT.rowId),
      },
    ],
  },
  id: getNodeId('Event', event.rowId),
  ...event,
}))
const EVENT_VIEW = {
  accountByCreatedBy: ACCOUNT,
  addressByAddressId: {
    city: 'Kassel',
    country: 'Germany',
    id: getNodeId('Address', '44444444-4444-4444-4444-444444444444'),
    line1: 'Virchowstraße 4',
    line2: null,
    location: {
      latitude: 51.3116497,
      longitude: 9.4767223,
      __typename: 'GeographyPoint',
    },
    name: 'Vibetype',
    postalCode: '34121',
    region: null,
    rowId: '44444444-4444-4444-4444-444444444444',
    __typename: 'Address',
  },
  createdBy: EVENT.createdBy,
  description: EVENT.description,
  end: EVENT.end,
  eventCategoryMappingsByEventId: {
    nodes: [
      {
        categoryId: EVENT_CATEGORY.rowId,
        eventCategoryByCategoryId: {
          id: EVENT_CATEGORY.id,
          name: EVENT_CATEGORY.name,
          __typename: 'EventCategory',
        },
        id: EVENT_CATEGORY_MAPPING_ID,
        __typename: 'EventCategoryMapping',
      },
    ],
    __typename: 'EventCategoryMappingConnection',
  },
  eventFavoritesByEventId: {
    nodes: [],
    __typename: 'EventFavoriteConnection',
  },
  eventFormatMappingsByEventId: {
    nodes: [
      {
        eventFormatByFormatId: {
          id: EVENT_FORMAT.id,
          name: EVENT_FORMAT.name,
          __typename: 'EventFormat',
        },
        formatId: EVENT_FORMAT.rowId,
        id: EVENT_FORMAT_MAPPING_ID,
        __typename: 'EventFormatMapping',
      },
    ],
    __typename: 'EventFormatMappingConnection',
  },
  eventUploadsByEventId: EVENT_UPLOADS,
  feedbackDeadline: null,
  guestsByEventId: {
    nodes: [],
    __typename: 'GuestConnection',
  },
  id: EVENT.id,
  isArchived: EVENT.isArchived,
  isInPerson: EVENT.isInPerson,
  isRemote: EVENT.isRemote,
  name: EVENT.name,
  publishedAt: EVENT.publishedAt,
  rowId: EVENT.rowId,
  slug: EVENT.slug,
  start: EVENT.start,
  timeZone: EVENT.timeZone,
  url: EVENT.url,
  visibility: EVENT.visibility,
  __typename: 'Event',
}
const CONTACT = {
  firstName: 'Jane',
  id: getNodeId('Contact', TESTING_CONTACT_ROW_ID),
  lastName: 'Doe',
  nickname: null,
  rowId: TESTING_CONTACT_ROW_ID,
  __typename: 'Contact',
}
const CONTACT_GROUP_COLLEAGUES = {
  id: getNodeId('ContactGroup', '44444444-4444-4444-8444-444444444444'),
  name: 'Colleagues',
  rowId: '44444444-4444-4444-8444-444444444444',
  __typename: 'ContactGroup',
}
const CONTACT_GROUP_UNIVERSITY = {
  id: getNodeId('ContactGroup', '55555555-5555-4555-8555-555555555555'),
  name: 'University',
  rowId: '55555555-5555-4555-8555-555555555555',
  __typename: 'ContactGroup',
}
const getContactWithGroups = ({
  emailAddress,
  firstName,
  groupIds,
  lastName,
  rowId,
}: {
  emailAddress: string
  firstName: string
  groupIds: string[]
  lastName: string
  rowId: string
}) => ({
  accountByAccountId: null,
  accountByCreatedBy: ACCOUNT,
  accountId: null,
  addressId: null,
  contactGroupMembersByContactId: {
    nodes: groupIds.map((contactGroupId) => ({
      contactGroupId,
      __typename: 'ContactGroupMember',
    })),
    __typename: 'ContactGroupMemberConnection',
  },
  createdBy: ACCOUNT.rowId,
  emailAddresses: [emailAddress],
  emailAddressHash: null,
  firstName,
  guestsByContactId: { totalCount: 0, __typename: 'GuestConnection' },
  id: getNodeId('Contact', rowId),
  language: null,
  lastName,
  nickname: null,
  note: null,
  phoneNumber: null,
  rowId,
  timeZone: null,
  url: null,
  __typename: 'Contact',
})
const GUEST_ID = getNodeId('Guest', TESTING_GUEST_ROW_ID)
const OWN_CONTACT_ID = getNodeId('Contact', TESTING_OWN_CONTACT_ROW_ID)

const getJwtPayloadFromCookie = async (event: RequestEvent) => {
  const { getJwtFromCookie, verifyJwt } = await useJsonWebToken(event)
  return await verifyJwt<Jwt>(getJwtFromCookie()).catch(() => undefined)
}

const getJwtCreated = async () => {
  const privateKey = await importPKCS8(TESTING_JWT_PRIVATE_KEY, JWT_ALGORITHM)

  return await new SignJWT({
    attendances: [],
    guests: [],
    role: `${SITE_NAME}_account`,
    username: TESTING_ACCOUNT_USERNAME,
  })
    .setProtectedHeader({ alg: JWT_ALGORITHM })
    .setSubject(TESTING_ACCOUNT_ROW_ID)
    .setIssuer('postgraphile')
    .setAudience('postgraphile')
    .setJti(crypto.randomUUID())
    .setExpirationTime('1h')
    .sign(privateKey)
}

// postgraphile's `jwt_update` returns the caller's claims with a renewed expiry
const getJwtUpdated = async (event: RequestEvent) => {
  const jwtPayload = await getJwtPayloadFromCookie(event)
  if (!jwtPayload) return null

  const privateKey = await importPKCS8(TESTING_JWT_PRIVATE_KEY, JWT_ALGORITHM)
  return await new SignJWT({ ...jwtPayload })
    .setProtectedHeader({ alg: JWT_ALGORITHM })
    .setExpirationTime('1h')
    .sign(privateKey)
}

const getJwtAdded = async (
  event: RequestEvent,
  claims: Partial<Pick<Jwt, 'attendances' | 'guests'>>,
) => {
  const jwtPayload = await getJwtPayloadFromCookie(event)
  const privateKey = await importPKCS8(TESTING_JWT_PRIVATE_KEY, JWT_ALGORITHM)

  if (jwtPayload) {
    return await new SignJWT({
      ...jwtPayload,
      attendances: [...jwtPayload.attendances, ...(claims.attendances ?? [])],
      guests: [...jwtPayload.guests, ...(claims.guests ?? [])],
    })
      .setProtectedHeader({ alg: JWT_ALGORITHM })
      .sign(privateKey)
  }

  return await new SignJWT({
    attendances: claims.attendances ?? [],
    guests: claims.guests ?? [],
    role: `${SITE_NAME}_anonymous`,
  })
    .setProtectedHeader({ alg: JWT_ALGORITHM })
    .setIssuer('postgraphile')
    .setAudience('postgraphile')
    .setJti(crypto.randomUUID())
    .setExpirationTime('1h')
    .sign(privateKey)
}

// fixtures for the operations that pages need to render while testing, keyed by operation name
export const getTestingGraphqlResult = async ({
  event,
  operationName,
  variables,
}: {
  event: RequestEvent
  operationName: unknown
  variables?: unknown
}) => {
  const isTesting = useIsTesting({ isCookieEnabled: false })

  if (!isTesting) {
    throw createAppError({
      status: 403,
      statusText: 'This endpoint is only available in the testing environment.',
    })
  }

  // any other account or event does not exist, so that pages can be checked for missing data
  const { aAccountId, bAccountId, slug, username } = (variables ?? {}) as {
    aAccountId?: unknown
    bAccountId?: unknown
    slug?: unknown
    username?: unknown
  }
  // the accounts with a friendship state exist for the profile and its friends only
  const account =
    (['Account', 'AccountByUsername'].includes(String(operationName)) &&
      FRIENDSHIP_ACCOUNTS.find(
        (friendshipAccount) => friendshipAccount.username === username,
      )) ||
    ACCOUNT

  if (username !== undefined && username !== account.username)
    return { data: { accountByUsername: null } }

  // only operations that look an event up below `accountByUsername` take this
  // shape, others with a slug (e.g. the slug availability check) have their own
  if (
    username !== undefined &&
    slug !== undefined &&
    slug !== TESTING_EVENT_SLUG
  )
    return {
      data: {
        accountByUsername: {
          ...ACCOUNT,
          eventsByCreatedBy: { nodes: [], __typename: 'EventConnection' },
        },
      },
    }

  switch (operationName) {
    case 'Account':
      return {
        data: {
          accountByUsername: {
            achievementsByAccountId: {
              nodes: [],
              __typename: 'AchievementConnection',
            },
            description: TESTING_ACCOUNT_DESCRIPTION,
            displayName: ACCOUNT.displayName,
            eventsByCreatedBy: {
              nodes: [EVENT_LIST_ITEM],
              totalCount: 1,
              __typename: 'EventConnection',
            },
            id: account.id,
            imprintUrl: null,
            isDiscoverable: false,
            profilePictureByAccountId: null,
            rowId: account.rowId,
            __typename: 'Account',
          },
        },
      }
    case 'AccountBlockAccounts':
      return {
        data: {
          accountBlockAccounts: {
            nodes: [
              {
                id: 'f5a6b7c8-d9e0-4f1a-8b2c-3d4e5f6a7b8c',
                storageKey: null,
                username: 'e2e-blocked-account',
                __typename: 'AccountBlockAccountsRecord',
              },
            ],
            __typename: 'AccountBlockAccountsConnection',
          },
        },
      }
    case 'AccountByRowId':
      return {
        data: {
          accountByRowId: {
            ...ACCOUNT,
            profilePictureByAccountId: null,
          },
        },
      }
    // the testing account's username is taken, any other one is available (see above)
    case 'AccountByUsername':
      return {
        data: {
          accountByUsername: {
            id: account.id,
            rowId: account.rowId,
            __typename: 'Account',
          },
        },
      }
    case 'AccountFriendships':
      return { data: { allFriendships: getFriendshipConnection() } }
    case 'AccountEdit':
      return {
        data: {
          accountByUsername: {
            ...ACCOUNT,
            description: TESTING_ACCOUNT_DESCRIPTION,
            imprintUrl: null,
            isDiscoverable: false,
            profilePictureByAccountId: null,
          },
          allContacts: {
            nodes: [],
            __typename: 'ContactConnection',
          },
        },
      }
    case 'AccountPasswordResetRequest':
      return {
        data: {
          accountPasswordResetRequest: {
            clientMutationId: null,
            __typename: 'AccountPasswordResetRequestPayload',
          },
        },
      }
    case 'AccountProfilePicture':
      return {
        data: {
          accountByUsername: {
            id: ACCOUNT.id,
            profilePictureByAccountId: null,
            rowId: ACCOUNT.rowId,
            __typename: 'Account',
          },
        },
      }
    case 'AccountRegistration':
      return {
        data: {
          accountRegistration: {
            clientMutationId: null,
            __typename: 'AccountRegistrationPayload',
          },
        },
      }
    case 'AccountUploadQuotaBytes':
      return { data: { accountUploadQuotaBytes: 10485760 } }
    case 'AccountUploadUsageBytes':
      return { data: { accountUploadUsageBytes: 0 } }
    case 'AllContactsEmailAddresses':
      return {
        data: {
          allContacts: {
            nodes: [],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            __typename: 'ContactConnection',
          },
        },
      }
    case 'AllContactGroups':
      return {
        data: {
          allContactGroups: {
            nodes: [CONTACT_GROUP_COLLEAGUES, CONTACT_GROUP_UNIVERSITY],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            __typename: 'ContactGroupConnection',
          },
        },
      }
    case 'AllContacts':
    case 'AllContactsContactList':
      return {
        data: {
          allContacts: {
            nodes: [
              getContactWithGroups({
                emailAddress: 'ada.lovelace@example.com',
                firstName: 'Ada',
                groupIds: [CONTACT_GROUP_COLLEAGUES.rowId],
                lastName: 'Lovelace',
                rowId: '66666666-6666-4666-8666-666666666666',
              }),
              getContactWithGroups({
                emailAddress: 'grace.hopper@example.com',
                firstName: 'Grace',
                groupIds: [
                  CONTACT_GROUP_COLLEAGUES.rowId,
                  CONTACT_GROUP_UNIVERSITY.rowId,
                ],
                lastName: 'Hopper',
                rowId: '77777777-7777-4777-8777-777777777777',
              }),
              getContactWithGroups({
                emailAddress: 'linus.pauling@example.com',
                firstName: 'Linus',
                groupIds: [CONTACT_GROUP_UNIVERSITY.rowId],
                lastName: 'Pauling',
                rowId: '88888888-8888-4888-8888-888888888888',
              }),
              getContactWithGroups({
                emailAddress: 'jane.doe@example.com',
                firstName: CONTACT.firstName,
                groupIds: [],
                lastName: CONTACT.lastName,
                rowId: CONTACT.rowId,
              }),
            ],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            totalCount: 4,
            __typename: 'ContactConnection',
          },
        },
      }
    case 'AllEventCategoriesFormEvent':
      return {
        data: {
          allEventCategories: {
            nodes: [
              EVENT_CATEGORY,
              {
                id: getNodeId(
                  'EventCategory',
                  '22222222-2222-2222-2222-222222222222',
                ),
                name: 'sports-and-fitness',
                rowId: '22222222-2222-2222-2222-222222222222',
                __typename: 'EventCategory',
              },
            ],
            __typename: 'EventCategoryConnection',
          },
        },
      }
    case 'AllEventFormatsFormEvent':
      return {
        data: {
          allEventFormats: {
            nodes: [
              EVENT_FORMAT,
              {
                id: getNodeId(
                  'EventFormat',
                  '44444444-4444-4444-4444-444444444444',
                ),
                name: 'workshop',
                rowId: '44444444-4444-4444-4444-444444444444',
                __typename: 'EventFormat',
              },
            ],
            __typename: 'EventFormatConnection',
          },
        },
      }
    case 'AllGuests':
      return {
        data: {
          allGuests: {
            nodes: [
              {
                contactByContactId: {
                  ...CONTACT,
                  accountByAccountId: null,
                  accountByCreatedBy: ACCOUNT,
                  accountId: null,
                  createdBy: ACCOUNT.rowId,
                  emailAddresses: ['jane.doe@example.com'],
                  emailAddressHash: null,
                  note: null,
                  phoneNumber: null,
                  url: null,
                },
                companionCount: 0,
                companionCountRequested: null,
                contactId: CONTACT.rowId,
                feedback: 'accepted',
                feedbackOverride: null,
                feedbackReason: null,
                id: GUEST_ID,
                invitedAt: null,
                rowId: TESTING_GUEST_ROW_ID,
                __typename: 'Guest',
              },
            ],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            totalCount: 1,
            __typename: 'GuestConnection',
          },
        },
      }
    case 'AllLegalTerms':
      return {
        data: {
          allLegalTerms: {
            nodes: [
              {
                id: getNodeId(
                  'LegalTerm',
                  '858ab35b-0433-4698-902f-ff42a25ec94a',
                ),
                rowId: '858ab35b-0433-4698-902f-ff42a25ec94a',
                term: '# Terms of Use',
                __typename: 'LegalTerm',
              },
            ],
            __typename: 'LegalTermConnection',
          },
        },
      }
    case 'AllPreferenceEventLocations':
      return {
        data: {
          allPreferenceEventLocations: {
            nodes: [],
            totalCount: 0,
            __typename: 'PreferenceEventLocationConnection',
          },
        },
      }
    case 'AllUploads':
      return {
        data: {
          allUploads: {
            nodes: [],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            totalCount: 0,
            __typename: 'UploadConnection',
          },
        },
      }
    case 'Attendance':
      return {
        data: {
          attendanceByRowId: {
            checkedOut: false,
            contactByContactId: {
              ...CONTACT,
              accountByAccountId: null,
              language: 'en',
            },
            createdAt: '2025-01-01T00:00:00.000Z',
            guestByGuestId: {
              contactByContactId: {
                accountId: null,
                id: CONTACT.id,
                __typename: 'Contact',
              },
              id: GUEST_ID,
              rowId: TESTING_GUEST_ROW_ID,
              __typename: 'Guest',
            },
            id: getNodeId('Attendance', TESTING_ATTENDANCE_ROW_ID),
            rowId: TESTING_ATTENDANCE_ROW_ID,
            tagSerialNumber: null,
            updatedAt: null,
            __typename: 'Attendance',
          },
          eventByAttendanceId: {
            accountByCreatedBy: {
              id: ACCOUNT.id,
              username: ACCOUNT.username,
              __typename: 'Account',
            },
            createdBy: ACCOUNT.rowId,
            eventAppsByEventId: {
              nodes: [],
              __typename: 'EventAppConnection',
            },
            id: EVENT.id,
            name: EVENT.name,
            rowId: EVENT.rowId,
            slug: EVENT.slug,
            __typename: 'Event',
          },
        },
      }
    case 'AttendanceCreate':
      return {
        data: {
          createAttendance: {
            attendance: {
              guestByGuestId: {
                attendanceByGuestId: {
                  checkedOut: false,
                  createdAt: '2025-01-01T00:00:00.000Z',
                  id: getNodeId('Attendance', TESTING_ATTENDANCE_ROW_ID),
                  rowId: TESTING_ATTENDANCE_ROW_ID,
                  updatedAt: null,
                  __typename: 'Attendance',
                },
                id: GUEST_ID,
                rowId: TESTING_GUEST_ROW_ID,
                __typename: 'Guest',
              },
              id: getNodeId('Attendance', TESTING_ATTENDANCE_ROW_ID),
              rowId: TESTING_ATTENDANCE_ROW_ID,
              __typename: 'Attendance',
            },
            __typename: 'CreateAttendancePayload',
          },
        },
      }
    case 'AttendanceUpdate': {
      const { attendancePatch } = z
        .object({
          attendancePatch: z.object({ checkedOut: z.boolean() }),
        })
        .parse(variables)

      return {
        data: {
          updateAttendanceByRowId: {
            attendance: {
              checkedOut: attendancePatch.checkedOut,
              createdAt: '2025-01-01T00:00:00.000Z',
              id: getNodeId('Attendance', TESTING_ATTENDANCE_ROW_ID),
              rowId: TESTING_ATTENDANCE_ROW_ID,
              updatedAt: '2025-01-01T00:00:00.000Z',
              __typename: 'Attendance',
            },
            __typename: 'UpdateAttendancePayload',
          },
        },
      }
    }
    case 'CreateContact':
      return {
        data: {
          createContact: {
            contact: {
              id: CONTACT.id,
              rowId: CONTACT.rowId,
              __typename: 'Contact',
            },
            __typename: 'CreateContactPayload',
          },
        },
      }
    case 'ContactByRowId':
      return {
        data: {
          contactByRowId: {
            ...CONTACT,
            accountByAccountId: null,
            accountByCreatedBy: {
              id: ACCOUNT.id,
              rowId: ACCOUNT.rowId,
              username: ACCOUNT.username,
              __typename: 'Account',
            },
            accountId: null,
            contactGroupMembersByContactId: {
              nodes: [
                {
                  contactGroupId: CONTACT_GROUP_COLLEAGUES.rowId,
                  __typename: 'ContactGroupMember',
                },
              ],
              __typename: 'ContactGroupMemberConnection',
            },
            createdBy: ACCOUNT.rowId,
            emailAddresses: null,
            emailAddressHash: null,
            guestsByContactId: {
              nodes: [],
              totalCount: 0,
              __typename: 'GuestConnection',
            },
            note: null,
            phoneNumber: null,
            url: null,
          },
        },
      }
    case 'DashboardEventRecommendations':
      return {
        data: {
          eventByRowId:
            EVENT_RECOMMENDATIONS.find(
              (event) => event.rowId === (variables as { id?: unknown })?.id,
            ) ?? null,
        },
      }
    case 'DashboardEventUpcoming':
      return {
        data: {
          allEvents: {
            nodes: [
              {
                accountByCreatedBy: ACCOUNT,
                eventCategoryMappingsByEventId:
                  EVENT_LIST_ITEM.eventCategoryMappingsByEventId,
                eventFormatMappingsByEventId:
                  EVENT_LIST_ITEM.eventFormatMappingsByEventId,
                eventUploadsByEventId: EVENT_UPLOADS,
                id: EVENT.id,
                name: EVENT.name,
                rowId: EVENT.rowId,
                slug: EVENT.slug,
                start: EVENT.start,
                timeZone: EVENT.timeZone,
                __typename: 'Event',
              },
            ],
            __typename: 'EventConnection',
          },
        },
      }
    case 'DashboardPreferenceCount':
      return {
        data: {
          allPreferenceEventCategories: {
            totalCount: 1,
            __typename: 'PreferenceEventCategoryConnection',
          },
          allPreferenceEventFormats: {
            totalCount: 1,
            __typename: 'PreferenceEventFormatConnection',
          },
          allPreferenceEventLocations: {
            totalCount: 1,
            __typename: 'PreferenceEventLocationConnection',
          },
          allPreferenceEventSizes: {
            totalCount: 1,
            __typename: 'PreferenceEventSizeConnection',
          },
        },
      }
    case 'EarlyBirdMembership':
      return {
        data: {
          achievementByAccountIdAndAchievement: null,
        },
      }
    case 'PreferenceStepWelcomeCount':
      return {
        data: {
          allPreferenceEventCategories: {
            totalCount: 0,
            __typename: 'PreferenceEventCategoryConnection',
          },
          allPreferenceEventFormats: {
            totalCount: 0,
            __typename: 'PreferenceEventFormatConnection',
          },
          allPreferenceEventLocations: {
            totalCount: 0,
            __typename: 'PreferenceEventLocationConnection',
          },
          allPreferenceEventSizes: {
            totalCount: 0,
            __typename: 'PreferenceEventSizeConnection',
          },
        },
      }
    case 'DeleteFriendshipByAAccountIdAndBAccountId':
      return {
        data: {
          deleteFriendshipByAAccountIdAndBAccountId: {
            clientMutationId: null,
            __typename: 'DeleteFriendshipPayload',
          },
        },
      }
    case 'Event':
      return {
        data: {
          accountByUsername: {
            ...ACCOUNT,
            eventsByCreatedBy: {
              nodes: [EVENT_VIEW],
              __typename: 'EventConnection',
            },
          },
        },
      }
    case 'EventAttendance':
      return {
        data: {
          accountByUsername: {
            eventsByCreatedBy: {
              nodes: [
                {
                  guestsByEventId: {
                    nodes: [
                      {
                        attendanceByGuestId: null,
                        companionCount: 1,
                        contactByContactId: {
                          accountByAccountId: null,
                          emailAddresses: [],
                          firstName: CONTACT.firstName,
                          id: CONTACT.id,
                          lastName: CONTACT.lastName,
                          nickname: CONTACT.nickname,
                          phoneNumber: null,
                          __typename: 'Contact',
                        },
                        feedback: 'accepted',
                        feedbackOverride: null,
                        feedbackReason: null,
                        id: GUEST_ID,
                        invitedAt: null,
                        rowId: TESTING_GUEST_ROW_ID,
                        __typename: 'Guest',
                      },
                    ],
                    __typename: 'GuestConnection',
                  },
                  id: EVENT.id,
                  name: EVENT.name,
                  rowId: EVENT.rowId,
                  slug: EVENT.slug,
                  __typename: 'Event',
                },
              ],
              __typename: 'EventConnection',
            },
            id: ACCOUNT.id,
            __typename: 'Account',
          },
        },
      }
    case 'EventByCreatedByAndSlug':
      return {
        data: {
          eventByCreatedByAndSlug:
            slug === TESTING_EVENT_SLUG
              ? { id: EVENT.id, __typename: 'Event' }
              : null,
        },
      }
    case 'EventDelete':
      return {
        data: {
          eventDelete: {
            clientMutationId: null,
            __typename: 'EventDeletePayload',
          },
        },
      }
    case 'EventEdit':
      return {
        data: {
          accountByUsername: {
            ...ACCOUNT,
            eventsByCreatedBy: {
              nodes: [
                {
                  addressByAddressId: null,
                  createdBy: EVENT.createdBy,
                  description: EVENT.description,
                  end: EVENT.end,
                  eventCategoryMappingsByEventId: {
                    nodes: [
                      {
                        categoryId: EVENT_CATEGORY.rowId,
                        id: EVENT_CATEGORY_MAPPING_ID,
                        __typename: 'EventCategoryMapping',
                      },
                    ],
                    __typename: 'EventCategoryMappingConnection',
                  },
                  eventFormatMappingsByEventId: {
                    nodes: [
                      {
                        formatId: EVENT_FORMAT.rowId,
                        id: EVENT_FORMAT_MAPPING_ID,
                        __typename: 'EventFormatMapping',
                      },
                    ],
                    __typename: 'EventFormatMappingConnection',
                  },
                  eventUploadsByEventId: EVENT_UPLOADS,
                  feedbackDeadline: null,
                  guestCountMaximum: EVENT.guestCountMaximum,
                  id: EVENT.id,
                  invitationText: null,
                  isArchived: EVENT.isArchived,
                  isInPerson: EVENT.isInPerson,
                  isRemote: EVENT.isRemote,
                  name: EVENT.name,
                  publishedAt: EVENT.publishedAt,
                  rowId: EVENT.rowId,
                  slug: EVENT.slug,
                  start: EVENT.start,
                  timeZone: EVENT.timeZone,
                  url: EVENT.url,
                  visibility: EVENT.visibility,
                  __typename: 'Event',
                },
              ],
              __typename: 'EventConnection',
            },
          },
        },
      }
    case 'EventGuests':
      return {
        data: {
          accountByUsername: {
            eventsByCreatedBy: {
              nodes: [
                {
                  accountByCreatedBy: ACCOUNT,
                  createdBy: EVENT.createdBy,
                  feedbackDeadline: null,
                  guestCount: 1,
                  guestCountMaximum: EVENT.guestCountMaximum,
                  guestsByEventId: {
                    nodes: [
                      {
                        contactByContactId: {
                          accountId: null,
                          id: CONTACT.id,
                          rowId: CONTACT.rowId,
                          __typename: 'Contact',
                        },
                        id: GUEST_ID,
                        rowId: TESTING_GUEST_ROW_ID,
                        __typename: 'Guest',
                      },
                    ],
                    pageInfo: {
                      endCursor: null,
                      hasNextPage: false,
                      __typename: 'PageInfo',
                    },
                    totalCount: 1,
                    __typename: 'GuestConnection',
                  },
                  id: EVENT.id,
                  invitationText: null,
                  name: EVENT.name,
                  publishedAt: EVENT.publishedAt,
                  rowId: EVENT.rowId,
                  slug: EVENT.slug,
                  start: EVENT.start,
                  timeZone: EVENT.timeZone,
                  __typename: 'Event',
                },
              ],
              __typename: 'EventConnection',
            },
            id: ACCOUNT.id,
            rowId: ACCOUNT.rowId,
            __typename: 'Account',
          },
        },
      }
    case 'EventInvitationTexts':
      return {
        data: {
          allEvents: {
            nodes: [],
            __typename: 'EventConnection',
          },
        },
      }
    case 'EventListAccount':
      return {
        data: {
          accountByUsername: {
            eventsByCreatedBy: {
              nodes: [EVENT_LIST_ITEM],
              pageInfo: {
                endCursor: null,
                hasNextPage: false,
                __typename: 'PageInfo',
              },
              totalCount: 1,
              __typename: 'EventConnection',
            },
            id: ACCOUNT.id,
            rowId: ACCOUNT.rowId,
            __typename: 'Account',
          },
        },
      }
    case 'EventListMineEvents':
      return {
        data: {
          allEvents: {
            nodes: [
              {
                ...EVENT_LIST_ITEM,
                accountByCreatedBy: ACCOUNT,
                addressByAddressId: null,
                end: EVENT.end,
                guestCountAccepted: 0,
                guestsByEventId: {
                  nodes: [
                    {
                      feedback: 'accepted',
                      id: GUEST_ID,
                      rowId: TESTING_GUEST_ROW_ID,
                      __typename: 'Guest',
                    },
                  ],
                  __typename: 'GuestConnection',
                },
                isInPerson: EVENT.isInPerson,
              },
            ],
            pageInfo: {
              endCursor: null,
              hasNextPage: false,
              __typename: 'PageInfo',
            },
            __typename: 'EventConnection',
          },
        },
      }
    case 'Friendship': {
      const friendshipAccount = FRIENDSHIP_ACCOUNTS.find((friendshipAccount) =>
        [aAccountId, bAccountId].includes(friendshipAccount.rowId),
      )

      return {
        data: {
          friendshipByAAccountIdAndBAccountId: friendshipAccount
            ? getFriendship(friendshipAccount)
            : null,
        },
      }
    }
    case 'FriendshipCount': {
      const friendships = getFriendshipConnection()
      const friendshipsRequested = friendships.nodes.filter(
        (friendship) => friendship.status === 'requested',
      )

      return {
        data: {
          allFriendships: friendships,
          friendshipsRequested: {
            nodes: friendshipsRequested,
            totalCount: friendshipsRequested.length,
            __typename: 'FriendshipConnection',
          },
        },
      }
    }
    case 'FriendshipRequest':
      return {
        data: {
          friendshipRequest: {
            result: 'requested',
            __typename: 'FriendshipRequestPayload',
          },
        },
      }
    case 'FriendshipRequestByAttendance':
      return {
        data: {
          friendshipRequestByAttendance: {
            result: 'requested',
            __typename: 'FriendshipRequestByAttendancePayload',
          },
        },
      }
    case 'FriendshipStatusByAttendance':
      return { data: { friendshipStatusByAttendance: null } }
    case 'GuestEvent':
      return {
        data: {
          guestByRowId: {
            contactByContactId: {
              ...CONTACT,
              accountByAccountId: null,
              createdBy: ACCOUNT.rowId,
            },
            companionCount: 0,
            companionCountRequested: null,
            eventByEventId: EVENT_VIEW,
            feedback: null,
            feedbackOverride: null,
            feedbackReason: null,
            id: GUEST_ID,
            invitedAt: null,
            rowId: TESTING_GUEST_ROW_ID,
            __typename: 'Guest',
          },
        },
      }
    case 'HomeEventListInvited':
      return {
        data: {
          allEvents: {
            nodes: [
              {
                ...EVENT_RECOMMENDATIONS[0],
                guestCountAccepted: 0,
                guestsByEventId: {
                  nodes: [
                    {
                      feedback: null,
                      id: GUEST_ID,
                      rowId: TESTING_GUEST_ROW_ID,
                      __typename: 'Guest',
                    },
                  ],
                  __typename: 'GuestConnection',
                },
                isInPerson: EVENT.isInPerson,
              },
            ],
            pageInfo: { hasNextPage: false, __typename: 'PageInfo' },
            __typename: 'EventConnection',
          },
        },
      }
    case 'HomeEventListWeek':
      return {
        data: {
          allEvents: {
            nodes: [
              {
                ...EVENT_LIST_ITEM,
                accountByCreatedBy: ACCOUNT,
                addressByAddressId: null,
                guestCountAccepted: 0,
                isInPerson: EVENT.isInPerson,
              },
            ],
            pageInfo: { hasNextPage: false, __typename: 'PageInfo' },
            __typename: 'EventConnection',
          },
        },
      }
    // like postgraphile's `jwt_create`, wrong credentials yield no token rather than an error
    case 'JwtCreate': {
      const { input } = z
        .object({
          input: z.object({ password: z.string(), username: z.string() }),
        })
        .parse(variables)
      const isAuthenticated =
        input.username === TESTING_ACCOUNT_USERNAME &&
        input.password === TESTING_ACCOUNT_PASSWORD

      return {
        data: {
          jwtCreate: {
            clientMutationId: null,
            result: isAuthenticated ? await getJwtCreated() : null,
            __typename: 'JwtCreatePayload',
          },
        },
      }
    }
    // every server render with a jwt cookie refreshes it through `useJwtInitialize`
    case 'JwtUpdate':
      return {
        data: {
          jwtUpdate: {
            clientMutationId: null,
            result: await getJwtUpdated(event),
            __typename: 'JwtUpdatePayload',
          },
        },
      }
    case 'JwtUpdateAttendanceAdd': {
      const { input } = z
        .object({ input: z.object({ attendanceId: z.string() }) })
        .parse(variables)

      return {
        data: {
          jwtUpdateAttendanceAdd: {
            result: await getJwtAdded(event, {
              attendances: [input.attendanceId],
            }),
            __typename: 'JwtUpdateAttendanceAddPayload',
          },
        },
      }
    }
    // the guest page signs in as the guest while rendering on the server
    case 'JwtUpdateGuestAddGuest': {
      const { input } = z
        .object({ input: z.object({ guestId: z.string() }) })
        .parse(variables)

      return {
        data: {
          jwtUpdateGuestAdd: {
            result: await getJwtAdded(event, { guests: [input.guestId] }),
            __typename: 'JwtUpdateGuestAddPayload',
          },
        },
      }
    }
    case 'UserPrefill':
      return {
        data: {
          accountEmailAddress: null,
          accountByRowId: ACCOUNT,
          contactByCreatedByAndAccountId: {
            emailAddresses: null,
            firstName: null,
            id: OWN_CONTACT_ID,
            lastName: null,
            __typename: 'Contact',
          },
        },
      }
    // without a language the session keeps the locale of the visited url
    case 'OwnContact':
      return {
        data: {
          contactByCreatedByAndAccountId: {
            id: OWN_CONTACT_ID,
            language: null,
            rowId: TESTING_OWN_CONTACT_ROW_ID,
            __typename: 'Contact',
          },
        },
      }
    // echoes the patch like the real api would
    case 'UpdateAccountByRowId': {
      const { input } = z
        .object({
          input: z.object({
            accountPatch: z.object({
              description: z.string().nullish(),
              displayName: z.string().nullish(),
              imprintUrl: z.string().nullish(),
              isDiscoverable: z.boolean().nullish(),
            }),
          }),
        })
        .parse(variables)

      return {
        data: {
          updateAccountByRowId: {
            account: {
              description:
                'description' in input.accountPatch
                  ? input.accountPatch.description
                  : TESTING_ACCOUNT_DESCRIPTION,
              displayName:
                'displayName' in input.accountPatch
                  ? input.accountPatch.displayName
                  : ACCOUNT.displayName,
              id: ACCOUNT.id,
              imprintUrl: input.accountPatch.imprintUrl ?? null,
              isDiscoverable: input.accountPatch.isDiscoverable ?? false,
              rowId: ACCOUNT.rowId,
              __typename: 'Account',
            },
            __typename: 'UpdateAccountPayload',
          },
        },
      }
    }
    case 'UpdateFriendshipByAAccountIdAndBAccountId':
      return {
        data: {
          updateFriendshipByAAccountIdAndBAccountId: {
            clientMutationId: null,
            __typename: 'UpdateFriendshipPayload',
          },
        },
      }
    // echoes the patch like the real api would
    case 'UpdateGuestByRowId': {
      const { input } = z
        .object({
          input: z.object({
            guestPatch: z.object({
              feedback: z.string().nullable().optional(),
              feedbackReason: z.string().nullable().optional(),
            }),
          }),
        })
        .parse(variables)

      return {
        data: {
          updateGuestByRowId: {
            guest: {
              feedback: input.guestPatch.feedback ?? null,
              feedbackReason: input.guestPatch.feedbackReason ?? null,
              id: GUEST_ID,
              rowId: TESTING_GUEST_ROW_ID,
              __typename: 'Guest',
            },
            __typename: 'UpdateGuestPayload',
          },
        },
      }
    }
    // echoes the patch like the real api would
    case 'UpdateOwnContactLanguage': {
      const { input } = z
        .object({
          input: z.object({
            contactPatch: z.object({ language: z.enum(['de', 'en']) }),
            rowId: z.literal(TESTING_OWN_CONTACT_ROW_ID),
          }),
        })
        .parse(variables)

      return {
        data: {
          updateContactByRowId: {
            contact: {
              id: OWN_CONTACT_ID,
              language: input.contactPatch.language,
              rowId: TESTING_OWN_CONTACT_ROW_ID,
              __typename: 'Contact',
            },
            __typename: 'UpdateContactPayload',
          },
        },
      }
    }
    case 'updateEventByRowId':
      return {
        data: {
          updateEventByRowId: {
            event: { id: EVENT.id, __typename: 'Event' },
            __typename: 'UpdateEventPayload',
          },
        },
      }
    default:
      return { data: {} }
  }
}
