<template>
  <form.Field v-slot="{ field }" name="captcha">
    <div
      :class="{
        hidden:
          !isCaptchaVisible &&
          !(field.state.meta.isTouched && !field.state.meta.isValid),
      }"
    >
      <!-- Cloudflare draws the check, which only shows when it needs the person, so the frame only keeps the room for it then -->
      <div
        class="flex flex-col gap-2 data-[interactive=true]:rounded-inner data-[interactive=true]:bg-surface-raised data-[interactive=true]:p-4"
        :data-interactive="isInteractive"
      >
        <span v-if="isInteractive" class="text-caption1 text-fg-2">
          {{ t('shownBy') }}
        </span>
        <!-- stays hidden like invisible mode, but falls back to a visible challenge when Cloudflare needs interaction -->
        <NuxtTurnstile
          :key="`${themeColor}-${resetCount}`"
          class="flex justify-center"
          :options="{
            appearance: 'interaction-only',
            'after-interactive-callback': () => (isInteractive = false),
            'before-interactive-callback': () => (isInteractive = true),
            'error-callback': () => {
              isCaptchaLoading = false
              isFailed = true
            },
            'expired-callback': () => field.handleChange(''),
            theme: themeColor,
          }"
          @update:model-value="
            (value: string) => {
              isCaptchaLoading = false
              isFailed = false
              modelCaptchaIsUsed = false
              field.handleChange(value)
            }
          "
        />
      </div>
      <FieldError v-if="isFailed">{{ t('failed') }}</FieldError>
    </div>
  </form.Field>
</template>

<script setup lang="ts">
import type { AnyVueForm } from '~/utils/form'

const { form } = defineProps<{
  form: AnyVueForm
}>()

const modelCaptchaIsUsed = defineModel<boolean>('captchaIsUsed', {
  default: false,
})

const { isCaptchaLoading, isCaptchaVisible, themeColor } = useCaptcha()

const { t } = useI18n()

const isFailed = ref(false)
const isInteractive = ref(false)
const resetCount = ref(0)

// a new theme draws a new check, which starts hidden
watch(themeColor, () => (isInteractive.value = false))

watch(modelCaptchaIsUsed, (isUsed) => {
  if (!isUsed) return

  form.setFieldValue('captcha', '')
  isFailed.value = false
  isInteractive.value = false
  resetCount.value++
})
</script>

<i18n lang="yaml">
de:
  failed: Die Sicherheitsprüfung hat nicht geklappt. Versuch es noch einmal.
  shownBy: Zeigt Cloudflare
en:
  failed: The security check failed. Try again.
  shownBy: Shown by Cloudflare
</i18n>
