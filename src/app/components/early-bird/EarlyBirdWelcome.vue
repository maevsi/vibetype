<template>
  <LayoutPage>
    <div class="flex flex-col items-start gap-3">
      <div
        aria-hidden="true"
        class="flex size-16 items-center justify-center rounded-full bg-surface-raised text-action-primary"
      >
        <AppIconEarlyBird class="size-8" />
      </div>
      <span class="text-heading-large text-balance">
        {{ t('title1', { username: store.signedInUsername }) }}
      </span>
      <span class="text-body text-fg-2">
        {{ t('description1') }}
      </span>
      <span v-if="isMember" class="text-body-small text-fg-3">
        {{ t('member') }}
      </span>
    </div>
    <ul class="flex flex-col gap-3">
      <li class="flex flex-col gap-1 rounded-medium bg-surface-raised p-4">
        <span class="text-headline">
          {{ t('title2') }}
        </span>
        <span class="text-body-small text-fg-2">
          {{ t('description2') }}
        </span>
      </li>
      <li class="flex flex-col gap-1 rounded-medium bg-surface-raised p-4">
        <span class="text-headline">
          {{ t('title3') }}
        </span>
        <ul class="list-disc ps-5 text-body-small text-fg-2">
          <li>{{ t('benefitInsights') }}</li>
          <li>{{ t('benefitInfluence') }}</li>
          <li>{{ t('benefitRewards') }}</li>
        </ul>
      </li>
      <li class="flex flex-col gap-1 rounded-medium bg-surface-raised p-4">
        <span class="text-headline">
          {{ t('title4') }}
        </span>
        <span class="text-body-small text-fg-2">
          {{ t('description4') }}
        </span>
      </li>
    </ul>
    <template #bottom>
      <AppButton
        v-if="isMember"
        :aria-label="t('leave')"
        class="w-full max-w-md"
        :to="localePath({ name: 'early-bird-leave' })"
        variant="secondary-critical"
      >
        {{ t('leave') }}
      </AppButton>
      <AppButton
        v-else
        :aria-label="t('button')"
        class="w-full max-w-md"
        @click="emit('next')"
      >
        {{ t('button') }}
      </AppButton>
    </template>
  </LayoutPage>
</template>

<script setup lang="ts">
import { graphql } from '~~/gql/generated'

const emit = defineEmits<{
  next: []
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const store = useStore()

// api data
const membershipQuery = useApiQuery({
  query: graphql(`
    query EarlyBirdMembership($accountId: UUID!) {
      achievementByAccountIdAndAchievement(
        accountId: $accountId
        achievement: early_bird
      ) {
        id
      }
    }
  `),
  variables: { accountId: store.signedInAccountId ?? '' },
})
await useApiData([membershipQuery])

// computations
const isMember = computed(
  () => !!membershipQuery.data.value?.achievementByAccountIdAndAchievement,
)
</script>

<i18n lang="yaml">
de:
  benefitInfluence: 'Direkter Einfluss: Deine Meinung formt die App!'
  benefitInsights: 'Exklusive Einblicke: Teste Features vor allen anderen.'
  benefitRewards: 'Belohnungen: Erhalte Boni für Dein Engagement.'
  button: Weiter
  description1: Willkommen beim Early-Bird-Programm! Sei einer der Ersten, die unsere App mitgestalten und von exklusiven Vorteilen profitieren!
  description2: Das Programm ist Deine Chance, die Entwicklung unserer App aktiv zu begleiten. Du testest neue Features, gibst Feedback und wirst Teil unserer Vision für die Zukunft.
  description4: Im nächsten Schritt meldest Du Dich mit Deinem Namen und Deiner E-Mail-Adresse an.
  leave: Programm verlassen
  member: Du bist bereits dabei.
  title1: Hi, {username}!
  title2: Willkommen im Nest
  title3: Was bringt Dir das Programm?
  title4: Flieg los mit uns
en:
  benefitInfluence: 'Direct influence: Your opinion shapes the app!'
  benefitInsights: 'Exclusive insights: Test features before anyone else.'
  benefitRewards: 'Rewards: Receive bonuses for your commitment.'
  button: Next
  description1: Welcome to the Early Bird program! Be one of the first to help shape our app and benefit from exclusive advantages!
  description2: The program is your chance to play an active role in the development of our app. You will test new features, give feedback and become part of our vision for the future.
  description4: In the next step, you sign up with your name and email address.
  leave: Leave the program
  member: You're already part of it.
  title1: Hi, {username}!
  title2: Welcome to the nest
  title3: What's in it for you?
  title4: Take off with us
</i18n>
