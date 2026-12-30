<script setup lang="ts">
import {
  getEmailDateTimeFormatter,
  hasSameUtcOffset,
} from '#shared/utils/dateTime'
import AppButton from './components/base/AppButton.vue'
import AppText from './components/base/AppText.vue'
import AppFooter from './components/AppFooter.vue'
import Email from './components/Email.vue'

const {
  emailAddress,
  eventAuthorDisplayName = undefined,
  eventAuthorProfileHref,
  eventAuthorProfilePictureSrc,
  eventAuthorUsername,
  eventLink,
  eventName,
  eventDescription = undefined,
  eventEnd = undefined,
  eventStart,
  eventTimeZone,
  locale,
  timeZone = undefined,
} = defineProps<{
  emailAddress: string
  // still sent, no longer shown
  eventAttendanceType: string
  eventAuthorDisplayName?: string
  eventAuthorProfileHref: string
  eventAuthorProfilePictureSrc: string
  eventAuthorUsername: string
  eventLink: string
  eventName: string
  eventDescription?: string
  eventEnd?: string
  eventStart: string
  eventTimeZone: string
  // still sent, no longer shown
  eventVisibility: string
  locale: AppLocale
  timeZone?: string
}>()

const eventAuthorName = eventAuthorDisplayName || eventAuthorUsername

const dateTimeFormatter = getEmailDateTimeFormatter(locale, eventTimeZone)
// the contact's time zone is mentioned only where its offset differs from the event's
const dateTimeFormatterContact =
  timeZone && !hasSameUtcOffset(eventTimeZone, timeZone, new Date(eventStart))
    ? getEmailDateTimeFormatter(locale, timeZone)
    : undefined
const getDateTime = (dateTime: string) =>
  dateTimeFormatter.format(new Date(dateTime)) +
  (dateTimeFormatterContact
    ? ` (${dateTimeFormatterContact.format(new Date(dateTime))})`
    : '')

const locales = {
  de: {
    button: 'Zu- oder absagen',
    eventEnd: (eventEnd: string) => `Bis ${getDateTime(eventEnd)}`,
    invitedBy: (eventAuthorName: string) =>
      `${eventAuthorName} hat Dich eingeladen.`,
    profilePicture: 'Profilbild',
    reason: (eventAuthorName: string) =>
      `${eventAuthorName} hat Deine E-Mail-Adresse eingegeben, um Dich einzuladen. Vibetype verschickt Einladungen für Veranstaltende.`,
    title: (eventName: string) => `Einladung: ${eventName}`,
  },
  en: {
    button: 'Accept or decline',
    eventEnd: (eventEnd: string) => `Until ${getDateTime(eventEnd)}`,
    invitedBy: (eventAuthorName: string) => `${eventAuthorName} invited you.`,
    profilePicture: 'Profile picture',
    reason: (eventAuthorName: string) =>
      `${eventAuthorName} entered your email address to invite you. Vibetype sends invitations for hosts.`,
    title: (eventName: string) => `Invitation: ${eventName}`,
  },
}
const t = locales[locale]
</script>

<template>
  <Email :locale :title="t.title(eventName)">
    <ESection>
      <ERow>
        <EColumn>
          <AppText variant="title">
            {{ eventName }}
          </AppText>
          <AppText variant="lead">
            {{ getDateTime(eventStart) }}
            <template v-if="eventEnd">
              <br />
              {{ t.eventEnd(eventEnd) }}
            </template>
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <ESection style="padding-top: 16px">
      <ERow>
        <EColumn style="width: 52px">
          <ELink :href="eventAuthorProfileHref">
            <EImg
              :alt="t.profilePicture"
              height="40"
              :src="eventAuthorProfilePictureSrc"
              style="border-radius: 9999px"
              width="40"
            />
          </ELink>
        </EColumn>
        <EColumn style="vertical-align: middle">
          <AppText style="margin: 0">
            {{ t.invitedBy(eventAuthorName) }}
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <ESection>
      <ERow>
        <EColumn>
          <AppText v-if="eventDescription">
            {{ eventDescription }}
          </AppText>
          <AppText style="margin-top: 24px">
            <AppButton :href="eventLink">
              {{ t.button }}
            </AppButton>
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <AppFooter :email-address has-unsubscribe :locale>
      {{ t.reason(eventAuthorName) }}
    </AppFooter>
  </Email>
</template>
