<template>
  <ColorScheme>
    <div class="flex flex-col gap-4">
      <AppRadioGroup
        :aria-label="t('title')"
        :default-value="colorMode.preference"
        variant="tile"
        @update:model-value="onChange"
      >
        <AppRadioTile
          v-for="scheme in colorSchemes"
          :key="scheme.value"
          :value="scheme.value"
        >
          <template #picture>
            <SettingsColorSchemePreview :scheme="scheme.value" />
          </template>
          {{ scheme.label }}
        </AppRadioTile>
      </AppRadioGroup>
      <p class="text-body-small text-fg-2">
        {{
          t('systemNote', {
            scheme: colorMode.value === 'dark' ? t('dark') : t('light'),
          })
        }}
      </p>
    </div>
    <template #placeholder>
      <AppRadioGroup :aria-label="t('title')" variant="tile">
        <AppRadioTile
          v-for="scheme in colorSchemes"
          :key="scheme.value"
          :value="scheme.value"
        >
          <template #picture>
            <SettingsColorSchemePreview :scheme="scheme.value" />
          </template>
          {{ scheme.label }}
        </AppRadioTile>
      </AppRadioGroup>
    </template>
  </ColorScheme>
</template>

<script setup lang="ts">
import type { AcceptableValue } from 'reka-ui'

const emit = defineEmits<{
  select: []
}>()

const { t } = useI18n()

const colorMode = useColorMode()
const colorSchemes = [
  { label: t('colorSchemeSystem'), value: 'system' },
  { label: t('colorSchemeLight'), value: 'light' },
  { label: t('colorSchemeDark'), value: 'dark' },
] as const
const onChange = (value: AcceptableValue) => {
  colorMode.preference = String(value)
  emit('select')
}
</script>

<i18n lang="yaml">
de:
  colorSchemeDark: Dunkel
  colorSchemeLight: Hell
  colorSchemeSystem: System
  dark: dunkel
  light: hell
  systemNote: System folgt Deinem Gerät, das gerade {scheme} nutzt.
  title: Farbschema
en:
  colorSchemeDark: Dark
  colorSchemeLight: Light
  colorSchemeSystem: System
  dark: dark
  light: light
  systemNote: System follows your device, which uses {scheme} right now.
  title: Color scheme
</i18n>
