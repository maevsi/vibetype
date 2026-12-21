<script setup lang="ts">
import { useSiteUrl } from '#server/utils/networking'
import AppLink from './base/AppLink.vue'
import AppText from './base/AppText.vue'

const {
  emailAddress,
  hasUnsubscribe = false,
  locale,
} = defineProps<{
  emailAddress: string
  hasUnsubscribe?: boolean
  locale: AppLocale
}>()

const { siteUrl } = useSiteUrl()
const legalUrl = (name: string) =>
  `${new URL(siteUrl).origin}${locale === 'de' ? '/de' : ''}/docs/legal/${name}`

// data
const locales = {
  de: {
    company: [
      'maevsi UG (haftungsbeschränkt)',
      'Virchowstraße 4, 34121 Kassel',
      'Sitz: Kassel',
      'Amtsgericht Kassel, HRB 20135',
      'Geschäftsführer: Jonas Thelemann, Tony Krieger',
    ],
    imprint: 'Impressum',
    privacy: 'Datenschutz',
    unsubscribe: 'E-Mails abbestellen',
  },
  en: {
    company: [
      'maevsi UG (haftungsbeschränkt)',
      'Virchowstraße 4, 34121 Kassel, Germany',
      'Registered office: Kassel',
      'Local court Kassel, HRB 20135',
      'Managing directors: Jonas Thelemann, Tony Krieger',
    ],
    imprint: 'Imprint',
    privacy: 'Privacy',
    unsubscribe: 'Unsubscribe from emails',
  },
}
const t = locales[locale]
// a 44 high hit area for each link
const linkStyle = {
  display: 'inline-block',
  marginRight: '16px',
  padding: '12px 0',
}
const separator = '·'
</script>

<template>
  <ESection
    class="rule"
    style="
      border-top: 1px solid #e3e4e3;
      margin-top: 40px;
      padding: 12px 0 40px;
    "
  >
    <ERow>
      <EColumn>
        <AppText v-if="$slots.default" style="margin: 0" variant="note">
          <slot />
        </AppText>
        <AppText style="margin: 0" variant="note">
          <AppLink :href="legalUrl('imprint')" :style="linkStyle">
            {{ t.imprint }}
          </AppLink>
          <AppLink :href="legalUrl('privacy')" :style="linkStyle">
            {{ t.privacy }}
          </AppLink>
          <AppLink
            v-if="hasUnsubscribe"
            :href="`mailto:contact+unsubscribe@maev.si?subject=Unsubscribe%20${emailAddress}`"
            :style="linkStyle"
          >
            {{ t.unsubscribe }}
          </AppLink>
        </AppText>
        <AppText variant="legal">
          {{ t.company.join(` ${separator} `) }}
        </AppText>
      </EColumn>
    </ERow>
  </ESection>
</template>
