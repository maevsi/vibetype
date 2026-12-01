<template>
  <Loader :api is-page>
    <AppError
      v-if="!guest"
      :error="{ data: { vibetype: t('errorGuestMissing') }, status: 404 }"
    />
    <AppError
      v-else-if="!event || !event.accountByCreatedBy"
      :error="{ data: { vibetype: t('errorEventMissing') }, status: 404 }"
    />
    <AppError
      v-else-if="!account"
      :error="{ data: { vibetype: t('errorAccountMissing') }, status: 404 }"
    />
    <div v-else class="flex flex-1 flex-col">
      <!-- the event's name below is the page's heading -->
      <LayoutTopBar />
      <AppAlert v-if="isOrganizerPreview" class="rounded-none">
        {{ t('invitationViewFor', { name: contactName }) }}
      </AppAlert>
      <LayoutPage>
        <div class="flex flex-col gap-4">
          <div v-if="contact" class="flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <div>
                <p class="mb-2 text-heading-medium">
                  {{
                    contactName
                      ? t('greetingName', { name: contactName })
                      : t('greeting')
                  }}
                </p>
                <p>{{ t('greetingDescription') }}</p>
              </div>
              <AppButton
                v-if="isAttending && isCheckInDue"
                :aria-label="t('qrCodeShow')"
                @click="qrCodeShow"
              >
                {{ t('qrCodeShow') }}
                <template #prefix>
                  <AppIconQrCode />
                </template>
              </AppButton>
            </div>
          </div>
          <div class="flex flex-col gap-4">
            <div>
              <div class="relative">
                <EventHeroImage :event />
                <div
                  class="absolute inset-x-0 top-0 flex items-center justify-end p-2"
                >
                  <div class="flex items-center gap-2">
                    <EventShareButton
                      class="flex size-10.5 items-center justify-center rounded-full bg-surface-raised"
                      :event
                    />
                    <EventFavoriteButton
                      class="flex size-10.5 items-center justify-center rounded-full bg-surface-raised"
                      :event
                      :is-sign-in-required="
                        !store.signedInAccountId ||
                        contactAccount?.rowId !== store.signedInAccountId
                      "
                    />
                    <template
                      v-if="
                        store.signedInAccountId &&
                        event.createdBy !== store.signedInAccountId
                      "
                    >
                      <AppDropdown>
                        <AppDropdownItem
                          variant="destructive"
                          @select="isOpenReportDrawer = true"
                        >
                          {{ t('report') }}
                        </AppDropdownItem>
                        <template #trigger>
                          <span
                            class="flex size-10.5 items-center justify-center rounded-full bg-surface-raised"
                          >
                            <AppIconMoreVertical />
                          </span>
                        </template>
                      </AppDropdown>
                      <EventReportDrawer
                        v-model:open="isOpenReportDrawer"
                        :account-id="store.signedInAccountId"
                        :event
                      />
                    </template>
                  </div>
                </div>
              </div>
              <AppCard class="flex flex-col items-stretch gap-6 rounded-t-none">
                <div
                  class="flex flex-col items-baseline justify-center md:flex-row md:gap-2"
                >
                  <h1 class="m-0">
                    {{ event.name }}
                  </h1>
                  <EventOwner
                    :display-name="event.accountByCreatedBy.displayName"
                    link
                    :username="event.accountByCreatedBy.username"
                  />
                </div>
                <div class="flex flex-col gap-2">
                  <EventDashletStart :contact :event :guest>
                    <div
                      v-if="isGoogleCalendarEnabled"
                      class="ml-auto shrink-0"
                    >
                      <AppDropdown>
                        <AppDropdownItem @select="downloadIcal">
                          <AppIconArrowDownTray />
                          <span>{{ t('iCalDownload') }}</span>
                        </AppDropdownItem>
                        <AppDropdownItem @select="googleCalendarOpen">
                          <AppIconCalendar />
                          <span>{{ t('googleCalendarAdd') }}</span>
                        </AppDropdownItem>
                        <template #trigger>
                          <span
                            class="feature-preview flex size-12 items-center justify-center rounded-large bg-surface-raised"
                          >
                            <AppIconCalendar :title="t('calendarAdd')" />
                          </span>
                        </template>
                      </AppDropdown>
                    </div>
                    <AppButton
                      v-else
                      :aria-label="t('iCalDownload')"
                      class="ml-auto shrink-0"
                      size="icon"
                      variant="secondary"
                      @click="downloadIcal"
                    >
                      <AppIconArrowDownTray />
                    </AppButton>
                  </EventDashletStart>
                  <EventDashletDuration :event />
                  <EventDashletVisibility :event with-text />
                  <EventDashletAttendanceType :address :event />
                  <EventDashletLink :event />
                </div>
                <EventLocation :address :event />
              </AppCard>
            </div>
            <p
              v-if="isOrganizerPreview"
              class="flex items-center justify-center gap-2 font-semibold"
              :class="{
                'text-link': feedbackEffective === InvitationFeedback.Accepted,
                'text-error': feedbackEffective === InvitationFeedback.Canceled,
              }"
            >
              <AppIconCheckCircleSolid
                v-if="feedbackEffective === InvitationFeedback.Accepted"
                aria-hidden="true"
                class="shrink-0"
              />
              <AppIconXCircleSolid
                v-else-if="feedbackEffective === InvitationFeedback.Canceled"
                aria-hidden="true"
                class="shrink-0"
              />
              {{ organizerStatusText }}
            </p>
            <AppCard v-else class="flex flex-col items-stretch gap-4">
              <div class="flex flex-col gap-1">
                <h2 class="m-0 text-heading-medium">
                  {{ t('responseTitle') }}
                </h2>
                <p v-if="feedbackStatusText" class="m-0 font-semibold">
                  {{ feedbackStatusText }}
                </p>
                <p
                  v-if="isFeedbackClosed"
                  class="m-0 text-body-small text-fg-2"
                >
                  {{ t('feedbackClosed') }}
                </p>
                <template
                  v-else-if="event.feedbackDeadline && !isFeedbackOverride"
                >
                  <i18n-t
                    v-if="feedbackEffective === null"
                    class="m-0 text-body-small text-fg-2"
                    keypath="feedbackDeadline"
                    tag="p"
                  >
                    <template #date>
                      <AppTime :datetime="event.feedbackDeadline" />
                    </template>
                  </i18n-t>
                  <i18n-t
                    v-else
                    class="m-0 text-body-small text-fg-2"
                    keypath="feedbackDeadlineChange"
                    tag="p"
                  >
                    <template #date>
                      <AppTime :datetime="event.feedbackDeadline" />
                    </template>
                  </i18n-t>
                </template>
              </div>
              <AppButtonGroup class="grid grid-cols-2 gap-2 lg:gap-2">
                <AppButton
                  :aria-label="t('invitationAccept')"
                  :aria-pressed="
                    feedbackEffective === InvitationFeedback.Accepted
                  "
                  class="data-[variant=secondary]:bg-surface"
                  :disabled="isFeedbackLocked"
                  :loading="feedbackUpdating === InvitationFeedback.Accepted"
                  size="small"
                  :variant="
                    feedbackEffective === InvitationFeedback.Accepted
                      ? 'primary'
                      : 'secondary'
                  "
                  @click="feedbackSet(InvitationFeedback.Accepted)"
                >
                  {{ t('responseAccept') }}
                  <template #prefix>
                    <AppIconCheckCircleSolid class="shrink-0" />
                  </template>
                </AppButton>
                <AppButton
                  :aria-label="t('invitationCancel')"
                  :aria-pressed="
                    feedbackEffective === InvitationFeedback.Canceled
                  "
                  class="data-[variant=secondary]:bg-surface"
                  :disabled="isFeedbackLocked"
                  :loading="feedbackUpdating === InvitationFeedback.Canceled"
                  size="small"
                  :variant="
                    feedbackEffective === InvitationFeedback.Canceled
                      ? 'primary'
                      : 'secondary'
                  "
                  @click="feedbackSet(InvitationFeedback.Canceled)"
                >
                  {{ t('responseDecline') }}
                  <template #prefix>
                    <AppIconXCircleSolid class="shrink-0" />
                  </template>
                </AppButton>
              </AppButtonGroup>
              <div
                v-if="isAttending"
                class="flex flex-col gap-3 border-t border-line pt-4"
              >
                <div class="flex items-center justify-between gap-4">
                  <div class="flex min-w-0 flex-col">
                    <span id="companion-title" class="font-semibold">
                      {{ t('companionTitle') }}
                    </span>
                    <span class="text-body-small text-fg-2">
                      {{ t('companionDescription', { name: organizerName }) }}
                    </span>
                  </div>
                  <div
                    aria-labelledby="companion-title"
                    class="flex shrink-0 items-center gap-2"
                    role="group"
                  >
                    <AppButton
                      :aria-label="t('companionDecrease')"
                      class="data-[variant=secondary]:bg-surface"
                      :disabled="companionCountTarget <= 0"
                      size="icon"
                      variant="secondary"
                      @click="companionCountTarget--"
                    >
                      <AppIconMinus />
                    </AppButton>
                    <output
                      aria-live="polite"
                      class="w-10 text-center text-heading-medium"
                    >
                      {{ t('companionCount', companionCountTarget) }}
                    </output>
                    <AppButton
                      :aria-label="t('companionIncrease')"
                      class="data-[variant=secondary]:bg-surface"
                      size="icon"
                      variant="secondary"
                      @click="companionCountTarget++"
                    >
                      <AppIconPlus />
                    </AppButton>
                  </div>
                </div>
                <div
                  v-if="
                    guest.companionCount ||
                    guest.companionCountRequested !== null
                  "
                  class="flex flex-wrap items-center gap-x-2 text-body-small text-fg-2"
                >
                  <span v-if="guest.companionCount">
                    {{
                      t('companionCountApproved', {
                        count: guest.companionCount,
                      })
                    }}
                  </span>
                  <template v-if="guest.companionCountRequested !== null">
                    <span
                      class="not-first:before:mr-2 not-first:before:content-['·']"
                    >
                      {{
                        t('companionCountRequested', {
                          count: guest.companionCountRequested,
                          name: organizerName,
                        })
                      }}
                    </span>
                    <!-- the save button below withdraws as well once the count changes -->
                    <AppButton
                      v-if="!isCompanionCountChanged"
                      :aria-label="t('companionRequestWithdraw')"
                      class="min-h-6"
                      :loading="isUpdatingCompanionCount"
                      size="none"
                      variant="tertiary"
                      @click="companionCountSave(guest.companionCount)"
                    >
                      {{ t('companionRequestWithdraw') }}
                    </AppButton>
                  </template>
                </div>
                <AppButton
                  v-if="isCompanionCountChanged"
                  :aria-label="companionCountSaveLabel"
                  :loading="isUpdatingCompanionCount"
                  size="small"
                  @click="companionCountSave(companionCountTarget)"
                >
                  {{ companionCountSaveLabel }}
                </AppButton>
              </div>
              <div
                v-if="feedbackEffective !== null"
                class="flex flex-col gap-2 border-t border-line pt-4"
              >
                <form
                  v-if="isFeedbackReasonEditing"
                  class="flex flex-col gap-2"
                  @submit.prevent="feedbackReasonSave"
                >
                  <Field>
                    <FieldLabel for="feedback-reason">
                      {{ t('feedbackReasonLabel', { name: organizerName }) }}
                    </FieldLabel>
                    <Textarea
                      id="feedback-reason"
                      v-model="feedbackReason"
                      :maxlength="FEEDBACK_REASON_LENGTH_MAXIMUM"
                      name="feedbackReason"
                      rows="3"
                    />
                    <FieldDescription class="text-right">
                      {{
                        t('feedbackReasonLength', {
                          count: feedbackReason.length,
                          maximum: FEEDBACK_REASON_LENGTH_MAXIMUM,
                        })
                      }}
                    </FieldDescription>
                  </Field>
                  <div class="grid grid-cols-2 gap-2">
                    <AppButton
                      :aria-label="t('feedbackReasonCancel')"
                      class="data-[variant=secondary]:bg-surface"
                      size="small"
                      type="button"
                      variant="secondary"
                      @click="feedbackReasonEditClose"
                    >
                      {{ t('feedbackReasonCancel') }}
                    </AppButton>
                    <AppButton
                      :aria-label="t('feedbackReasonSave')"
                      :loading="isUpdatingFeedbackReason"
                      size="small"
                      type="submit"
                    >
                      {{ t('feedbackReasonSave') }}
                    </AppButton>
                  </div>
                </form>
                <div
                  v-else-if="guest.feedbackReason"
                  class="flex items-start justify-between gap-2"
                >
                  <div class="flex min-w-0 flex-col gap-1">
                    <span class="text-body-small text-fg-2">
                      {{ t('feedbackReasonTitle', { name: organizerName }) }}
                    </span>
                    <p class="m-0 break-words whitespace-pre-line">
                      {{ guest.feedbackReason }}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center">
                    <AppButton
                      id="feedback-reason-edit"
                      :aria-label="t('feedbackReasonEdit')"
                      class="size-10 justify-center"
                      size="none"
                      variant="tertiary"
                      @click="feedbackReasonEdit"
                    >
                      <AppIconPencil />
                    </AppButton>
                    <AppButton
                      :aria-label="t('feedbackReasonDelete')"
                      class="size-10 justify-center"
                      size="none"
                      variant="tertiary-critical"
                      @click="feedbackReasonDelete"
                    >
                      <AppIconTrash />
                    </AppButton>
                  </div>
                </div>
                <AppButton
                  v-else
                  id="feedback-reason-add"
                  :aria-label="t('feedbackReasonAdd', { name: organizerName })"
                  class="min-h-6 self-start"
                  size="none"
                  variant="tertiary"
                  @click="feedbackReasonEdit"
                >
                  {{ t('feedbackReasonAdd', { name: organizerName }) }}
                  <template #prefix>
                    <AppIconChatBubbleBottomCenterText class="shrink-0" />
                  </template>
                </AppButton>
              </div>
            </AppCard>
            <!-- around the event the button at the top takes its place -->
            <AppCard
              v-if="isAttending && !isCheckInDue"
              class="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div class="flex min-w-0 flex-col gap-1">
                <h2 class="m-0 text-heading-medium">{{ t('ticketTitle') }}</h2>
                <p class="m-0 text-body-small text-fg-2">
                  {{ t('ticketDescription') }}
                </p>
              </div>
              <AppButton
                :aria-label="t('qrCodeShow')"
                class="shrink-0 data-[variant=secondary]:bg-surface"
                size="small"
                variant="secondary"
                @click="qrCodeShow"
              >
                {{ t('qrCodeShow') }}
                <template #prefix>
                  <AppIconQrCode class="shrink-0" />
                </template>
              </AppButton>
            </AppCard>
            <GuestClaimCard
              v-if="isClaimCardShown"
              :guest-id="guest.rowId"
              :has-account="!!contactAccount"
            />
            <NotificationPromptCard
              v-else-if="
                !isOrganizerPreview &&
                store.signedInAccountId &&
                guest.feedback === InvitationFeedback.Accepted
              "
            />
            <AppCard v-if="eventDescriptionHtml">
              <LayoutProse class="w-full">
                <AppHtml :html="eventDescriptionHtml" />
              </LayoutProse>
            </AppCard>
          </div>
          <AppDrawer v-model="isDrawerGuestQrCodeOpen">
            <div v-if="guest" class="flex flex-col items-center gap-2 pb-4">
              <QrcodeVue
                id="qrCode"
                :margin="4"
                :size="232"
                :value="guest.rowId"
              />
              <p class="text-body-small text-fg-2">
                {{ t('hintQrCode') }}
              </p>
            </div>
            <template #title>{{ t('qrCode') }}</template>
            <template #footer>
              <AppButton
                v-if="isTicketShareable"
                :aria-label="t('ticketShare')"
                :disabled="!ticketFile"
                :loading="isTicketFetching"
                @click="ticketShare"
              >
                {{ t('ticketShare') }}
                <template #prefix>
                  <AppIconPaperAirplane />
                </template>
              </AppButton>
              <!-- the iOS app's share sheet covers saving and printing, whereas Android's usually lacks a print target -->
              <AppButton
                v-if="!isIos"
                :aria-label="t('ticketDownload')"
                :disabled="!ticketFile"
                :loading="isTicketFetching"
                :variant="isTicketShareable ? 'secondary' : 'primary'"
                @click="ticketDownload"
              >
                {{ t('ticketDownload') }}
                <template #prefix>
                  <AppIconArrowDownTray />
                </template>
              </AppButton>
            </template>
          </AppDrawer>
        </div>
      </LayoutPage>
    </div>
  </Loader>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'
import { useIntervalFn } from '@vueuse/core'
import downloadJs from 'downloadjs'
import { sanitize } from 'isomorphic-dompurify'
import QrcodeVue from 'qrcode.vue'

import { InvitationFeedback } from '~~/gql/generated/graphcache'
import type { GuestPatch } from '~~/gql/generated/graphql'
import { graphql } from '~~/gql/generated'
import { getGuestCompanionPatch, getGuestFeedback } from '~~/shared/utils/guest'

const FEEDBACK_REASON_LENGTH_MAXIMUM = 1000

const { isIos } = usePlatform()
const { locale, t } = useI18n()
const route = useRoute()
const updateGuestByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateGuestByRowId($input: UpdateGuestByRowIdInput!) {
      updateGuestByRowId(input: $input) {
        guest {
          companionCount
          companionCountRequested
          eventByEventId {
            guestCount
            id
          }
          feedback
          feedbackReason
          id
          rowId
        }
      }
    }
  `),
)
const store = useStore()

const isDrawerGuestQrCodeOpen = ref<boolean>()
const isOpenReportDrawer = ref<boolean>()
const alertError = useAlertError()

// api data
const jwtUpdateGuestAdd = import.meta.server
  ? useJwtUpdateGuestAdd({ guestId: route.params.id })
  : undefined
const jwt = jwtUpdateGuestAdd ? await jwtUpdateGuestAdd() : undefined
const cookie = jwt ? useCsrfCookieHeader() : undefined
const eventQuery = useApiQuery({
  query: graphql(`
    query GuestEvent($id: UUID!) {
      guestByRowId(rowId: $id) {
        companionCount
        companionCountRequested
        contactByContactId {
          accountByAccountId {
            id
            rowId
            username
          }
          createdBy
          firstName
          id
          lastName
          nickname
          rowId
        }
        eventByEventId {
          accountByCreatedBy {
            displayName
            id
            rowId
            username
          }
          addressByAddressId {
            city
            country
            id
            line1
            line2
            location {
              latitude
              longitude
            }
            name
            postalCode
            region
            rowId
          }
          createdBy
          description
          end
          eventCategoryMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
            nodes {
              categoryId
              eventCategoryByCategoryId {
                id
                name
              }
              id
            }
          }
          eventFavoritesByEventId(first: 1) {
            nodes {
              createdBy
              id
              rowId
            }
          }
          eventFormatMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
            nodes {
              eventFormatByFormatId {
                id
                name
              }
              formatId
              id
            }
          }
          eventUploadsByEventId {
            nodes {
              id
              isHeaderImage
              rowId
              uploadByUploadId {
                id
                rowId
                storageKey
              }
            }
          }
          feedbackDeadline
          id
          isArchived
          isInPerson
          isRemote
          name
          publishedAt
          rowId
          slug
          start
          url
          visibility
        }
        feedback
        feedbackOverride
        feedbackReason
        id
        rowId
      }
    }
  `),
  variables: {
    id: route.params.id,
  },
  ...(jwt
    ? {
        context: {
          // Replaces the client's fetch options, so the CSRF header and
          // cookie have to be repeated for a query sent by POST
          fetchOptions: {
            headers: {
              Authorization: `Bearer ${jwt}`,
              [CSRF_HEADER_NAME]: useCsrf().csrf,
              ...(cookie ? { cookie } : {}),
            },
          },
        },
      }
    : {}),
})

const guest = computed(() => eventQuery.data.value?.guestByRowId)
const event = computed(() => guest.value?.eventByEventId)
const address = computed(() => event.value?.addressByAddressId)
const account = computed(() => event.value?.accountByCreatedBy)
const api = await useApiData([eventQuery])
// starts from the server's time, so hydration matches, and ticks each minute
// in the browser, so a page left open shows the check-in code once its window
// opens and closes the response once its deadline passes; tests keep their
// fixed time
const now = ref(useNow().value)
if (import.meta.client && !useIsTesting())
  useIntervalFn(() => (now.value = new Date()), 60 * 1000)
// around the event the code also sits at the top, as guests need it at the
// door; an event without an end keeps it there until the next day
const CHECK_IN_LEAD_MILLISECONDS = 3 * 60 * 60 * 1000
const CHECK_IN_TRAIL_MILLISECONDS_WITHOUT_END = 24 * 60 * 60 * 1000
const isCheckInDue = computed(() => {
  if (!event.value) return false

  const start = new Date(event.value.start).getTime()
  const end = event.value.end
    ? new Date(event.value.end).getTime()
    : start + CHECK_IN_TRAIL_MILLISECONDS_WITHOUT_END
  const nowTime = now.value.getTime()

  return nowTime >= start - CHECK_IN_LEAD_MILLISECONDS && nowTime < end
})
// the deadline itself is already closed, matching the database's check
const isFeedbackClosed = computed(
  () =>
    !!event.value?.feedbackDeadline &&
    new Date(event.value.feedbackDeadline).getTime() <= now.value.getTime(),
)

// methods
const feedbackUpdating = ref<InvitationFeedback>()
const feedbackSet = async (feedback: InvitationFeedback) => {
  if (!guest.value || guest.value.feedback === feedback) return

  feedbackUpdating.value = feedback

  try {
    await update(
      guest.value.rowId,
      { feedback },
      {
        toastMessage:
          feedback === InvitationFeedback.Accepted
            ? t('feedbackStatusAccepted')
            : t('feedbackCanceled'),
      },
    )
  } finally {
    feedbackUpdating.value = undefined
  }
}
// the total of additional guests, as the api counts both the approval and the request
const companionCountTarget = ref(0)
watch(
  () => guest.value?.companionCountRequested ?? guest.value?.companionCount,
  (value) => {
    companionCountTarget.value = value ?? 0
  },
  { immediate: true },
)
const isUpdatingCompanionCount = ref<boolean>()
const companionCountSave = async (total: number) => {
  if (!guest.value) return

  isUpdatingCompanionCount.value = true

  try {
    await update(
      guest.value.rowId,
      getGuestCompanionPatch({
        companionCount: guest.value.companionCount,
        total,
      }),
    )
  } finally {
    isUpdatingCompanionCount.value = false
  }
}
const feedbackReason = ref('')
const isFeedbackReasonEditing = ref(false)
const feedbackReasonEdit = async () => {
  feedbackReason.value = guest.value?.feedbackReason ?? ''
  isFeedbackReasonEditing.value = true
  await nextTick()
  document.getElementById('feedback-reason')?.focus()
}
// the button that opened the form is gone by now, so focus goes to the one
// that replaced it
const feedbackReasonEditClose = async () => {
  isFeedbackReasonEditing.value = false
  await nextTick()
  document
    .getElementById(
      guest.value?.feedbackReason
        ? 'feedback-reason-edit'
        : 'feedback-reason-add',
    )
    ?.focus()
}
const isUpdatingFeedbackReason = ref<boolean>()
const feedbackReasonSave = async () => {
  if (!guest.value) return

  isUpdatingFeedbackReason.value = true

  try {
    // the api rejects an empty string, so clearing sends null
    if (
      await update(guest.value.rowId, {
        feedbackReason: feedbackReason.value.trim() || null,
      })
    )
      await feedbackReasonEditClose()
  } finally {
    isUpdatingFeedbackReason.value = false
  }
}
// one tap clears the note, and the toast's undo restores it in case the tap
// was a mistake
const feedbackReasonDelete = async () => {
  if (!guest.value?.feedbackReason) return

  const { feedbackReason, rowId } = guest.value

  if (!(await update(rowId, { feedbackReason: null }, { toastMessage: false })))
    return

  toast.success(t('feedbackReasonDeleted'), {
    action: {
      label: t('feedbackReasonRestore'),
      onClick: () => update(rowId, { feedbackReason }),
    },
  })
}
const { $csrfFetch } = useNuxtApp()
const downloadIcal = async () => {
  if (!event.value) return

  const fileName = `${event.value.accountByCreatedBy ? `${event.value.accountByCreatedBy.username}_` : ''}${event.value.slug}.ics`

  try {
    // `$csrfFetch` wraps `$fetch`, which resolves to the response body itself
    const ical = await $csrfFetch<string>('/api/model/event/ical', {
      body: {
        event: event.value,
        guest: guest.value,
        language: locale.value,
      },
      method: 'POST',
    })

    downloadJs(
      new Blob([ical]), // Blob necessary for charset utf-8
      fileName,
      'text/calendar',
    )
  } catch {
    alertError(t('iCalFetchError'))
  }
}
const { isFeatureEnabled } = useFeatureFlags()
const isGoogleCalendarEnabled = isFeatureEnabled('calendar-google')
const requestUrl = useRequestURL()
const googleCalendarOpen = () => {
  if (!event.value) return

  navigateTo(
    getGoogleCalendarUrl({
      description: event.value.description
        ? getTextFromHtml(event.value.description)
        : undefined,
      end: event.value.end,
      location: event.value.isInPerson
        ? [address.value?.name, getAddressText(address.value)]
            .filter(Boolean)
            .join(', ')
        : undefined,
      name: event.value.name,
      start: event.value.start,
      url: requestUrl.href,
    }),
    { external: true, open: { target: '_blank' } },
  )
}
const isTicketShareable = ref<boolean>()
const isTicketFetching = ref<boolean>()
const ticketFile = ref<File>()
onMounted(() => {
  isTicketShareable.value = !!navigator.canShare?.({
    files: [new File([], 'ticket.pdf', { type: 'application/pdf' })],
  })
})
const ticketFetch = async () => {
  if (!event.value || !guest.value || ticketFile.value) return

  isTicketFetching.value = true

  try {
    const blob = await $csrfFetch('/api/model/guest/ticket', {
      body: { guestId: guest.value.rowId, locale: locale.value },
      method: 'POST',
      responseType: 'blob',
    })

    ticketFile.value = new File([blob], `${event.value.slug}.pdf`, {
      type: 'application/pdf',
    })
  } catch (error) {
    alertError({
      error: error instanceof Error ? error : undefined,
      messageI18n: t('ticketError'),
    })
  } finally {
    isTicketFetching.value = false
  }
}
watch(isDrawerGuestQrCodeOpen, (isOpen) => {
  if (isOpen) ticketFetch()
})
// called without awaiting anything first, as iOS drops the user activation
// that navigator.share requires once an await runs
const ticketShare = async () => {
  if (!ticketFile.value) return

  try {
    await navigator.share({ files: [ticketFile.value] })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return

    alertError({
      error: error instanceof Error ? error : undefined,
      messageI18n: t('ticketShareError'),
    })
  }
}
const ticketDownload = () => {
  if (!ticketFile.value) return

  downloadJs(ticketFile.value, ticketFile.value.name, 'application/pdf')
}
const qrCodeShow = () => {
  isDrawerGuestQrCodeOpen.value = true
}
const alertErrorDetails = useAlertErrorDetails()
const update = async (
  id: string,
  guestPatch: GuestPatch,
  { toastMessage = t('success') }: { toastMessage?: string | false } = {},
) => {
  const result = await updateGuestByRowIdMutation.executeMutation({
    input: { rowId: id, guestPatch },
  })

  if (result.error) {
    alertErrorDetails({
      errors: [result.error],
      postgresErrorMap: {
        postgresVTFDP: t('feedbackClosed'),
        postgresVTGCM: t('companionErrorSeats'),
      },
    })
    return false
  }

  if (!getResultData(result)) return false

  if (toastMessage) toast.success(toastMessage)
  return true
}

// computations
const eventDescriptionHtml = computed(() => {
  if (!event.value?.description) return

  return sanitize(event.value.description, { ADD_ATTR: ['target'] })
})
const isCompanionCountChanged = computed(
  () =>
    !!guest.value &&
    companionCountTarget.value !==
      (guest.value.companionCountRequested ?? guest.value.companionCount),
)
const companionCountSaveLabel = computed(() => {
  if (!guest.value) return ''

  if (companionCountTarget.value > guest.value.companionCount)
    return t('companionRequestSubmit', { count: companionCountTarget.value })

  if (companionCountTarget.value === guest.value.companionCount)
    return t('companionRequestWithdraw')

  return t('companionCountLower', companionCountTarget.value)
})
const feedbackEffective = computed(() =>
  guest.value ? getGuestFeedback(guest.value) : null,
)
const isFeedbackOverride = computed(() => !!guest.value?.feedbackOverride)
// the guest cannot change the organizer's override, so answering would not count
const isFeedbackLocked = computed(
  () =>
    isFeedbackClosed.value ||
    isFeedbackOverride.value ||
    !!feedbackUpdating.value,
)
const feedbackStatusText = computed(() => {
  if (isFeedbackOverride.value)
    return feedbackEffective.value === InvitationFeedback.Accepted
      ? t('feedbackOverrideAccepted', { name: organizerName.value })
      : t('feedbackOverrideCanceled', { name: organizerName.value })

  if (feedbackEffective.value === InvitationFeedback.Accepted)
    return t('feedbackStatusAccepted')

  if (feedbackEffective.value === InvitationFeedback.Canceled)
    return t('feedbackStatusCanceled')

  return undefined
})
const organizerStatusText = computed(() => {
  const name = contactName.value

  if (feedbackEffective.value === InvitationFeedback.Accepted)
    return isFeedbackOverride.value
      ? t('invitationAcceptedOverrideAdmin', { name })
      : t('invitationAcceptedAdmin', { name })

  if (feedbackEffective.value === InvitationFeedback.Canceled)
    return isFeedbackOverride.value
      ? t('invitationCanceledOverrideAdmin', { name })
      : t('invitationCanceledAdmin', { name })

  return t('invitationPendingAdmin', { name })
})
const isAttending = computed(
  () =>
    !isOrganizerPreview.value &&
    feedbackEffective.value === InvitationFeedback.Accepted,
)
const contact = computed(() => guest.value?.contactByContactId)
const contactAccount = computed(() => contact.value?.accountByAccountId)
// only once the guest said yes, so nothing competes with the answer itself
const isClaimCardShown = computed(
  () =>
    !store.signedInAccountId &&
    feedbackEffective.value === InvitationFeedback.Accepted,
)
const contactName = computed(() =>
  contact.value
    ? getContactName({ account: contactAccount.value, contact: contact.value })
    : undefined,
)
const organizerName = computed(
  () => account.value?.displayName || account.value?.username,
)
const isOrganizerPreview = computed(
  () =>
    account.value?.rowId === store.signedInAccountId &&
    guest.value?.contactByContactId?.accountByAccountId?.rowId !==
      store.signedInAccountId,
)

// page
const description = computed(() =>
  event.value?.description
    ? getStringTruncated({
        string: getTextFromHtml(event.value.description),
        limit: 200,
        isLastWordIncluded: true,
      })
    : undefined,
)
useAppErrorWatch(() => {
  if (api.value.isFetching && !event.value) return
  if (!guest.value) {
    return {
      data: { vibetype: t('errorGuestMissing') },
      message: 'Guest unavailable',
      status: 404,
    }
  }
  if (!event.value) {
    return {
      data: { vibetype: t('errorEventMissing') },
      message: 'Event unavailable',
      status: 404,
    }
  }
})
const title = computed(() => {
  if (api.value.isFetching && !event.value) return t('globalLoading')
  return event.value?.name
})
useHeadDefault({
  description,
  title,
})
defineEventOgImage({ alt: t('ogImageAlt'), event: event.value })
</script>

<i18n lang="yaml">
de:
  calendarAdd: Zum Kalender hinzufügen
  companionCount: '0 | +1 | +{count}'
  companionCountApproved: '+{count} bestätigt'
  companionCountLower: 'Ohne weitere Gäste kommen | Auf +1 reduzieren | Auf +{count} reduzieren'
  companionCountRequested: '+{count} angefragt, wartet auf {name}'
  companionDecrease: Ein weiterer Gast weniger
  companionDescription: '{name} muss weitere Gäste erst bestätigen.'
  companionErrorSeats: Es sind nicht genug Plätze frei, um weitere Gäste zuzusagen.
  companionIncrease: Ein weiterer Gast mehr
  companionRequestSubmit: '+{count} anfragen'
  companionRequestWithdraw: Anfrage zurückziehen
  companionTitle: Weitere Gäste
  errorAccountMissing: Dieses Konto existiert nicht. Es wurde möglicherweise gelöscht oder der Nutzername hat sich geändert.
  errorEventMissing: Diese Veranstaltung ist nicht verfügbar. Wenn Dir jemand einen Link geschickt hat, frage nach einem neuen.
  errorGuestMissing: Diese Einladung ist nicht verfügbar. Wenn Dir jemand einen Link geschickt hat, frage nach einem neuen.
  feedbackCanceled: Du hast abgesagt.
  feedbackClosed: Die Rückmeldefrist ist abgelaufen.
  feedbackDeadline: Rückmeldung vor {date}
  feedbackDeadlineChange: Du kannst Deine Antwort vor {date} ändern.
  feedbackOverrideAccepted: '{name} hat Dich als dabei eingetragen. Frag {name}, wenn sich daran etwas ändert.'
  feedbackOverrideCanceled: '{name} hat Dich als abgesagt eingetragen. Frag {name}, wenn sich daran etwas ändert.'
  feedbackReasonAdd: Notiz für {name} hinzufügen
  feedbackReasonCancel: Abbrechen
  feedbackReasonDelete: Notiz löschen
  feedbackReasonDeleted: Deine Notiz wurde gelöscht.
  feedbackReasonEdit: Notiz bearbeiten
  feedbackReasonLabel: Notiz für {name}
  feedbackReasonLength: '{count}/{maximum}'
  feedbackReasonRestore: Rückgängig
  feedbackReasonSave: Notiz speichern
  feedbackReasonTitle: Deine Notiz für {name}
  feedbackStatusAccepted: Du bist dabei.
  feedbackStatusCanceled: Du bist nicht dabei.
  googleCalendarAdd: Zu Google Kalender hinzufügen
  greeting: Hey!
  greetingDescription: Du wurdest zu folgender Veranstaltung eingeladen.
  greetingName: Hey {name}!
  hintQrCode: Zeig diesen Code am Einlass. Speichere das Ticket, falls Du dort offline bist.
  iCalDownload: Als Kalenderdatei herunterladen
  # iCalHint: Die heruntergeladene Datei kann dann mit deiner Kalender-Anwendung geöffnet werden.
  iCalFetchError: Die Kalenderdatei konnte nicht erstellt werden.
  invitationAccept: Einladung annehmen
  invitationAcceptedAdmin: '{name} hat zugesagt.'
  invitationAcceptedOverrideAdmin: Du hast {name} als dabei eingetragen.
  invitationCancel: Einladung ablehnen
  invitationCanceledAdmin: '{name} hat abgesagt.'
  invitationCanceledOverrideAdmin: Du hast {name} als abgesagt eingetragen.
  invitationPendingAdmin: '{name} hat noch nicht geantwortet.'
  invitationViewFor: 'Du siehst die Einladung für {name}. Damit es einfach bleibt, ist keine Anmeldung nötig: Alle mit dem Link oder der ID können sie öffnen und beantworten.'
  ogImageAlt: Das Vorschaubild für die Veranstaltung.
  qrCode: Check-in-Code
  qrCodeShow: Check-in-Code anzeigen
  report: Veranstaltung melden
  responseAccept: Zusagen
  responseDecline: Absagen
  responseTitle: Deine Antwort
  success: Gespeichert.
  ticketDescription: Zeig ihn am Einlass.
  ticketDownload: Ticket herunterladen (PDF)
  ticketError: Das Ticket konnte nicht erstellt werden.
  ticketShare: Ticket speichern oder senden
  ticketShareError: Das Ticket konnte nicht gespeichert oder gesendet werden.
  ticketTitle: Dein Ticket
en:
  calendarAdd: Add to calendar
  companionCount: '0 | +1 | +{count}'
  companionCountApproved: '+{count} approved'
  companionCountLower: 'Come without additional guests | Lower to +1 | Lower to +{count}'
  companionCountRequested: '+{count} requested, waiting for {name}'
  companionDecrease: One additional guest fewer
  companionDescription: '{name} approves additional guests before they can come.'
  companionErrorSeats: Not enough seats are left to approve additional guests.
  companionIncrease: One additional guest more
  companionRequestSubmit: 'Request +{count}'
  companionRequestWithdraw: Withdraw request
  companionTitle: Additional guests
  errorAccountMissing: This account doesn't exist. It may have been deleted, or the username changed.
  errorEventMissing: This event isn't available. If someone sent you a link, ask them for a new one.
  errorGuestMissing: This invitation isn't available. If someone sent you a link, ask them for a new one.
  feedbackCanceled: You declined.
  feedbackClosed: The RSVP deadline has passed.
  feedbackDeadline: Respond before {date}
  feedbackDeadlineChange: You can change your answer before {date}.
  feedbackOverrideAccepted: '{name} marked you as going. Ask {name} if that changes.'
  feedbackOverrideCanceled: '{name} marked you as not going. Ask {name} if that changes.'
  feedbackReasonAdd: Add a note for {name}
  feedbackReasonCancel: Cancel
  feedbackReasonDelete: Delete note
  feedbackReasonDeleted: Your note was deleted.
  feedbackReasonEdit: Edit note
  feedbackReasonLabel: Note for {name}
  feedbackReasonLength: '{count}/{maximum}'
  feedbackReasonRestore: Undo
  feedbackReasonSave: Save note
  feedbackReasonTitle: Your note for {name}
  feedbackStatusAccepted: "You're going."
  feedbackStatusCanceled: "You're not going."
  googleCalendarAdd: Add to Google Calendar
  greeting: Hey!
  greetingDescription: "You've been invited to the following event."
  greetingName: Hey {name}!
  hintQrCode: Show this code at the entrance. Save the ticket in case you're offline there.
  iCalDownload: Download calendar file
  # iCalHint: You can open the downloaded file in your calendar app.
  iCalFetchError: The calendar file could not be created.
  invitationAccept: Accept invitation
  invitationAcceptedAdmin: '{name} accepted.'
  invitationAcceptedOverrideAdmin: You marked {name} as going.
  invitationCancel: Decline invitation
  invitationCanceledAdmin: '{name} declined.'
  invitationCanceledOverrideAdmin: You marked {name} as not going.
  invitationPendingAdmin: '{name} has not responded yet.'
  invitationViewFor: "You're viewing the invitation for {name}. To keep it simple, no sign-in is needed: anyone with the link or ID can open and answer it."
  ogImageAlt: The event's preview image.
  qrCode: Check-in code
  qrCodeShow: Show check-in code
  report: Report event
  responseAccept: Accept
  responseDecline: Decline
  responseTitle: Your response
  success: Saved.
  ticketDescription: Show it at the entrance.
  ticketDownload: Download ticket (PDF)
  ticketError: The ticket could not be created.
  ticketShare: Save or send ticket
  ticketShareError: The ticket could not be saved or sent.
  ticketTitle: Your ticket
</i18n>
