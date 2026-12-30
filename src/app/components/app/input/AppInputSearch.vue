<template>
  <AppInput
    v-model="model"
    :aria-label="placeholder ?? t('search')"
    class="text-body"
    :placeholder="placeholder ?? t('search')"
    type="text"
  >
    <template #prefix>
      <AppIconSearch aria-hidden="true" class="size-5" />
    </template>
    <template v-if="model" #suffix>
      <AppButton
        :aria-label="t('reset')"
        class="size-11 justify-center text-fg-3"
        size="none"
        variant="ghost"
        @click="model = ''"
      >
        <AppIconClose class="size-5" />
      </AppButton>
    </template>
  </AppInput>
</template>

<script setup lang="ts">
const { placeholder = undefined } = defineProps<{
  placeholder?: string
}>()

const model = defineModel<string>({ default: '' })

const { t } = useI18n()
</script>

<i18n lang="yaml">
de:
  reset: Eingabe zurücksetzen
  search: Suche
en:
  reset: Reset input
  search: Search
</i18n>
