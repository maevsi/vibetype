<template>
  <form class="flex flex-col gap-4" @submit.prevent="form.handleSubmit">
    <form.Field
      v-slot="{ field }"
      name="birthDate"
      :validators="{ onChange: formSchema.shape.birthDate }"
    >
      <Field class="flex flex-col">
        <FieldLabel>{{ t('label') }}</FieldLabel>
        <FieldContent>
          <Popover>
            <PopoverTrigger as-child>
              <Button
                :class="
                  cn(
                    INPUT_LIKE_CLASS,
                    !field.state.value && 'text-fg-3 hover:text-fg-3',
                  )
                "
                variant="outline"
              >
                <span>
                  {{
                    field.state.value
                      ? dateFormatter.format(
                          toDate(parseDate(field.state.value)),
                        )
                      : t('placeholder')
                  }}
                </span>
              </Button>
            </PopoverTrigger>
            <PopoverContent class="w-auto p-0">
              <AppCalendar
                v-model:placeholder="placeholder"
                :calendar-label="t('label')"
                initial-focus
                :max-value="today(getLocalTimeZone())"
                :min-value="new CalendarDate(1900, 1, 1)"
                :model-value="
                  field.state.value ? parseDate(field.state.value) : undefined
                "
                prevent-deselect
                @update:model-value="
                  (v) => {
                    field.handleChange(v ? v.toString() : '')
                  }
                "
              />
            </PopoverContent>
          </Popover>
        </FieldContent>
        <FieldError
          v-if="isFieldInvalid(field)"
          :errors="field.state.meta.errors"
        />
      </Field>
    </form.Field>
  </form>
</template>

<script setup lang="ts">
import {
  CalendarDate,
  DateFormatter,
  getLocalTimeZone,
  parseDate,
  today,
} from '@internationalized/date'
import type { DateValue } from '@internationalized/date'
import { toDate } from 'reka-ui/date'
import { useForm } from '@tanstack/vue-form'
import { z } from 'zod'

import { cn, INPUT_LIKE_CLASS } from '@/utils/shadcn'

const emit = defineEmits<{
  success: [string]
}>()

// form
const { t, locale } = useI18n()

const formSchema = z.object({
  birthDate: z
    .string()
    .min(1, t('dateRequired'))
    .refine(
      (value) => {
        if (!value) return true
        const birthDate = parseDate(value)
        const todayDate = today(getLocalTimeZone())
        const targetDate = todayDate.subtract({ years: 18 })

        return birthDate.compare(targetDate) <= 0
      },
      { error: t('globalFormErrorAge18') },
    ),
})

const form = useForm({
  defaultValues: {
    birthDate: '',
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    emit('success', value.birthDate)
  },
  onSubmitInvalid: focusFieldInvalid,
})

// calendar
const dateFormatter = new DateFormatter(locale.value, {
  dateStyle: 'long',
})
// opens on a typical age instead of today, which no registration can pick
const placeholder = shallowRef<DateValue>(
  today(getLocalTimeZone()).subtract({ years: 20 }),
)
</script>

<i18n lang="yaml">
de:
  dateRequired: Bitte wähle ein Datum
  label: Geburtsdatum
  placeholder: Wähle ein Datum
en:
  dateRequired: Please select a date
  label: Date of birth
  placeholder: Pick a date
</i18n>
