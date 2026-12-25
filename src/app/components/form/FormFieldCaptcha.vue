<template>
  <form.Field v-slot="{ field }" name="captcha">
    <div
      :class="{
        hidden:
          !isCaptchaVisible &&
          !(field.state.meta.isTouched && !field.state.meta.isValid),
      }"
    >
      <NuxtTurnstile
        :key="`${themeColor}-${resetCount}`"
        class="flex justify-center"
        :options="{
          // stays hidden like invisible mode, but falls back to a visible challenge when Cloudflare needs interaction
          appearance: 'interaction-only',
          'error-callback': () => (isCaptchaLoading = false),
          'expired-callback': () => field.handleChange(''),
          theme: themeColor,
        }"
        @update:model-value="
          (value: string) => {
            isCaptchaLoading = false
            modelCaptchaIsUsed = false
            field.handleChange(value)
          }
        "
      />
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

const resetCount = ref(0)

watch(modelCaptchaIsUsed, (isUsed) => {
  if (!isUsed) return

  form.setFieldValue('captcha', '')
  resetCount.value++
})
</script>
