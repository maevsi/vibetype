<script setup lang="ts">
import AppButton from './components/base/AppButton.vue'
import AppText from './components/base/AppText.vue'
import AppAuthor from './components/AppAuthor.vue'
import AppFooter from './components/AppFooter.vue'
import Email from './components/Email.vue'

const { emailAddress, friendshipLink, locale, senderUsername } = defineProps<{
  emailAddress: string
  friendshipLink: string
  locale: AppLocale
  senderUsername: string
}>()

const locales = {
  de: {
    button: 'Profil ansehen',
    header: 'Neue Freundschaft',
    paragraph1: (siteName: string, username: string) =>
      `${username} hat deine Freundschaftsanfrage auf ${siteName} angenommen.`,
    paragraph2: 'Schau dir das Profil deines neuen Freundes an.',
    siteName: 'Vibetype'.toUpperCase(),
    title: 'Freundschaftsanfrage angenommen',
  },
  en: {
    button: 'View profile',
    header: 'New friendship',
    paragraph1: (siteName: string, username: string) =>
      `${username} accepted your friend request on ${siteName}.`,
    paragraph2: "Have a look at your new friend's profile.",
    siteName: 'Vibetype'.toUpperCase(),
    title: 'Friend request accepted',
  },
}
const t = locales[locale]
</script>

<template>
  <Email :locale :title="t.title">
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
            {{ t.header }}
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <ESection>
      <ERow>
        <EColumn>
          <AppText>
            {{ t.paragraph1(t.siteName, senderUsername) }}
          </AppText>
          <AppText>
            {{ t.paragraph2 }}
          </AppText>
          <AppText style="margin: 0; margin-top: 32px; text-align: center">
            <AppButton :href="friendshipLink">
              {{ t.button }}
            </AppButton>
          </AppText>
        </EColumn>
      </ERow>
    </ESection>
    <AppAuthor :locale />
    <AppFooter :email-address :locale />
  </Email>
</template>
