<template>
  <AppDrawer v-model="isOpen">
    <template #title>{{ t('title') }}</template>
    <template #description>{{ t('description') }}</template>
    <div class="flex flex-col pb-4">
      <AppMenuItem
        :description="t('ideaDescription')"
        :title="t('idea')"
        :to="localePath('support-idea')"
        tone="success"
      >
        <AppIconIdea />
      </AppMenuItem>
      <AppMenuItem
        :description="t('issueDescription')"
        :title="t('issue')"
        :to="localePath('support-issue')"
        tone="danger"
      >
        <AppIconBug />
      </AppMenuItem>
      <AppMenuItem
        :description="t('contactDescription')"
        :title="t('contact')"
        :to="localePath('support-contact')"
        tone="warning"
      >
        <AppIconMail />
      </AppMenuItem>
    </div>
  </AppDrawer>
</template>

<script setup lang="ts">
const isOpen = defineModel<boolean>({ default: false })

const { t } = useI18n()
const localePath = useLocalePath()
</script>

<i18n lang="yaml">
de:
  contact: Etwas anderes
  contactDescription: Fragen, Lob, alles andere
  description: Wähle, worum es geht
  idea: Idee teilen
  ideaDescription: Etwas, das @.upper:{'globalSiteName'} können soll
  issue: Problem melden
  issueDescription: Etwas funktioniert nicht wie erwartet
  title: Feedback
en:
  contact: Something else
  contactDescription: Questions, praise, anything
  description: Choose what it's about
  idea: Share an idea
  ideaDescription: Something you'd like @.upper:{'globalSiteName'} to do
  issue: Report a problem
  issueDescription: Something doesn't work as expected
  title: Feedback
</i18n>
