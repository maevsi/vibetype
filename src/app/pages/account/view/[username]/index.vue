<template>
  <Loader :api is-page>
    <AppError
      v-if="!account"
      :error="{ data: { vibetype: t('errorAccountMissing') }, status: 404 }"
    />
    <template v-else>
      <!-- the username below is the page's heading -->
      <LayoutTopBar />
      <LayoutPage>
        <div class="flex flex-col gap-4">
          <div
            class="relative flex flex-col items-center gap-4 rounded-large bg-surface-raised p-6"
          >
            <div v-if="isOwnProfile" class="absolute top-4 right-4 flex gap-2">
              <AppButton
                :aria-label="t('settings')"
                class="size-11 justify-center rounded-full bg-surface hover:bg-line"
                size="none"
                :to="localePath({ name: 'session-edit' })"
                variant="ghost"
              >
                <AppIconSettings class="size-5" />
              </AppButton>
            </div>
            <template v-else>
              <div
                v-if="store.signedInAccountId"
                class="absolute top-4 right-4 flex justify-center"
              >
                <AppDropdown>
                  <AppDropdownItem
                    variant="destructive"
                    @select="isBlockDrawerOpen = true"
                  >
                    {{ t('blockAccount') }}
                  </AppDropdownItem>
                  <template #trigger>
                    <span
                      class="flex size-11 items-center justify-center rounded-full bg-surface hover:bg-line"
                    >
                      <AppIconMoreVertical />
                    </span>
                  </template>
                </AppDropdown>
                <AccountBlockDrawer
                  v-model:open="isBlockDrawerOpen"
                  :blocked-account-id="account.rowId"
                  :blocked-username="route.params.username"
                  :blocking-account-id="store.signedInAccountId"
                />
              </div>
            </template>
            <!-- TODO: pass in data to make subcomponent api requests unnecessary -->
            <AccountProfilePicture
              :account-id="account.rowId"
              class="size-32 rounded-large"
              height="128"
              width="128"
            />
            <h1 class="text-center text-heading-medium text-balance">
              {{
                accountDisplayName ||
                t('username', { username: route.params.username })
              }}
            </h1>
            <span
              v-if="accountDisplayName"
              class="-mt-2 text-center text-body text-fg-2"
            >
              {{ t('username', { username: route.params.username }) }}
            </span>
          </div>
          <!-- the stat cards only fill the row once friends exist, before that the event list below covers the same -->
          <AppFeature feature="friends">
            <div
              class="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4"
            >
              <!-- no friendship count exists in the API yet, so the count is omitted and the avatars are the same placeholders as before -->
              <AppCard
                class="flex h-full flex-col items-center gap-1 p-5"
                data-testid="friends-card"
              >
                <div class="relative mb-3 h-16 w-20">
                  <AccountProfilePicture
                    v-for="(avatar, index) in previewStyles"
                    :key="index"
                    account-id="d3d7f2d0-bbf5-46aa-84ba-82ccf3c6af6b"
                    class="absolute size-10 rounded-medium border-2 border-surface-raised"
                    height="40"
                    :style="avatar"
                    width="40"
                  />
                </div>
                <span class="text-body-small text-link">
                  {{ t('friends') }}
                </span>
              </AppCard>
              <AppCard
                class="relative flex flex-col items-center gap-1 p-5 has-focus-visible:focus-ring"
                data-testid="events-card"
              >
                <div class="mb-3 flex h-16 items-center justify-center">
                  <AppIconToday class="size-10 text-fg-2" />
                </div>
                <span class="text-heading-large">
                  {{ account.eventsByCreatedBy.totalCount }}
                </span>
                <AppButton
                  :aria-label="t('events')"
                  class="focus-visible:ring-0"
                  size="none"
                  :to="
                    localePath({
                      name: 'event-view-username',
                      params: { username: route.params.username },
                    })
                  "
                  variant="ghost"
                >
                  <!-- the overlay stretches the link over the whole card -->
                  <span class="absolute inset-0 z-10" />
                  <span class="text-body-small text-link">
                    {{ t('events') }}
                  </span>
                </AppButton>
              </AppCard>
            </div>
          </AppFeature>
          <AppFeature feature="friends">
            <AppButton
              v-if="store.signedInUsername !== route.params.username"
              :aria-label="t('friendAdd')"
              disabled
              variant="secondary"
            >
              {{ t('friendAdd') }}
            </AppButton>
          </AppFeature>
          <div
            v-if="isOwnProfile"
            class="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-4"
          >
            <AppCard
              class="relative flex flex-col items-center gap-1 p-5 has-focus-visible:focus-ring"
              data-testid="contacts-card"
            >
              <!-- a few of the own contacts make the card recognizable, the icon invites to start without any -->
              <div
                v-if="contacts?.length"
                aria-hidden="true"
                class="relative mb-3 h-16 w-20"
              >
                <ContactAvatar
                  v-for="(contact, index) in contacts"
                  :key="contact.rowId"
                  class="absolute size-10 rounded-medium border-2 border-surface-raised"
                  :email-address="contact.emailAddresses?.[0]"
                  :email-address-hash="contact.emailAddressHash"
                  size="40"
                  :style="previewStyles[index]"
                />
              </div>
              <div v-else class="mb-3 flex h-16 items-center justify-center">
                <AppIconContacts class="size-10 text-fg-2" />
              </div>
              <span v-if="contactCount" class="text-heading-large">
                {{ contactCount }}
              </span>
              <AppButton
                :aria-label="t('contactBook')"
                class="focus-visible:ring-0"
                size="none"
                :to="localePath({ name: 'contact' })"
                variant="ghost"
              >
                <!-- the overlay stretches the link over the whole card -->
                <span class="absolute inset-0 z-10" />
                <span class="text-body-small text-link">
                  {{ t('contactBook') }}
                </span>
              </AppButton>
            </AppCard>
            <AppCard
              class="relative flex flex-col items-center gap-1 p-5 has-focus-visible:focus-ring"
              data-testid="files-card"
            >
              <div
                v-if="uploads?.length"
                aria-hidden="true"
                class="relative mb-3 h-16 w-20"
              >
                <img
                  v-for="(upload, index) in uploads"
                  :key="upload.rowId"
                  alt=""
                  class="absolute size-10 rounded-medium border-2 border-surface-raised object-cover"
                  height="40"
                  loading="lazy"
                  :src="TUSD_FILES_URL + upload.storageKey"
                  :style="previewStyles[index]"
                  width="40"
                />
              </div>
              <div v-else class="mb-3 flex h-16 items-center justify-center">
                <AppIconFolder class="size-10 text-fg-2" />
              </div>
              <span v-if="uploadCount" class="text-heading-large">
                {{ uploadCount }}
              </span>
              <AppButton
                :aria-label="t('files')"
                class="focus-visible:ring-0"
                size="none"
                :to="localePath({ name: 'upload' })"
                variant="ghost"
              >
                <!-- the overlay stretches the link over the whole card -->
                <span class="absolute inset-0 z-10" />
                <span class="text-body-small text-link">
                  {{ t('files') }}
                </span>
              </AppButton>
            </AppCard>
          </div>
          <div v-if="accountDescription" class="flex flex-col gap-2 p-1.5">
            <h2 class="text-title3 text-balance">
              {{ t('about') }}
            </h2>
            <span class="text-body">
              {{ accountDescription }}
            </span>
          </div>
          <!-- with friends on, the events card above links to the same list -->
          <div
            v-if="events?.length && !isFeatureEnabled('friends').value"
            class="flex flex-col gap-3 py-1.5"
          >
            <div class="flex items-center justify-between pl-2">
              <h2 class="text-title3 text-balance">
                {{ t('events') }}
              </h2>
              <AppLink
                v-if="account.eventsByCreatedBy.totalCount > 3"
                class="text-body-small hover:text-link-hover"
                :to="
                  localePath({
                    name: 'event-view-username',
                    params: { username: route.params.username },
                  })
                "
              >
                {{ t('eventMore') }}
              </AppLink>
            </div>
            <EventCard v-for="event in events" :key="event.rowId" :event />
          </div>
          <div class="flex flex-col gap-3">
            <h2 class="px-2 text-title3 text-balance">
              {{ t('achievements') }}
            </h2>
            <div
              class="flex justify-between rounded-large bg-surface-raised px-6 py-2"
            >
              <div
                v-if="hasEarlyBirdAchievement || hasMeetTheTeamAchievement"
                class="flex gap-2 text-center"
              >
                <div
                  v-if="hasEarlyBirdAchievement"
                  class="flex flex-1 flex-col items-center gap-2 py-2"
                >
                  <AppIconEarlyBird class="text-fg-2" />
                  <span class="text-caption font-bold">
                    {{ t('achievementEarlyBird') }}
                  </span>
                </div>
                <div
                  v-if="hasMeetTheTeamAchievement"
                  class="flex flex-1 flex-col items-center gap-2 py-2"
                >
                  <AppIconHandshake class="text-fg-2" />
                  <span class="text-caption font-bold">
                    {{ t('achievementMeetTheTeam') }}
                  </span>
                </div>
              </div>
              <span
                v-else
                class="flex-1 px-6 py-2 text-center text-caption font-bold"
              >
                {{ t('achievementsNone') }}
              </span>
            </div>
          </div>
          <div v-if="accountImprintUrl" class="flex flex-col gap-2 p-1.5">
            <h2 class="text-title3 text-balance">
              {{ t('imprint') }}
            </h2>
            <span class="text-body">
              <AppLink :to="accountImprintUrl">
                {{ accountImprintUrl }}
              </AppLink>
            </span>
          </div>
        </div>
      </LayoutPage>
    </template>
  </Loader>
</template>

<script setup lang="ts">
import { AchievementType } from '~~/gql/generated/graphcache'
import { graphql } from '~~/gql/generated'

const queryAccount = graphql(`
  query Account($username: String!) {
    accountByUsername(username: $username) {
      achievementsByAccountId(first: 5) {
        nodes {
          achievement
          id
          rowId
        }
      }
      description
      displayName
      isDiscoverable
      profilePictureByAccountId {
        id
        rowId
        uploadByUploadId {
          id
          rowId
          storageKey
        }
      }
      eventsByCreatedBy(first: 3, orderBy: START_DESC) {
        nodes {
          eventCategoryMappingsByEventId(first: 1, orderBy: PRIMARY_KEY_ASC) {
            nodes {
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
          guestsByEventId(condition: { isOwn: true }, first: 1) {
            nodes {
              feedback
              id
              rowId
            }
          }
          id
          name
          rowId
          slug
          start
          timeZone
        }
        totalCount
      }
      id
      imprintUrl
      rowId
    }
  }
`)

const queryAccountPreview = graphql(`
  query AccountPreview($createdBy: UUID!) {
    allContacts(
      condition: { createdBy: $createdBy }
      first: 3
      orderBy: [PRIMARY_KEY_ASC]
    ) {
      nodes {
        emailAddresses
        emailAddressHash
        id
        rowId
      }
      totalCount
    }
    allUploads(condition: { createdBy: $createdBy }, first: 3) {
      nodes {
        id
        rowId
        storageKey
      }
      totalCount
    }
  }
`)

// page
const store = useStore()
const route = useRoute()
const isOwnProfile = computed(
  () => store.signedInUsername === route.params.username,
)
const { t } = useI18n()
const { isFeatureEnabled } = useFeatureFlags()
const title = computed(() =>
  isOwnProfile.value ? t('myProfile') : t('profile'),
)

// api data
const query = useApiQuery({
  query: queryAccount,
  variables: {
    username: route.params.username,
  },
})
// only the own contacts and files are readable, so others' profiles skip their previews
const previewQuery = useApiQuery({
  pause: computed(() => !isOwnProfile.value || !store.signedInAccountId),
  query: queryAccountPreview,
  variables: computed(() => ({ createdBy: store.signedInAccountId ?? '' })),
})
const api = await useApiData([query, previewQuery])
const account = computed(() => query.data.value?.accountByUsername)
const contacts = computed(() => previewQuery.data.value?.allContacts?.nodes)
const contactCount = computed(
  () => previewQuery.data.value?.allContacts?.totalCount,
)
// failed uploads have no file to show
const uploads = computed(() =>
  previewQuery.data.value?.allUploads?.nodes.filter(
    (upload) => upload.storageKey,
  ),
)
const uploadCount = computed(
  () => previewQuery.data.value?.allUploads?.totalCount,
)
const accountDisplayName = computed(() => account.value?.displayName?.trim())
const accountDescription = computed(() => account.value?.description?.trim())
const accountImprintUrl = computed(() => account.value?.imprintUrl?.trim())
const achievements = computed(
  () => account.value?.achievementsByAccountId.nodes,
)
const hasEarlyBirdAchievement = computed(() =>
  Boolean(
    achievements.value?.some(
      (achievement) => achievement.achievement === AchievementType.EarlyBird,
    ),
  ),
)
const hasMeetTheTeamAchievement = computed(() =>
  Boolean(
    achievements.value?.some(
      (achievement) => achievement.achievement === AchievementType.MeetTheTeam,
    ),
  ),
)
const events = computed(() =>
  account.value?.eventsByCreatedBy.nodes.map((event) => ({
    ...event,
    accountByCreatedBy: { ...account.value, username: route.params.username },
  })),
)
const hasProfileContent = computed(() =>
  Boolean(
    accountDescription.value ||
    accountImprintUrl.value ||
    events.value?.length ||
    hasEarlyBirdAchievement.value ||
    hasMeetTheTeamAchievement.value,
  ),
)

// page (post-fetch)
const TUSD_FILES_URL = useTusdFilesUrl()
const accountProfilePictureUrl = computed(() => {
  const storageKey =
    account.value?.profilePictureByAccountId?.uploadByUploadId?.storageKey

  return storageKey ? TUSD_FILES_URL + storageKey : undefined
})
const { siteUrlTyped: siteUrl } = useSiteUrl()
useHeadDefault({
  description: accountDescription,
  ogType: 'profile',
  profileUsername: route.params.username,
  // the profile stays reachable by its URL, but search engines only list the accounts that opted in
  robots: computed(() =>
    hasProfileContent.value && account.value?.isDiscoverable
      ? undefined
      : { noindex: true },
  ),
  title,
})
definePerson({
  description: accountDescription,
  image: accountProfilePictureUrl,
  name: accountDisplayName.value || route.params.username,
  url: `https://${siteUrl.host}${route.fullPath}`,
})
defineOgImage(
  'Person.takumi',
  {
    description: accountDescription,
    displayName: accountDisplayName,
    image: accountProfilePictureUrl,
    username: route.params.username,
  },
  {
    alt: t('ogImageAlt'),
  },
)

// template
const localePath = useLocalePath()
const isBlockDrawerOpen = ref<boolean>()
const previewStyles = [
  { left: '10px', top: '0px', transform: 'rotate(-8deg)' },
  { left: '28px', top: '5px', transform: 'rotate(5deg)' },
  { left: '0px', top: '24px', transform: 'rotate(12deg)' },
]
</script>

<i18n lang="yaml">
de:
  about: Über
  achievementEarlyBird: Early Bird
  achievementMeetTheTeam: Triff das Team
  achievements: Errungenschaften
  achievementsNone: Noch keine freigeschaltet
  blockAccount: Konto blockieren
  contactBook: Kontaktbuch
  errorAccountMissing: Dieses Konto existiert nicht. Es wurde möglicherweise gelöscht oder der Nutzername hat sich geändert.
  eventMore: Alle ansehen
  events: Veranstaltungen
  files: Dateien
  friendAdd: Freundschaftsanfrage senden
  friends: Freundschaften
  imprint: Impressum
  myProfile: Mein Profil
  ogImageAlt: Das Profilbild des Kontos.
  profile: Profil
  settings: Einstellungen
  username: "{'@'}{username}"
en:
  about: About
  achievementEarlyBird: Early bird
  achievementMeetTheTeam: Meet the team
  achievements: Achievements
  achievementsNone: None unlocked yet
  blockAccount: Block Account
  contactBook: Contact Book
  errorAccountMissing: This account doesn't exist. It may have been deleted, or the username changed.
  eventMore: See all
  events: Events
  files: Files
  friendAdd: Send friend request
  friends: Friends
  imprint: Imprint
  myProfile: My Profile
  ogImageAlt: The account's profile picture.
  profile: Profile
  settings: Settings
  username: "{'@'}{username}"
</i18n>
