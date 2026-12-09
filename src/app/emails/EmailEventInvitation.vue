<script setup lang="ts">
import {
  getDuration,
  getEmailDateTimeFormatter,
  hasSameUtcOffset,
} from '#shared/utils/dateTime'
import AppButton from './components/base/AppButton.vue'
import AppText from './components/base/AppText.vue'
import AppFooter from './components/AppFooter.vue'
import Email from './components/Email.vue'

const {
  emailAddress,
  eventAttendanceType,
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
  eventVisibility,
  locale,
  timeZone = undefined,
} = defineProps<{
  emailAddress: string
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
const getStart = (eventStart: string) =>
  dateTimeFormatter.format(new Date(eventStart)) +
  (dateTimeFormatterContact
    ? ` (${dateTimeFormatterContact.format(new Date(eventStart))})`
    : '')
const durationFormatter = new Intl.DurationFormat(locale, {
  style: 'long',
})

const locales = {
  de: {
    button: 'Zu- oder absagen',
    createdBy: 'Erstellt von',
    eventAttendanceType: (eventAttendanceType: string) =>
      `Teilnahme: ${eventAttendanceType}`,
    eventDescriptionTitle: 'Details',
    eventDuration: ({
      eventEnd,
      eventStart,
    }: {
      eventEnd: string
      eventStart: string
    }) =>
      `Dauer: ${durationFormatter.format(
        getDuration(new Date(eventStart), new Date(eventEnd)),
      )}`,
    eventShow: 'Veranstaltung anzeigen',
    eventStart: (eventStart: string) => `Beginn: ${getStart(eventStart)}`,
    eventVisibility: (eventVisibility: string) =>
      `Dies ist eine ${eventVisibility} Veranstaltung.`,
    header: (eventAuthorUsername: string) =>
      `${eventAuthorUsername} hat dich eingeladen!`,
    profilePicture: 'Profilbild',
    title: (eventName: string) => `Einladung: ${eventName}`,
  },
  en: {
    button: 'Accept or decline',
    createdBy: 'Created by',
    eventAttendanceType: (eventAttendanceType: string) =>
      `Attendance: ${eventAttendanceType}`,
    eventDescriptionTitle: 'Details',
    eventDuration: ({
      eventEnd,
      eventStart,
    }: {
      eventEnd: string
      eventStart: string
    }) =>
      `Duration: ${durationFormatter.format(
        getDuration(new Date(eventStart), new Date(eventEnd)),
      )}`,
    eventShow: 'Show event',
    eventStart: (eventStart: string) => `Start: ${getStart(eventStart)}`,
    eventVisibility: (eventVisibility: string) =>
      `This is ${eventVisibility} event.`,
    header: (eventAuthorUsername: string) =>
      `${eventAuthorUsername} invited you!`,
    profilePicture: 'Profile picture',
    title: (eventName: string) => `Invitation: ${eventName}`,
  },
}
const t = locales[locale]
</script>

<template>
  <Email :locale :title="t.title(eventName)">
    <ESection style="padding-top: 30px">
      <ERow style="width: 45%">
        <EColumn>
          <AppText
            style="
              font-weight: 700;
              line-height: 54px;
              font-size: 36px;
              text-align: center;
            "
          >
            {{ t.header(eventAuthorName) }}
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <ESection>
      <ERow>
        <EColumn>
          <AppText
            style="
              line-height: 30px;
              padding-bottom: 0;
              font-size: 24px;
              font-weight: 700;
            "
          >
            {{ eventName }}
          </AppText>
          <AppText>
            {{ t.eventStart(eventStart) }}
            <template v-if="eventEnd">
              <br />
              {{ t.eventDuration({ eventStart, eventEnd }) }}
            </template>
            <template v-if="eventAttendanceType">
              <br />
              {{ t.eventAttendanceType(eventAttendanceType) }}
            </template>
            <br />
            {{ t.eventVisibility(eventVisibility) }}
          </AppText>
          <AppText
            style="
              margin: 0;
              margin-top: 32px;
              margin-bottom: 32px;
              text-align: center;
            "
          >
            <AppButton :href="eventLink">
              {{ t.button }}
            </AppButton>
          </AppText>
          <template v-if="eventDescription">
            <AppText font-weight="700">
              {{ t.eventDescriptionTitle }}
            </AppText>
            <AppText>
              {{ eventDescription }}
              <br />
              <ELink
                class="link"
                :href="eventLink"
                style="color: #117a23; text-decoration: underline"
              >
                {{ t.eventShow }}
              </ELink>
            </AppText>
          </template>
        </EColumn>
      </ERow>
    </ESection>
    <ESection style="padding-top: 20px">
      <ERow>
        <EColumn width="12%">
          <ELink :href="eventAuthorProfileHref">
            <EImg
              :alt="t.profilePicture"
              height="50"
              :src="eventAuthorProfilePictureSrc"
              width="50"
            />
          </ELink>
        </EColumn>
        <EColumn style="vertical-align: middle" width="88%">
          <AppText style="line-height: 20px; margin: 0">
            <span style="font-style: italic">{{ t.createdBy }}</span>
            <br />
            {{ eventAuthorName }}
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <AppFooter :email-address :locale />
  </Email>
</template>
