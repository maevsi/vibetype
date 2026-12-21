<template>
  <!-- the row covers the swipe's background, so the line between rows lies above it -->
  <AppListItem
    v-if="contact"
    :id="`guest-${guest.rowId}`"
    :class="[
      'before:z-1',
      {
        'animate-pulse': pending.deletions.includes(guest.rowId),
        'overflow-hidden': swipeDistance > 0,
      },
    ]"
  >
    <div
      v-if="swipeDistance > 0"
      aria-hidden="true"
      class="absolute inset-y-0 left-0 flex w-full items-center gap-2 bg-surface-raised pl-5 text-body-small-emphasized text-fg-1"
    >
      <AppIconPaperAirplane class="size-5" />
      {{ t('guestInvited') }}
    </div>
    <div
      ref="swipeElement"
      class="relative flex min-h-16 w-full touch-pan-y items-center gap-3 bg-surface py-2"
      :class="
        isSwiping ? '' : 'transition-transform motion-reduce:transition-none'
      "
      :style="{ transform: `translateX(${swipeDistance}px)` }"
    >
      <ContactPreview
        :contact
        :feedback="getGuestFeedback(guest)"
        :is-feedback-override="guest.feedbackOverride !== null"
      >
        <template
          v-if="status === 'uninvited' || status === 'invited'"
          #description
        >
          <span v-if="status === 'uninvited'" class="text-fg-2">
            {{ t('statusUninvited') }}
          </span>
          <span v-else class="inline-flex items-center gap-1 text-fg-2">
            <AppIconPaperAirplane aria-hidden="true" class="size-4" />
            {{ t('statusInvited', { timeAgo: invitedTimeAgo }) }}
          </span>
        </template>
        <div
          v-if="guest.companionCount || guest.companionCountRequested !== null"
          class="mt-2 flex flex-wrap items-center gap-2 text-body-small"
        >
          <span
            v-if="guest.companionCount"
            class="inline-flex h-7 items-center gap-1 rounded-full bg-surface-raised px-2.5 text-fg-1"
            :title="t('companionCountTitle', { count: guest.companionCount })"
          >
            <AppIconUsers aria-hidden="true" class="size-4" />
            {{ t('companionCount', { count: guest.companionCount }) }}
            <span class="sr-only">
              {{ t('companionCountTitle', { count: guest.companionCount }) }}
            </span>
          </span>
          <span
            v-if="guest.companionCountRequested !== null"
            class="inline-flex h-7 items-center gap-1 rounded-full bg-warning-tint pr-1 pl-2.5 text-fg-1"
          >
            <AppIconHourglassOutline aria-hidden="true" class="size-4" />
            {{
              t('companionCountRequested', {
                count: guest.companionCountRequested,
              })
            }}
            <AppButton
              :aria-label="t('companionApprove')"
              class="ml-1 size-6 justify-center rounded-full hover:bg-surface"
              :disabled="pending.companions.includes(guest.rowId)"
              size="none"
              variant="ghost"
              @click="
                setCompanionCount(guest.rowId, {
                  companionCount: guest.companionCountRequested,
                })
              "
            >
              <AppIconCheckCircle class="size-5" />
            </AppButton>
            <AppButton
              :aria-label="t('companionReject')"
              class="size-6 justify-center rounded-full hover:bg-surface"
              :disabled="pending.companions.includes(guest.rowId)"
              size="none"
              variant="ghost"
              @click="
                setCompanionCount(guest.rowId, {
                  companionCountRequested: null,
                })
              "
            >
              <AppIconClose class="size-5" />
            </AppButton>
          </span>
        </div>
        <div
          v-if="guest.feedbackReason"
          class="mt-2 flex max-w-full items-start gap-2 rounded-medium rounded-tl-none bg-surface-raised px-3 py-2 text-body-small text-fg-1"
        >
          <AppIconChatBubbleBottomCenterText
            aria-hidden="true"
            class="mt-0.5 size-4 shrink-0 text-fg-2"
          />
          <div class="flex min-w-0 flex-col items-start gap-1">
            <p
              :id="`guest-${guest.rowId}-note`"
              ref="feedbackReasonElement"
              class="m-0 break-words whitespace-pre-line"
              :class="{ 'line-clamp-2': !isFeedbackReasonExpanded }"
            >
              <span class="sr-only">{{ t('feedbackReason') }}</span>
              {{ guest.feedbackReason }}
            </p>
            <button
              v-if="isFeedbackReasonClamped || isFeedbackReasonExpanded"
              :aria-controls="`guest-${guest.rowId}-note`"
              :aria-expanded="isFeedbackReasonExpanded"
              class="text-link hover:text-link-hover"
              type="button"
              @click="isFeedbackReasonExpanded = !isFeedbackReasonExpanded"
            >
              {{
                isFeedbackReasonExpanded
                  ? t('feedbackReasonLess')
                  : t('feedbackReasonMore')
              }}
            </button>
          </div>
        </div>
      </ContactPreview>
      <div class="flex shrink-0 items-center gap-4 text-fg-1">
        <AppButton
          v-if="status === 'uninvited'"
          :aria-label="
            isDraft ? shareLabel : t('guestShareWith', { name: contactName })
          "
          :disabled="isDraft"
          size="small"
          @click="void share(guest)"
        >
          {{ t('guestInvite') }}
          <template #prefix>
            <AppIconPaperAirplane />
          </template>
        </AppButton>
        <AppDropdown>
          <template v-if="guest.companionCountRequested !== null">
            <AppDropdownItem
              :disabled="pending.companions.includes(guest.rowId)"
              @select="
                setCompanionCount(guest.rowId, {
                  companionCount: guest.companionCountRequested,
                })
              "
            >
              <AppIconCheckCircleSolid />
              <span>
                {{ t('companionApprove') }}
              </span>
            </AppDropdownItem>
            <AppDropdownItem
              v-if="guest.companionCountRequested - guest.companionCount > 1"
              :disabled="pending.companions.includes(guest.rowId)"
              @select="isCompanionDrawerOpen = true"
            >
              <AppIconCheckCircleSolid />
              <span>
                {{ t('companionApproveFewer') }}
              </span>
            </AppDropdownItem>
            <AppDropdownItem
              :disabled="pending.companions.includes(guest.rowId)"
              @select="
                setCompanionCount(guest.rowId, {
                  companionCountRequested: null,
                })
              "
            >
              <AppIconXCircleSolid />
              <span>
                {{ t('companionReject') }}
              </span>
            </AppDropdownItem>
            <AppDropdownSeparator />
          </template>
          <AppDropdownItem
            v-if="status !== 'uninvited'"
            :disabled="isDraft"
            @select="void share(guest)"
          >
            <AppIconPaperAirplane />
            <span>
              {{ t('guestShare') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem @select="copyLink(guest)">
            <AppIconLink />
            <span>
              {{ t('guestLink') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            v-if="event.accountByCreatedBy?.username"
            @select="
              navigateTo(
                localePath({
                  name: 'guest-view-id',
                  params: {
                    id: guest.rowId,
                  },
                }),
              )
            "
          >
            <AppIconEye />
            <span>
              {{ t('guestView') }}
            </span>
          </AppDropdownItem>
          <AppDropdownSeparator />
          <AppDropdownItem
            v-if="status === 'uninvited'"
            :disabled="pending.invitations.includes(guest.rowId)"
            @select="setInvited(true, { isUndoable: true })"
          >
            <AppIconPaperAirplane />
            <span>
              {{ t('guestMarkInvited') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            v-if="status === 'invited'"
            :disabled="pending.invitations.includes(guest.rowId)"
            @select="setInvited(false, { isUndoable: true })"
          >
            <AppIconArrowRotateLeft />
            <span>
              {{ t('guestMarkUninvited') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            v-if="
              getGuestFeedback(guest) === null ||
              getGuestFeedback(guest) === InvitationFeedback.Canceled
            "
            :disabled="pending.feedbacks.includes(guest.rowId)"
            @select="setFeedback(guest.rowId, InvitationFeedback.Accepted)"
          >
            <AppIconCheckCircleSolid />
            <span>
              {{ t('guestFeedbackAccept') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            v-if="
              getGuestFeedback(guest) === null ||
              getGuestFeedback(guest) === InvitationFeedback.Accepted
            "
            :disabled="pending.feedbacks.includes(guest.rowId)"
            @select="setFeedback(guest.rowId, InvitationFeedback.Canceled)"
          >
            <AppIconXCircleSolid />
            <span>
              {{ t('guestFeedbackCancel') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            v-if="guest.feedbackOverride !== null"
            :disabled="pending.feedbacks.includes(guest.rowId)"
            @select="setFeedback(guest.rowId, null)"
          >
            <AppIconArrowRotateLeft />
            <span>
              {{ t('guestFeedbackReset') }}
            </span>
          </AppDropdownItem>
          <AppDropdownSeparator />
          <AppDropdownItem
            v-if="contact.createdBy === store.signedInAccountId"
            @select="editContact"
          >
            <AppIconPencil />
            <span>
              {{ t('contactEdit') }}
            </span>
          </AppDropdownItem>
          <AppDropdownItem
            :disabled="pending.deletions.includes(guest.rowId)"
            variant="destructive"
            @select="onDeleteSelect(guest.rowId)"
          >
            <AppIconTrash />
            <span>
              {{ t('guestDelete') }}
            </span>
          </AppDropdownItem>
          <template #trigger>
            <AppIconEllipsisVertical />
            <span class="sr-only">{{
              t('actions', { name: contactName })
            }}</span>
          </template>
        </AppDropdown>
        <!-- while selecting, the tick stands on the right -->
        <Checkbox
          v-if="isSelectionEnabled"
          v-model="isSelected"
          :aria-label="t('guestSelect', { name: contactName })"
        />
      </div>
    </div>
  </AppListItem>
  <GuestCompanionDrawer
    v-if="guest.companionCountRequested !== null"
    v-model:open="isCompanionDrawerOpen"
    :is-pending="pending.companions.includes(guest.rowId)"
    :maximum="guest.companionCountRequested - 1"
    :minimum="guest.companionCount + 1"
    @confirm="onCompanionConfirm"
  />
  <GuestDeleteDrawer
    v-if="contact"
    v-model:open="isDeleteDrawerOpen"
    :contact
    :guest-row-id="guest.rowId"
  />
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'
import {
  useMagicKeys,
  useResizeObserver,
  useSwipe,
  useTimeAgoIntl,
} from '@vueuse/core'

import { InvitationFeedback } from '~~/gql/generated/graphcache'
import { graphql } from '~~/gql/generated'
import { getContactItem, getContactSortKey } from '~~/shared/utils/contact'
import { getGuestFeedback, getGuestStatus } from '~~/shared/utils/guest'
import type { Event } from '~~/gql/generated/graphcache'
import type {
  EventItemFragment,
  GuestItemFragment,
  GuestPatch,
} from '~~/gql/generated/graphql'

const { event, guest } = defineProps<{
  event: Pick<
    EventItemFragment,
    | 'accountByCreatedBy'
    | 'name'
    | 'publishedAt'
    | 'slug'
    | 'start'
    | 'timeZone'
  > &
    Pick<Event, 'invitationText'>
  guest: Pick<
    GuestItemFragment,
    | 'companionCount'
    | 'companionCountRequested'
    | 'contactByContactId'
    | 'feedback'
    | 'feedbackOverride'
    | 'feedbackReason'
    | 'invitedAt'
    | 'rowId'
  >
}>()

const alertErrorDetails = useAlertErrorDetails()
const { defaultLocale, locale, t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const store = useStore()
const { copy } = useCopy()
const { shift } = useMagicKeys()
const isSelectionEnabled = useFeatureFlags().isFeatureEnabled('guest-selection')

const isSelected = defineModel<boolean>('selected')

// data
const isCompanionDrawerOpen = ref(false)
const isFeedbackReasonClamped = ref(false)
const isFeedbackReasonExpanded = ref(false)
const feedbackReasonElement = useTemplateRef('feedbackReasonElement')
const isDeleteDrawerOpen = ref(false)
const pending = reactive({
  companions: ref<string[]>([]),
  deletions: ref<string[]>([]),
  edits: ref<string[]>([]),
  feedbacks: ref<string[]>([]),
  invitations: ref<string[]>([]),
})
const swipeElement = useTemplateRef('swipeElement')
const swipeDistanceMaximum = 120
const swipeDistanceThreshold = 96

// api data
const deleteGuestByRowIdMutation = useMutation(
  graphql(`
    mutation DeleteGuestByRowId($input: DeleteGuestByRowIdInput!) {
      deleteGuestByRowId(input: $input) {
        guest {
          eventByEventId {
            guestCount
            id
          }
          id
          rowId
        }
      }
    }
  `),
)
const updateGuestByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateGuestByRowIdFeedback($input: UpdateGuestByRowIdInput!) {
      updateGuestByRowId(input: $input) {
        guest {
          companionCount
          companionCountRequested
          eventByEventId {
            guestCount
            id
          }
          feedbackOverride
          id
          rowId
        }
      }
    }
  `),
)

const updateGuestInvitedAtByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateGuestByRowIdInvitedAt($input: UpdateGuestByRowIdInput!) {
      updateGuestByRowId(input: $input) {
        guest {
          id
          invitedAt
          rowId
        }
      }
    }
  `),
)
const updateGuestCompanionByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateGuestByRowIdCompanion($input: UpdateGuestByRowIdInput!) {
      updateGuestByRowId(input: $input) {
        guest {
          companionCount
          companionCountRequested
          eventByEventId {
            guestCount
            id
          }
          id
          rowId
        }
      }
    }
  `),
)

// the toggle only shows for a note the clamp actually cuts off
useResizeObserver(feedbackReasonElement, ([entry]) => {
  if (!entry || isFeedbackReasonExpanded.value) return

  isFeedbackReasonClamped.value =
    entry.target.scrollHeight > entry.target.clientHeight
})

// methods
const getLink = (guest: Pick<GuestItemFragment, 'rowId'>) =>
  // the guest's language is unknown here, so the mark lets the server pick it
  `${window.location.origin}${localePath(
    {
      name: 'guest-view-id',
      params: {
        id: guest.rowId,
      },
      query: { language: 'auto' },
    },
    defaultLocale,
  )}`
const copyLink = async (guest: Pick<GuestItemFragment, 'rowId'>) => {
  if (!import.meta.client) return false

  if (!(await copy(getLink(guest)))) return false

  toast.success(t('copySuccess'))
  return true
}
const delete_ = async (id: string) => {
  pending.deletions.push(id)
  await deleteGuestByRowIdMutation.executeMutation({ input: { rowId: id } })
  pending.deletions.splice(pending.deletions.indexOf(id), 1)
}
// the hash lets the list scroll back to this guest after the edit
const editContact = async () => {
  if (!contact.value) return

  await router.replace({ ...route, hash: `#guest-${guest.rowId}` })
  await navigateTo(
    localePath({
      name: 'contact-edit-id',
      params: { id: contact.value.rowId },
      query: { redirect: route.fullPath },
    }),
  )
}
const onDeleteSelect = (id: string) => {
  if (shift?.value) {
    delete_(id)
    return
  }

  isDeleteDrawerOpen.value = true
}
const setCompanionCount = async (
  id: string,
  guestPatch: Pick<GuestPatch, 'companionCount' | 'companionCountRequested'>,
) => {
  pending.companions.push(id)

  const result = await updateGuestCompanionByRowIdMutation.executeMutation({
    input: { guestPatch, rowId: id },
  })

  pending.companions.splice(pending.companions.indexOf(id), 1)

  if (result.error) {
    alertErrorDetails({
      errors: [result.error],
      postgresErrorMap: { postgresVTGCM: t('companionErrorSeats') },
    })
    return false
  }

  if (!getResultData(result)) return false

  toast.success(t('companionSuccess'))
  return true
}
const onCompanionConfirm = async (companionCount: number) => {
  if (await setCompanionCount(guest.rowId, { companionCount }))
    isCompanionDrawerOpen.value = false
}
const setFeedback = async (
  id: string,
  feedbackOverride: InvitationFeedback | null,
) => {
  pending.feedbacks.push(id)

  const result = await updateGuestByRowIdMutation.executeMutation({
    input: { guestPatch: { feedbackOverride }, rowId: id },
  })

  pending.feedbacks.splice(pending.feedbacks.indexOf(id), 1)

  if (!getResultData(result)) return

  toast.success(t('guestFeedbackSuccess'))
}
const setInvited = async (
  isInvited: boolean,
  { isUndoable }: { isUndoable: boolean },
) => {
  pending.invitations.push(guest.rowId)

  const result = await updateGuestInvitedAtByRowIdMutation.executeMutation({
    input: {
      guestPatch: { invitedAt: isInvited ? new Date().toISOString() : null },
      rowId: guest.rowId,
    },
  })

  pending.invitations.splice(pending.invitations.indexOf(guest.rowId), 1)

  if (result.error) {
    alertErrorDetails({ errors: [result.error] })
    return
  }

  if (!getResultData(result)) return

  toast.success(
    isInvited
      ? t('guestInvitedSuccess', { name: shareName.value })
      : t('guestUninvitedSuccess', { name: shareName.value }),
    isUndoable
      ? {
          action: {
            label: t('undo'),
            onClick: () => setInvited(!isInvited, { isUndoable: false }),
          },
        }
      : undefined,
  )
}
const markInvitedAfterShare = async () => {
  if (status.value === 'uninvited') await setInvited(true, { isUndoable: true })
}
const getShareText = (guest: Pick<GuestItemFragment, 'rowId'>) =>
  event.invitationText
    ? getInvitationText({
        template: event.invitationText,
        values: {
          event: event.name,
          link: getLink(guest),
          name: shareName.value,
          organizer: event.accountByCreatedBy?.username ?? '',
          start: new Date(event.start).toLocaleString(locale.value, {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: event.timeZone,
          }),
        },
      })
    : t('shareText')
// the organizer passes the link on from their own device, as German courts
// treat invitations the platform sends itself as its advertising, which needs
// each invitee's prior consent (§ 7 UWG, BGH I ZR 65/14)
// called without awaiting anything first, as iOS drops the user activation
// that navigator.share requires once an await runs
const share = async (guest: Pick<GuestItemFragment, 'rowId'>) => {
  if (!import.meta.client) return

  if (!navigator.share) {
    await shareFallback(guest)
    return
  }

  const text = getShareText(guest)

  try {
    await navigator.share(
      isLinkInShareText.value ? { text } : { text, url: getLink(guest) },
    )
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return

    await shareFallback(guest)
    return
  }

  await markInvitedAfterShare()
}
// without a share sheet, a known email address opens a draft in the
// organizer's own mail app
const shareFallback = async (guest: Pick<GuestItemFragment, 'rowId'>) => {
  const emailAddress = contact.value?.emailAddresses?.[0]

  if (!emailAddress) {
    if (await copyLink(guest)) await markInvitedAfterShare()
    return
  }

  // mailto wants spaces as %20, which URLSearchParams writes as +
  const query = new URLSearchParams({
    body: isLinkInShareText.value
      ? getShareText(guest)
      : `${getShareText(guest)}\n\n${getLink(guest)}`,
    subject: t('shareSubject', { name: event.name }),
  })
    .toString()
    .replaceAll('+', '%20')
  window.location.href = `mailto:${emailAddress}?${query}`
  await markInvitedAfterShare()
}

// computations
const contact = computed(() => getContactItem(guest.contactByContactId))
const isDraft = computed(() => getEventPublicationState(event) !== 'published')
const shareLabel = computed(() =>
  isDraft.value ? t('disabledReasonDraft') : t('guestShare'),
)
// a link placed by the invitation text is already part of it
const isLinkInShareText = computed(
  () => !!event.invitationText && hasInvitationTextLink(event.invitationText),
)
const shareName = computed(
  () =>
    contact.value?.nickname ||
    contact.value?.firstName ||
    contact.value?.accountByAccountId?.username ||
    '',
)
const status = computed(() => getGuestStatus(guest))
const invitedTimeAgo = useTimeAgoIntl(() => guest.invitedAt ?? 0, {
  locale: locale.value,
})
const { isSwiping, lengthX } = useSwipe(swipeElement, {
  onSwipeEnd: () => {
    if (isSwipeEnabled.value && -lengthX.value >= swipeDistanceThreshold)
      setInvited(true, { isUndoable: true })
  },
  passive: true,
})
const isSwipeEnabled = computed(
  () => status.value === 'uninvited' && !isDraft.value,
)
const swipeDistance = computed(() =>
  isSwipeEnabled.value && isSwiping.value
    ? Math.min(Math.max(-lengthX.value, 0), swipeDistanceMaximum)
    : 0,
)
const contactName = computed(() =>
  contact.value ? getContactSortKey(contact.value) : undefined,
)
</script>

<i18n lang="yaml">
de:
  actions: Aktionen für {name}
  companionApprove: Weitere Gäste zusagen
  companionApproveFewer: Weniger weitere Gäste zusagen
  companionCount: '+{count}'
  companionCountRequested: 'Fragt +{count} an'
  companionCountTitle: '{count} weiterer Gast | {count} weitere Gäste'
  companionErrorSeats: Es sind nicht genug Plätze frei. Erhöhe das Limit in den Veranstaltungseinstellungen oder sage weniger Gäste zu.
  companionReject: Weitere Gäste ablehnen
  companionSuccess: Die Anfrage für weitere Gäste wurde bearbeitet.
  contactEdit: Kontakt bearbeiten
  disabledReasonDraft: Veröffentliche die Veranstaltung, um Einladungen zu teilen.
  copySuccess: Der Einladungslink wurde in die Zwischenablage kopiert.
  feedbackReason: 'Notiz des Gasts:'
  feedbackReasonLess: Weniger anzeigen
  feedbackReasonMore: Mehr anzeigen
  guestDelete: Gast löschen
  guestFeedbackAccept: Als zugesagt markieren
  guestFeedbackCancel: Als abgesagt markieren
  guestFeedbackReset: Rückmeldung des Gasts verwenden
  guestFeedbackSuccess: Der Rückmeldestatus wurde aktualisiert.
  guestInvite: Einladen
  guestInvited: Eingeladen
  guestInvitedSuccess: '{name} ist als eingeladen markiert.'
  guestLink: Einladungslink kopieren
  guestMarkInvited: Als eingeladen markieren
  guestMarkUninvited: Als nicht eingeladen markieren
  guestSelect: Gast {name} auswählen
  guestShare: Einladung teilen
  guestShareWith: Einladung an {name} teilen
  guestUninvitedSuccess: '{name} ist als nicht eingeladen markiert.'
  guestView: Einladung anzeigen
  shareSubject: 'Einladung: {name}'
  shareText: 'Du bist eingeladen! Hier ist Deine Einladung:'
  statusInvited: Eingeladen {timeAgo}
  statusUninvited: Noch nicht eingeladen
  undo: Rückgängig
en:
  actions: Actions for {name}
  companionApprove: Approve additional guests
  companionApproveFewer: Approve fewer additional guests
  companionCount: '+{count}'
  companionCountRequested: 'Asks for +{count}'
  companionCountTitle: '{count} additional guest | {count} additional guests'
  companionErrorSeats: Not enough seats are left. Raise the limit in the event settings or approve fewer guests.
  companionReject: Reject additional guests
  companionSuccess: The request for additional guests was processed.
  contactEdit: Edit contact
  disabledReasonDraft: Publish the event to share invitations.
  copySuccess: The guest link has been copied to the clipboard.
  feedbackReason: "Guest's note:"
  feedbackReasonLess: Show less
  feedbackReasonMore: Show more
  guestDelete: Delete guest
  guestFeedbackAccept: Mark as accepted
  guestFeedbackCancel: Mark as declined
  guestFeedbackReset: Use the guest's feedback
  guestFeedbackSuccess: The feedback status was updated.
  guestInvite: Invite
  guestInvited: Invited
  guestInvitedSuccess: '{name} is marked as invited.'
  guestLink: Copy invitation link
  guestMarkInvited: Mark as invited
  guestMarkUninvited: Mark as not invited
  guestSelect: Select guest {name}
  guestShare: Share invitation
  guestShareWith: Share invitation with {name}
  guestUninvitedSuccess: '{name} is marked as not invited.'
  guestView: View invitation
  shareSubject: 'Invitation: {name}'
  shareText: "You're invited! Here is your invitation:"
  statusInvited: Invited {timeAgo}
  statusUninvited: Not invited yet
  undo: Undo
</i18n>
