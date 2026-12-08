<template>
  <!-- the end padding matches the fade width, so the last pill leaves the fade once scrolled to the end -->
  <div
    :aria-label="t('title')"
    class="-my-1 -ms-1 -me-4 flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)] py-1 ps-1 pe-12 [&::-webkit-scrollbar]:hidden"
    role="group"
  >
    <AppButton
      :aria-label="
        categoryIds.length
          ? t('filtersActive', { count: categoryIds.length })
          : t('filters')
      "
      class="h-9 shrink-0 gap-1.5 rounded-full ps-2 pe-3 text-body-small"
      size="none"
      variant="secondary"
      @click="isDrawerOpen = true"
    >
      <template #prefix>
        <AppIconAdjustmentsHorizontal aria-hidden="true" class="size-4" />
      </template>
      {{ t('filters') }}
      <span
        v-if="categoryIds.length"
        class="flex size-5 items-center justify-center rounded-full bg-action-primary text-caption text-on-action-primary"
      >
        {{ categoryIds.length }}
      </span>
    </AppButton>
    <FormEventCategorySelect v-model="categoryIds" layout="chips" />
  </div>
  <AppDrawer v-model="isDrawerOpen">
    <template #title>{{ t('filters') }}</template>
    <template #description>{{ t('description') }}</template>
    <div class="flex flex-col gap-2 pb-2">
      <AppButton
        v-if="categoryIds.length"
        :aria-label="t('reset')"
        class="self-end"
        variant="tertiary"
        @click="categoryIds = []"
      >
        {{ t('reset') }}
      </AppButton>
      <FormEventCategorySelect v-model="categoryIds" layout="tiles" />
    </div>
    <template #footer>
      <AppButton
        :aria-label="t('show')"
        class="w-full"
        size="large"
        variant="primary"
        @click="isDrawerOpen = false"
      >
        {{ t('show') }}
      </AppButton>
    </template>
  </AppDrawer>
</template>

<script setup lang="ts">
const categoryIds = defineModel<string[]>({ default: () => [] })

const { t } = useI18n()

// data
const isDrawerOpen = ref(false)
</script>

<i18n lang="yaml">
de:
  description: Wähle Kategorien, um die Veranstaltungen einzugrenzen.
  filters: Filter
  filtersActive: Filter, {count} aktiv
  reset: Zurücksetzen
  show: Veranstaltungen anzeigen
  title: Kategorien
en:
  description: Choose categories to narrow down the events.
  filters: Filters
  filtersActive: Filters, {count} active
  reset: Reset
  show: Show events
  title: Categories
</i18n>
