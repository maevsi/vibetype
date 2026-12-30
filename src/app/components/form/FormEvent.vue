<template>
  <div>
    <form novalidate @submit.prevent="submit">
      <div class="flex flex-col gap-4">
        <AppTabs
          v-model="tab"
          :aria-label="t('tabsLabel')"
          is-filled
          :items="tabItems"
        />
        <div v-show="tab === 'event'" class="flex flex-col gap-4">
          <!-- the cover photo comes first: a gray box to add one, then the photo with its actions in the corner -->
          <Field>
            <FieldLabel class="sr-only">{{ t('headerImage') }}</FieldLabel>
            <FieldContent>
              <div
                v-if="headerImageStorageKey"
                class="relative h-32 overflow-hidden rounded-card bg-surface-raised"
              >
                <AppImage
                  :alt="t('headerImage')"
                  aspect="aspect-[3/2]"
                  class="size-full"
                  height="2"
                  :src="TUSD_FILES_URL + headerImageStorageKey"
                  width="3"
                />
                <div class="absolute right-3 bottom-3 flex gap-2">
                  <AppButton
                    v-if="headerImageUploadId"
                    :aria-label="t('headerImageRemove')"
                    class="data-[variant=secondary]:bg-surface-glass"
                    size="small"
                    variant="secondary"
                    @click="removeHeaderImage"
                  >
                    {{ t('headerImageRemove') }}
                  </AppButton>
                  <AppButton
                    :aria-label="
                      headerImageUploadId
                        ? t('headerImageReplace')
                        : t('headerImageSelect')
                    "
                    class="data-[variant=secondary]:bg-surface-glass"
                    size="small"
                    variant="secondary"
                    @click="selectHeaderImage"
                  >
                    <template #prefix>
                      <AppIconImage aria-hidden="true" class="size-5" />
                    </template>
                    {{
                      headerImageUploadId
                        ? t('headerImageReplace')
                        : t('headerImageSelect')
                    }}
                  </AppButton>
                </div>
              </div>
              <!-- the picture icon stands in for the design's picture drawing until the drawings exist in the app -->
              <AppButton
                v-else
                :aria-label="t('headerImageAdd')"
                class="h-32 w-full flex-col justify-center gap-2 rounded-card text-button"
                size="none"
                variant="secondary"
                @click="selectHeaderImage"
              >
                <AppIconImage aria-hidden="true" class="size-12" />
                {{ t('headerImageAdd') }}
              </AppButton>
            </FieldContent>
          </Field>
          <form.Field v-slot="{ field: nameField }" name="name">
            <Field>
              <FieldLabel for="input-name">{{ t('name') }}</FieldLabel>
              <FieldContent>
                <Input
                  id="input-name"
                  :aria-invalid="isFieldInvalid(nameField)"
                  :model-value="nameField.state.value"
                  :placeholder="t('namePlaceholder')"
                  required
                  type="text"
                  @blur="nameField.handleBlur"
                  @input="
                    onInputName(
                      ($event.target as HTMLInputElement).value,
                      nameField,
                    )
                  "
                />
              </FieldContent>
              <FieldError
                v-if="isFieldInvalid(nameField)"
                :errors="nameField.state.meta.errors"
              />
              <p
                v-if="
                  event &&
                  event.name !== nameField.state.value &&
                  event.slug !== slug
                "
                class="rounded-small bg-warning-tint px-3 py-2 text-body-small text-fg-1"
              >
                {{ t('validationWarningNameChangeSlug') }}
              </p>
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="description">
            <Field>
              <FieldLabel>{{ t('description') }}</FieldLabel>
              <FieldContent>
                <client-only>
                  <AppTipTap
                    :aria-label="t('description')"
                    :value="field.state.value"
                    @input="field.handleChange($event)"
                  />
                </client-only>
              </FieldContent>
              <FieldError
                v-if="isFieldInvalid(field)"
                :errors="field.state.meta.errors"
              />
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="start">
            <Field class="flex flex-col">
              <FieldLabel for="button-start">{{ t('start') }}</FieldLabel>
              <FieldContent>
                <Popover>
                  <PopoverTrigger as-child>
                    <Button
                      id="button-start"
                      :aria-invalid="isFieldInvalid(field)"
                      :class="
                        cn(
                          INPUT_LIKE_CLASS,
                          !field.state.value && 'text-fg-3 hover:text-fg-3',
                        )
                      "
                      variant="outline"
                    >
                      {{
                        dateTimeFormatter(field.state.value) ??
                        t('dateTimePlaceholder')
                      }}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent class="w-auto p-0">
                    <div
                      class="flex max-h-(--reka-popover-content-available-height) flex-col items-center gap-3 overflow-y-auto p-3"
                    >
                      <AppCalendar
                        :max-value="
                          isoToCalendarDate(form.getFieldValue('end'))
                        "
                        :model-value="isoToCalendarDate(field.state.value)"
                        :week-starts-on="1"
                        @update:model-value="
                          (date) => applyDateSelection(field, date)
                        "
                      />
                      <AppTimeField
                        :locale
                        :max-value="
                          isoToCalendarDateTime(form.getFieldValue('end'))
                        "
                        :model-value="isoToCalendarDateTime(field.state.value)"
                        :placeholder="
                          isoToCalendarDateTime(field.state.value) ??
                          getDateTimeDefault(field.name)
                        "
                        :step="{ minute: 5 }"
                        @update:model-value="
                          (time) => applyTimeSelection(field, time)
                        "
                      />
                    </div>
                  </PopoverContent>
                </Popover>
              </FieldContent>
              <FieldError
                v-if="isFieldInvalid(field)"
                :errors="field.state.meta.errors"
              />
              <p
                v-if="isWarningStartPastShown"
                class="rounded-small bg-warning-tint px-3 py-2 text-body-small text-fg-1"
              >
                {{ t('globalValidationNowOrFuture') }}
              </p>
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="end">
            <AppFieldReveal
              focus-id="button-end"
              :is-filled="!!field.state.value"
              :label="t('endAdd')"
              @add="setDateTimeDefault(field)"
              @remove="field.handleChange('')"
            >
              <template #default="{ remove }">
                <Field class="flex flex-col">
                  <FieldLabel for="button-end">{{ t('end') }}</FieldLabel>
                  <FieldContent class="flex-row gap-2">
                    <Popover>
                      <PopoverTrigger as-child>
                        <Button
                          id="button-end"
                          :class="cn(INPUT_LIKE_CLASS, 'min-w-0 flex-1')"
                          variant="outline"
                        >
                          {{ dateTimeFormatter(field.state.value) }}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent class="w-auto p-0">
                        <div
                          class="flex max-h-(--reka-popover-content-available-height) flex-col items-center gap-3 overflow-y-auto p-3"
                        >
                          <AppCalendar
                            :min-value="
                              isoToCalendarDate(form.getFieldValue('start'))
                            "
                            :model-value="isoToCalendarDate(field.state.value)"
                            :placeholder="
                              isoToCalendarDate(form.getFieldValue('start'))
                            "
                            :week-starts-on="1"
                            @update:model-value="
                              (date) => applyDateSelection(field, date)
                            "
                          />
                          <AppTimeField
                            :locale
                            :min-value="
                              isoToCalendarDateTime(form.getFieldValue('start'))
                            "
                            :model-value="
                              isoToCalendarDateTime(field.state.value)
                            "
                            :placeholder="
                              isoToCalendarDateTime(field.state.value) ??
                              getDateTimeDefault(field.name)
                            "
                            :step="{ minute: 5 }"
                            @update:model-value="
                              (time) => applyTimeSelection(field, time)
                            "
                          />
                        </div>
                      </PopoverContent>
                    </Popover>
                    <AppFieldRemove :label="t('endClear')" @click="remove" />
                  </FieldContent>
                  <FieldError
                    v-if="isFieldInvalid(field)"
                    :errors="field.state.meta.errors"
                  />
                </Field>
              </template>
            </AppFieldReveal>
          </form.Field>
          <form.Field v-slot="{ field }" name="feedbackDeadline">
            <AppFieldReveal
              focus-id="button-feedbackDeadline"
              :is-filled="!!field.state.value"
              :label="t('feedbackDeadlineAdd')"
              @add="setDateTimeDefault(field)"
              @remove="field.handleChange('')"
            >
              <template #default="{ remove }">
                <Field class="flex flex-col">
                  <FieldLabel for="button-feedbackDeadline">{{
                    t('feedbackDeadline')
                  }}</FieldLabel>
                  <FieldContent class="flex-row gap-2">
                    <Popover>
                      <PopoverTrigger as-child>
                        <Button
                          id="button-feedbackDeadline"
                          :class="cn(INPUT_LIKE_CLASS, 'min-w-0 flex-1')"
                          variant="outline"
                        >
                          {{ dateTimeFormatter(field.state.value) }}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent class="w-auto p-0">
                        <div
                          class="flex max-h-(--reka-popover-content-available-height) flex-col items-center gap-3 overflow-y-auto p-3"
                        >
                          <AppCalendar
                            :max-value="
                              isoToCalendarDate(form.getFieldValue('start'))
                            "
                            :model-value="isoToCalendarDate(field.state.value)"
                            :placeholder="
                              isoToCalendarDate(form.getFieldValue('start'))
                            "
                            :week-starts-on="1"
                            @update:model-value="
                              (date) => applyDateSelection(field, date)
                            "
                          />
                          <AppTimeField
                            :locale
                            :max-value="
                              isoToCalendarDateTime(form.getFieldValue('start'))
                            "
                            :model-value="
                              isoToCalendarDateTime(field.state.value)
                            "
                            :placeholder="
                              isoToCalendarDateTime(field.state.value) ??
                              getDateTimeDefault(field.name)
                            "
                            :step="{ minute: 5 }"
                            @update:model-value="
                              (time) => applyTimeSelection(field, time)
                            "
                          />
                        </div>
                      </PopoverContent>
                    </Popover>
                    <AppFieldRemove
                      :label="t('feedbackDeadlineClear')"
                      @click="remove"
                    />
                  </FieldContent>
                  <FieldError
                    v-if="isFieldInvalid(field)"
                    :errors="field.state.meta.errors"
                  />
                  <FieldDescription>{{
                    t('feedbackDeadlineHint')
                  }}</FieldDescription>
                </Field>
              </template>
            </AppFieldReveal>
          </form.Field>
          <form.Field v-slot="{ field }" name="timeZone">
            <!-- the device's zone is right for nearly every event, so the select only takes space once someone asks to change it -->
            <p v-if="!isTimeZoneShown" class="text-body-small text-fg-2">
              {{ t('timeZoneDescription', { timeZone: field.state.value }) }}
              <AppButton
                :aria-label="t('timeZoneChange')"
                class="inline"
                size="none"
                variant="tertiary"
                @click="showTimeZone"
              >
                {{ t('timeZoneChange') }}
              </AppButton>
            </p>
            <Field v-else>
              <FieldLabel for="input-time-zone">{{ t('timeZone') }}</FieldLabel>
              <FieldContent>
                <Select
                  :model-value="field.state.value"
                  @update:model-value="
                    (value) => applyTimeZone(field, String(value))
                  "
                >
                  <SelectTrigger
                    id="input-time-zone"
                    class="w-full"
                    @blur="field.handleBlur"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="timeZoneOption in timeZoneOptions"
                      :key="timeZoneOption"
                      :value="timeZoneOption"
                    >
                      {{ timeZoneOption }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FieldContent>
            </Field>
          </form.Field>
          <form.Field v-slot="{ field: isInPersonField }" name="isInPerson">
            <form.Field v-slot="{ field: isRemoteField }" name="isRemote">
              <AppCheckboxGroup
                :items="[
                  { label: t('isInPerson'), value: 'isInPerson' },
                  { label: t('isRemote'), value: 'isRemote' },
                ]"
                :model-value="[
                  ...(isInPersonField.state.value ? ['isInPerson'] : []),
                  ...(isRemoteField.state.value ? ['isRemote'] : []),
                ]"
                @update:model-value="
                  (values) => {
                    isInPersonField.handleChange(values.includes('isInPerson'))
                    isRemoteField.handleChange(values.includes('isRemote'))
                  }
                "
              >
                <template #legend>{{ t('attendanceType') }}</template>
              </AppCheckboxGroup>
            </form.Field>
          </form.Field>
          <form.Field v-slot="{ field: isInPersonField }" name="isInPerson">
            <template v-if="isInPersonField.state.value">
              <form.Field
                v-slot="{ field: locationNameField }"
                name="locationName"
              >
                <Field>
                  <FieldLabel for="input-location-name">{{
                    t('location')
                  }}</FieldLabel>
                  <FieldContent>
                    <div class="flex gap-2">
                      <Input
                        id="input-location-name"
                        :aria-invalid="isFieldInvalid(locationNameField)"
                        class="flex-1"
                        enterkeyhint="search"
                        :model-value="locationNameField.state.value"
                        :placeholder="t('locationPlaceholder')"
                        type="text"
                        @blur="locationNameField.handleBlur"
                        @input="
                          locationNameField.handleChange(
                            ($event.target as HTMLInputElement).value,
                          )
                        "
                        @keydown.enter.prevent="
                          searchLocation(locationNameField.state.value)
                        "
                      />
                      <AppButton
                        :aria-label="t('locationSearch')"
                        :loading="isLocationSearching"
                        size="icon"
                        variant="secondary"
                        @click="searchLocation(locationNameField.state.value)"
                      >
                        <AppIconMagnifyingGlass />
                        <template #loading />
                      </AppButton>
                    </div>
                    <ul
                      v-if="locationResults.length"
                      :aria-label="t('locationResults')"
                      class="flex flex-col rounded-medium bg-surface-raised p-1"
                    >
                      <li
                        v-for="locationResult in locationResults"
                        :key="locationResult.place_id"
                      >
                        <button
                          class="w-full rounded-small px-3 py-2 text-left text-body hover:bg-line focus-visible:focus-ring"
                          type="button"
                          @click="selectLocation(locationResult)"
                        >
                          {{ locationResult.display_name }}
                        </button>
                      </li>
                    </ul>
                  </FieldContent>
                  <FieldDescription>{{ t('locationHint') }}</FieldDescription>
                  <FieldError
                    v-if="isFieldInvalid(locationNameField)"
                    :errors="locationNameField.state.meta.errors"
                  />
                </Field>
              </form.Field>
              <AppMap
                ref="map"
                class="h-64"
                :position-initial="locationPositionInitial"
                @geocode="onGeocode"
              >
                <AppIconMapPinSolid
                  class="absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-full text-error"
                />
              </AppMap>
            </template>
          </form.Field>
          <form.Field v-slot="{ field }" name="url">
            <AppFieldReveal
              focus-id="input-url"
              :is-filled="!!field.state.value"
              :label="t('urlAdd')"
              @remove="field.handleChange('')"
            >
              <template #default="{ remove }">
                <Field>
                  <FieldLabel for="input-url">{{ t('url') }}</FieldLabel>
                  <FieldContent class="flex-row gap-2">
                    <Input
                      id="input-url"
                      :aria-invalid="isFieldInvalid(field)"
                      :model-value="field.state.value"
                      :placeholder="t('globalPlaceholderUrl')"
                      type="url"
                      @blur="field.handleBlur"
                      @input="
                        field.handleChange(
                          ($event.target as HTMLInputElement).value,
                        )
                      "
                    />
                    <AppFieldRemove :label="t('urlRemove')" @click="remove" />
                  </FieldContent>
                  <FieldError
                    v-if="isFieldInvalid(field)"
                    :errors="field.state.meta.errors"
                  />
                </Field>
              </template>
            </AppFieldReveal>
          </form.Field>
        </div>
        <div v-show="tab === 'invitation'" class="flex flex-col gap-4">
          <form.Field v-slot="{ field }" name="invitationText">
            <Field>
              <FieldLabel for="input-invitation-text">{{
                t('invitationText')
              }}</FieldLabel>
              <FieldContent>
                <Select
                  v-if="invitationTextsPrevious.length"
                  @update:model-value="
                    field.handleChange(
                      invitationTextsPrevious.find(
                        (previous) => previous.rowId === $event,
                      )?.invitationText ?? field.state.value,
                    )
                  "
                >
                  <SelectTrigger :aria-label="t('invitationTextReuse')">
                    <SelectValue :placeholder="t('invitationTextReuse')" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="previous in invitationTextsPrevious"
                      :key="previous.rowId"
                      :value="previous.rowId"
                    >
                      {{ previous.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <AppEditorFrame
                  :toolbar-label="t('invitationTextPlaceholderInsert')"
                >
                  <template #toolbar>
                    <AppButton
                      v-for="placeholder in INVITATION_TEXT_PLACEHOLDERS"
                      :key="placeholder"
                      :aria-label="invitationTextPlaceholderLabels[placeholder]"
                      class="rounded-small px-2 py-1 text-body-small"
                      size="none"
                      variant="ghost"
                      @click="
                        insertInvitationTextPlaceholder(field, placeholder)
                      "
                    >
                      {{ invitationTextPlaceholderLabels[placeholder] }}
                    </AppButton>
                  </template>
                  <Textarea
                    id="input-invitation-text"
                    :aria-invalid="isFieldInvalid(field)"
                    class="rounded-none bg-transparent ring-0 focus-visible:ring-0 aria-invalid:ring-0"
                    :maxlength="VALIDATION_EVENT_INVITATION_TEXT_LENGTH_MAXIMUM"
                    :model-value="field.state.value"
                    :placeholder="t('invitationTextPlaceholder')"
                    @blur="field.handleBlur"
                    @update:model-value="field.handleChange(String($event))"
                  />
                </AppEditorFrame>
              </FieldContent>
              <FieldDescription>{{ t('invitationTextHint') }}</FieldDescription>
              <FieldError
                v-if="isFieldInvalid(field)"
                :errors="normalizeFieldErrors(field.state.meta.errors)"
              />
              <div
                v-if="field.state.value"
                class="flex flex-col gap-1 rounded-small bg-surface-raised px-3 py-2"
              >
                <span class="text-caption text-fg-2">{{
                  t('invitationTextPreview')
                }}</span>
                <p
                  class="text-body-small break-words whitespace-pre-line text-fg-1"
                >
                  {{ getInvitationTextPreview(field.state.value) }}
                </p>
              </div>
            </Field>
          </form.Field>
        </div>
        <div v-show="tab === 'event'" class="flex flex-col gap-4">
          <form.Field v-slot="{ field }" name="visibility">
            <Field>
              <AppRadioGroup
                :default-value="field.state.value"
                :items="[
                  {
                    description: t('visibilityPublicDescription'),
                    label: t('visibilityPublic'),
                    value: EventVisibility.Public,
                  },
                  {
                    description: t('visibilityPrivateDescription'),
                    label: t('visibilityPrivate'),
                    value: EventVisibility.Private,
                  },
                ]"
                @update:model-value="
                  (value) =>
                    field.handleChange(String(value ?? '') as EventVisibility)
                "
              >
                <template #legend>{{ t('visibility') }}</template>
              </AppRadioGroup>
              <FieldError
                v-if="isFieldInvalid(field)"
                :errors="field.state.meta.errors"
              />
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="publication">
            <Field>
              <AppRadioGroup
                :default-value="field.state.value"
                :items="[
                  {
                    description: t('publicationNowDescription'),
                    label: isLiveExisting
                      ? t('publicationPublished')
                      : t('publicationNow'),
                    value: 'now',
                  },
                  {
                    description: t('publicationScheduleDescription'),
                    label: t('publicationSchedule'),
                    value: 'schedule',
                  },
                  {
                    description: t('publicationDraftDescription'),
                    label: t('publicationDraft'),
                    value: 'draft',
                  },
                ]"
                @update:model-value="
                  (value) =>
                    field.handleChange(
                      String(value ?? '') as typeof field.state.value,
                    )
                "
              >
                <template #legend>{{ t('publication') }}</template>
              </AppRadioGroup>
            </Field>
          </form.Field>
          <form.Field
            v-if="form.getFieldValue('publication') === 'schedule'"
            v-slot="{ field }"
            name="publishedAt"
          >
            <Field class="flex flex-col">
              <FieldLabel for="button-published-at">{{
                t('publishedAt')
              }}</FieldLabel>
              <FieldContent>
                <Popover>
                  <PopoverTrigger as-child>
                    <Button
                      id="button-published-at"
                      :aria-invalid="isFieldInvalid(field)"
                      :class="
                        cn(
                          INPUT_LIKE_CLASS,
                          !field.state.value && 'text-fg-3 hover:text-fg-3',
                        )
                      "
                      variant="outline"
                    >
                      {{
                        dateTimeFormatter(field.state.value) ??
                        t('dateTimePlaceholder')
                      }}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent class="w-auto p-0">
                    <div
                      class="flex max-h-(--reka-popover-content-available-height) flex-col items-center gap-3 overflow-y-auto p-3"
                    >
                      <AppCalendar
                        :min-value="nowCalendarDate"
                        :model-value="isoToCalendarDate(field.state.value)"
                        :week-starts-on="1"
                        @update:model-value="
                          (date) => applyDateSelection(field, date)
                        "
                      />
                      <AppTimeField
                        :locale
                        :min-value="nowCalendarDateTime"
                        :model-value="isoToCalendarDateTime(field.state.value)"
                        :placeholder="
                          isoToCalendarDateTime(field.state.value) ??
                          getDateTimeDefault(field.name)
                        "
                        :step="{ minute: 5 }"
                        @update:model-value="
                          (time) => applyTimeSelection(field, time)
                        "
                      />
                    </div>
                  </PopoverContent>
                </Popover>
              </FieldContent>
              <FieldError
                v-if="isFieldInvalid(field)"
                :errors="field.state.meta.errors"
              />
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="categoryIds">
            <Field>
              <FieldLabel>{{ t('categories') }}</FieldLabel>
              <FieldContent>
                <FormEventCategorySelect
                  :model-value="field.state.value"
                  @update:model-value="field.handleChange($event)"
                />
              </FieldContent>
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="formatIds">
            <Field>
              <FieldLabel>{{ t('formats') }}</FieldLabel>
              <FieldContent>
                <FormEventFormatSelect
                  :model-value="field.state.value"
                  @update:model-value="field.handleChange($event)"
                />
              </FieldContent>
            </Field>
          </form.Field>
          <form.Field
            v-slot="{ field: slugField }"
            name="slug"
            :validators="{
              onChangeAsync: async ({ value: val }) => {
                if (!val) return undefined

                const slugExists = await validateEventSlugFn(val)
                return slugExists
                  ? t('validationExistenceNone', { slug: val })
                  : undefined
              },
              onChangeAsyncDebounceMs: 300,
            }"
          >
            <AppFieldMore
              :is-forced-open="
                isFieldInvalid(slugField) || isGuestCountMaximumInvalid()
              "
            >
              <template #summary>
                {{ getMoreSummary(slugField.state.value) }}
              </template>
              <form.Field
                v-if="
                  form.getFieldValue('visibility') === EventVisibility.Public
                "
                v-slot="{ field }"
                name="guestCountMaximum"
              >
                <Field>
                  <FieldLabel for="input-invitee-count-maximum">{{
                    t('maximumInviteeCount')
                  }}</FieldLabel>
                  <FieldContent>
                    <Input
                      id="input-invitee-count-maximum"
                      :aria-invalid="isFieldInvalid(field)"
                      :model-value="field.state.value"
                      type="number"
                      @blur="field.handleBlur"
                      @input="
                        field.handleChange(
                          ($event.target as HTMLInputElement).value,
                        )
                      "
                    />
                  </FieldContent>
                  <FieldError
                    v-if="isFieldInvalid(field)"
                    :errors="field.state.meta.errors"
                  />
                </Field>
              </form.Field>
              <Field>
                <FieldLabel for="input-slug">{{ t('slug') }}</FieldLabel>
                <FieldContent>
                  <Input
                    id="input-slug"
                    :aria-invalid="isFieldInvalid(slugField)"
                    :model-value="slugField.state.value"
                    type="text"
                    @blur="slugField.handleBlur"
                    @input="
                      onInputSlug(
                        ($event.target as HTMLInputElement).value,
                        slugField,
                      )
                    "
                  />
                  <FieldDescription>{{ t('slugHint') }}</FieldDescription>
                </FieldContent>
                <FieldError
                  v-if="isFieldInvalid(slugField)"
                  :errors="normalizeFieldErrors(slugField.state.meta.errors)"
                />
                <p
                  v-if="event && event.slug !== slugField.state.value"
                  class="rounded-small bg-warning-tint px-3 py-2 text-body-small text-fg-1"
                >
                  {{ t('validationWarningSlugChange') }}
                </p>
              </Field>
            </AppFieldMore>
          </form.Field>
        </div>
        <p class="text-center text-caption text-fg-2">
          {{ t('globalModerationNotice') }}
        </p>
        <!-- an edit usually changes a single field, which would otherwise mean scrolling to the end of the form to save it -->
        <div
          :class="
            cn(
              'flex flex-col items-center gap-2',
              isEditChanged &&
                'sticky bottom-0 z-10 -mx-4 bg-glass-raised px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xl',
            )
          "
        >
          <p v-if="isEditChanged" class="text-caption text-fg-2">
            {{ t('changesUnsaved') }}
          </p>
          <div class="flex w-full gap-2">
            <AppButton
              v-if="isEditChanged"
              :aria-label="t('changesDiscard')"
              class="flex-1"
              :disabled="api.isFetching"
              variant="secondary"
              @click="discard"
            >
              {{ t('changesDiscard') }}
            </AppButton>
            <AppButton
              :aria-label="
                form.getFieldValue('rowId')
                  ? t('eventUpdate')
                  : t('eventCreate')
              "
              class="flex-1"
              :disabled="!!form.getFieldValue('rowId') && !isChanged"
              :loading="api.isFetching"
              type="submit"
            >
              {{
                form.getFieldValue('rowId')
                  ? t('eventUpdate')
                  : t('eventCreate')
              }}
            </AppButton>
          </div>
        </div>
        <AppAlert v-if="errorMessages?.length" variant="error">
          <AppSpanList :span="errorMessages" />
        </AppAlert>
      </div>
    </form>
    <UploadPicker
      v-model="isUploadPickerOpen"
      :title="t('headerImageSelect')"
      @select="onHeaderImageSelect"
    />
    <EventCreateSignInDrawer
      v-model="isSignInDrawerOpen"
      :reason="signInReason"
    />
  </div>
</template>

<script setup lang="ts">
import type { AddressFields, GeocodeResult } from '#shared/utils/address'
import type { InvitationTextPlaceholder } from '#shared/utils/invitation'
import type { DateValue, TimeValue } from 'reka-ui'
import {
  fromDate,
  getLocalTimeZone,
  parseAbsolute,
  toCalendarDate,
  toCalendarDateTime,
} from '@internationalized/date'
import { toDate } from 'reka-ui/date'
import { useForm } from '@tanstack/vue-form'
import type { AnyFieldApi } from '@tanstack/vue-form'
import { useMutation, useQuery } from '@urql/vue'
import { useEventListener, watchDebounced } from '@vueuse/core'
import slugify from 'slugify'
import { z } from 'zod'

import { cn, INPUT_LIKE_CLASS } from '@/utils/shadcn'

import { graphql } from '~~/gql/generated'
import { EventVisibility } from '~~/gql/generated/graphcache'
import type { EventItemFragment } from '~~/gql/generated/graphql'

const { event = undefined } = defineProps<{
  event?: Pick<
    EventItemFragment,
    | 'name'
    | 'slug'
    | 'visibility'
    | 'guestCountMaximum'
    | 'start'
    | 'end'
    | 'feedbackDeadline'
    | 'isInPerson'
    | 'isRemote'
    | 'publishedAt'
    | 'url'
    | 'description'
    | 'rowId'
  > & {
    addressByAddressId?:
      | (AddressFields & {
          location?: { latitude: number; longitude: number } | null
          name?: string | null
          rowId?: string | null
        })
      | null
    eventCategoryMappingsByEventId?: {
      nodes: readonly { categoryId: string }[]
    } | null
    eventFormatMappingsByEventId?: {
      nodes: readonly { formatId: string }[]
    } | null
    eventUploadsByEventId?: {
      nodes: readonly {
        isHeaderImage?: boolean | null
        rowId: string
        uploadByUploadId?: {
          rowId: string
          storageKey?: string | null
        } | null
      }[]
    } | null
    invitationText?: string | null
    publication?: 'draft' | 'now' | 'schedule'
    timeZone?: string
  }
}>()

const localePath = useLocalePath()
const { locale, t } = useI18n()
const store = useStore()
const requestUrl = useRequestURL()
const TUSD_FILES_URL = useTusdFilesUrl()

// data
const now = useNow()
const isGuestCountMaximumInvalid = () => {
  const meta = form.getFieldMeta('guestCountMaximum')
  return !!meta && isFieldInvalid({ state: { meta } })
}
const isTimeZoneShown = ref(false)
const tab = ref<'event' | 'invitation'>('event')
const tabItems = computed(() => [
  { label: t('tabEvent'), value: 'event' as const },
  { label: t('tabInvitation'), value: 'invitation' as const },
])
// the disclosure's row names what's set inside, so nothing set is out of sight
const getMoreSummary = (slug: string) => {
  const guestCountMaximum = form.getFieldValue('guestCountMaximum')

  return [
    ...(slug ? [t('moreSummarySlug', { slug })] : []),
    ...(guestCountMaximum &&
    form.getFieldValue('visibility') === EventVisibility.Public
      ? [t('moreSummaryGuestCountMaximum', { count: guestCountMaximum })]
      : []),
  ].join(', ')
}
const isSlugCustom = ref(false)
const isSignInDrawerOpen = ref(false)
const signInReason = ref<'photo' | 'save'>('save')

// api data
const createEventMutation = useMutation(
  graphql(`
    mutation CreateEvent($input: CreateEventInput!) {
      createEvent(input: $input) {
        event {
          id
          rowId
        }
      }
    }
  `),
)
const updateEventMutation = useMutation(
  graphql(`
    mutation updateEventByRowId($input: UpdateEventByRowIdInput!) {
      updateEventByRowId(input: $input) {
        event {
          addressByAddressId {
            city
            country
            id
            line1
            line2
            location {
              latitude
              longitude
            }
            name
            postalCode
            region
            rowId
          }
          description
          end
          feedbackDeadline
          guestCountMaximum
          id
          invitationText
          isInPerson
          isRemote
          name
          slug
          start
          timeZone
          url
          visibility
        }
      }
    }
  `),
)
const createAddressMutation = useMutation(
  graphql(`
    mutation CreateAddress($input: CreateAddressInput!) {
      createAddress(input: $input) {
        address {
          rowId
        }
      }
    }
  `),
)
const updateAddressByRowIdMutation = useMutation(
  graphql(`
    mutation UpdateAddressByRowId($input: UpdateAddressByRowIdInput!) {
      updateAddressByRowId(input: $input) {
        address {
          rowId
        }
      }
    }
  `),
)
const createEventCategoryMappingMutation = useMutation(
  graphql(`
    mutation CreateEventCategoryMapping(
      $input: CreateEventCategoryMappingInput!
    ) {
      createEventCategoryMapping(input: $input) {
        eventCategoryMapping {
          categoryId
          eventByEventId {
            id
          }
          id
        }
      }
    }
  `),
)
const deleteEventCategoryMappingByEventIdAndCategoryIdMutation = useMutation(
  graphql(`
    mutation DeleteEventCategoryMappingByEventIdAndCategoryId(
      $input: DeleteEventCategoryMappingByEventIdAndCategoryIdInput!
    ) {
      deleteEventCategoryMappingByEventIdAndCategoryId(input: $input) {
        deletedEventCategoryMappingId
        eventCategoryMapping {
          eventByEventId {
            id
          }
          id
        }
      }
    }
  `),
)
const createEventFormatMappingMutation = useMutation(
  graphql(`
    mutation CreateEventFormatMapping($input: CreateEventFormatMappingInput!) {
      createEventFormatMapping(input: $input) {
        eventFormatMapping {
          eventByEventId {
            id
          }
          formatId
          id
        }
      }
    }
  `),
)
const deleteEventFormatMappingByEventIdAndFormatIdMutation = useMutation(
  graphql(`
    mutation DeleteEventFormatMappingByEventIdAndFormatId(
      $input: DeleteEventFormatMappingByEventIdAndFormatIdInput!
    ) {
      deleteEventFormatMappingByEventIdAndFormatId(input: $input) {
        deletedEventFormatMappingId
        eventFormatMapping {
          eventByEventId {
            id
          }
          id
        }
      }
    }
  `),
)
const createEventUploadMutation = useMutation(
  graphql(`
    mutation CreateEventUpload($input: CreateEventUploadInput!) {
      createEventUpload(input: $input) {
        eventUpload {
          eventByEventId {
            id
          }
          id
        }
      }
    }
  `),
)
const deleteEventUploadByRowIdMutation = useMutation(
  graphql(`
    mutation DeleteEventUploadByRowId($input: DeleteEventUploadByRowIdInput!) {
      deleteEventUploadByRowId(input: $input) {
        deletedEventUploadId
        eventUpload {
          eventByEventId {
            id
          }
          id
        }
      }
    }
  `),
)
// only the most recent events are offered, until a template library replaces
// this choice (https://github.com/maevsi/vibetype/issues/2953)
const invitationTextsQuery = useQuery({
  query: graphql(`
    query EventInvitationTexts($createdBy: UUID!, $first: Int!) {
      allEvents(
        condition: { createdBy: $createdBy }
        first: $first
        orderBy: [START_DESC]
      ) {
        nodes {
          id
          invitationText
          name
          rowId
        }
      }
    }
  `),
  pause: computed(() => !store.signedInAccountId),
  variables: computed(() => ({
    createdBy: store.signedInAccountId || '',
    first: ITEMS_PER_PAGE_LARGE,
  })),
})
const api = await useApiData([
  createAddressMutation,
  createEventMutation,
  updateAddressByRowIdMutation,
  updateEventMutation,
  createEventCategoryMappingMutation,
  deleteEventCategoryMappingByEventIdAndCategoryIdMutation,
  createEventFormatMappingMutation,
  deleteEventFormatMappingByEventIdAndFormatIdMutation,
  createEventUploadMutation,
  deleteEventUploadByRowIdMutation,
])

// slug validation
const validateEventSlugFn = async (value: string) => {
  if (!value || !store.signedInAccountId) return false
  if (value === event?.slug) return false

  try {
    const result = await getEventByCreatedByAndSlug({
      $urql: useNuxtApp().$urql,
      createdBy: store.signedInAccountId || '',
      slug: value,
    })
    return !!result
  } catch {
    return true
  }
}

// publication
const publicationStateInitial = event?.rowId
  ? getEventPublicationState(event)
  : undefined
// an already published event keeps its original publication time
const isLiveExisting = publicationStateInitial === 'published'
const getPublishedAt = (value: {
  publication: 'draft' | 'now' | 'schedule'
  publishedAt: string
}) =>
  value.publication === 'draft'
    ? null
    : value.publication === 'schedule'
      ? value.publishedAt
      : isLiveExisting
        ? event?.publishedAt
        : new Date().toISOString()

// form
const formSchema = z
  .object({
    address: z.custom<AddressFields>(),
    categoryIds: z.array(z.string()),
    description: SCHEMA_EVENT_DESCRIPTION_OPTIONAL,
    end: z.string(),
    feedbackDeadline: z.string(),
    formatIds: z.array(z.string()),
    guestCountMaximum: z.string(),
    headerImageStorageKey: z.string(),
    headerImageUploadId: z.string(),
    invitationText: SCHEMA_EVENT_INVITATION_TEXT_OPTIONAL,
    isInPerson: z.boolean(),
    isRemote: z.boolean(),
    location: z.custom<{ latitude: number; longitude: number } | null>(),
    locationName: SCHEMA_EVENT_LOCATION_NAME_OPTIONAL,
    name: SCHEMA_EVENT_NAME_REQUIRED,
    publication: z.enum(['draft', 'now', 'schedule']),
    publishedAt: z.string(),
    rowId: z.string(),
    slug: SCHEMA_EVENT_SLUG_REQUIRED,
    start: z.string().min(1),
    timeZone: z.string().min(1),
    url: SCHEMA_URL_HTTPS_OPTIONAL,
    visibility: z.enum(EventVisibility),
  })
  .superRefine((value, ctx) => {
    if (value.end && new Date(value.end) < new Date(value.start))
      ctx.addIssue({
        code: 'custom',
        message: t('validationEndAfterStart'),
        path: ['end'],
      })
    if (
      value.feedbackDeadline &&
      new Date(value.feedbackDeadline) > new Date(value.start)
    )
      ctx.addIssue({
        code: 'custom',
        message: t('validationFeedbackDeadlineBeforeStart'),
        path: ['feedbackDeadline'],
      })
    if (REGEX_INVITATION_TEXT_BRACE_INVALID.test(value.invitationText))
      ctx.addIssue({
        code: 'custom',
        message: t('validationInvitationTextBrace'),
        path: ['invitationText'],
      })
    if (
      value.publication === 'schedule' &&
      (!value.publishedAt || new Date(value.publishedAt) <= new Date())
    )
      ctx.addIssue({
        code: 'custom',
        message: t('validationPublishedAtFuture'),
        path: ['publishedAt'],
      })
  })

const syncEventCategoryMappings = async ({
  eventId,
  originalCategoryIds,
  selectedCategoryIds,
}: {
  eventId: string
  originalCategoryIds: string[]
  selectedCategoryIds: string[]
}) => {
  const results = await Promise.all([
    ...selectedCategoryIds
      .filter((categoryId) => !originalCategoryIds.includes(categoryId))
      .map((categoryId) =>
        createEventCategoryMappingMutation.executeMutation({
          input: { eventCategoryMapping: { categoryId, eventId } },
        }),
      ),
    ...originalCategoryIds
      .filter((categoryId) => !selectedCategoryIds.includes(categoryId))
      .map((categoryId) =>
        deleteEventCategoryMappingByEventIdAndCategoryIdMutation.executeMutation(
          { input: { categoryId, eventId } },
        ),
      ),
  ])

  return results.every((result) => !result.error)
}
const syncEventFormatMappings = async ({
  eventId,
  originalFormatIds,
  selectedFormatIds,
}: {
  eventId: string
  originalFormatIds: string[]
  selectedFormatIds: string[]
}) => {
  const results = await Promise.all([
    ...selectedFormatIds
      .filter((formatId) => !originalFormatIds.includes(formatId))
      .map((formatId) =>
        createEventFormatMappingMutation.executeMutation({
          input: { eventFormatMapping: { eventId, formatId } },
        }),
      ),
    ...originalFormatIds
      .filter((formatId) => !selectedFormatIds.includes(formatId))
      .map((formatId) =>
        deleteEventFormatMappingByEventIdAndFormatIdMutation.executeMutation({
          input: { eventId, formatId },
        }),
      ),
  ])

  return results.every((result) => !result.error)
}

// header image
const headerImageOriginal = computed(() =>
  event?.eventUploadsByEventId?.nodes.find((node) => node.isHeaderImage),
)
const isUploadPickerOpen = ref<boolean>()
const onHeaderImageSelect = ({
  rowId,
  storageKey,
}: {
  rowId: string
  storageKey: string
}) => {
  form.setFieldValue('headerImageUploadId', rowId)
  form.setFieldValue('headerImageStorageKey', storageKey)
}
// an upload needs an account, which signing in or registering makes
const selectHeaderImage = () => {
  if (store.signedInAccountId) {
    isUploadPickerOpen.value = true
    return
  }

  signInReason.value = 'photo'
  isSignInDrawerOpen.value = true
}
const removeHeaderImage = () => {
  form.setFieldValue('headerImageUploadId', '')
  form.setFieldValue('headerImageStorageKey', '')
}
// the original is deleted first, as an event can have one header image only
const syncHeaderImage = async (eventId: string) => {
  const original = headerImageOriginal.value
  const uploadId = form.getFieldValue('headerImageUploadId')

  if (uploadId === original?.uploadByUploadId?.rowId) return true

  if (original) {
    const result = await deleteEventUploadByRowIdMutation.executeMutation({
      input: { rowId: original.rowId },
    })
    if (result.error) return false
  }

  if (!uploadId) return true

  const result = await createEventUploadMutation.executeMutation({
    input: { eventUpload: { eventId, isHeaderImage: true, uploadId } },
  })
  return !result.error
}

// location
const addressRowIdOriginal = event?.addressByAddressId?.rowId
const locationPositionInitial = event?.addressByAddressId?.location
  ? {
      latitude: event.addressByAddressId.location.latitude,
      longitude: event.addressByAddressId.location.longitude,
      zoomLevel: 15,
    }
  : undefined
const templateMap = useTemplateRef('map')
type LocationResult = {
  display_name: string
  lat: string
  lon: string
  place_id: number
} & Parameters<typeof getAddressFromNominatim>[0]
const fetchLocations = (q: string) =>
  $fetch<LocationResult[]>('/api/service/nominatim/search', {
    query: { 'accept-language': locale.value, q },
  })
const locationResults = ref<LocationResult[]>([])
const isLocationSearching = ref(false)
// Nominatim's usage policy forbids autocomplete, so the field only searches on the button or enter
const searchLocation = async (query: string) => {
  const q = query.trim()
  // the search endpoint rejects shorter queries
  if (q.length < 2 || isLocationSearching.value) return

  isLocationSearching.value = true

  try {
    locationResults.value = await fetchLocations(q)
    if (!locationResults.value.length) toast.info(t('locationNotFound'))
  } catch {
    toast.error(t('locationSearchError'))
  } finally {
    isLocationSearching.value = false
  }
}
const selectLocation = (result: LocationResult) => {
  locationResults.value = []
  templateMap.value?.map?.setView([Number(result.lat), Number(result.lon)], 15)
  onGeocode({ ...getAddressFromNominatim(result), label: result.display_name })
}
const onGeocode = (result: GeocodeResult) => {
  form.setFieldValue('locationName', result.name ?? result.label)
  // missing fields are null so that they clear what an earlier place left behind
  form.setFieldValue('address', {
    city: result.address.city ?? null,
    country: result.address.country ?? null,
    line1: result.address.line1 ?? null,
    line2: null,
    postalCode: result.address.postalCode ?? null,
    region: result.address.region ?? null,
  })
}
// an import names the place without its position, so the pin would stay on the default centre
const locationNameImported = event?.rowId
  ? undefined
  : !event?.addressByAddressId?.location &&
    event?.addressByAddressId?.name?.trim()
if (locationNameImported) {
  watch(
    () => templateMap.value?.map,
    async (map) => {
      if (!map) return

      try {
        const [result] = await fetchLocations(locationNameImported)
        if (!result) return

        map.setView([Number(result.lat), Number(result.lon)], 15)
        form.setFieldValue('address', getAddressFromNominatim(result).address)
      } catch {
        // the location field still lets the place be found by hand
      }
    },
    { once: true },
  )
}
const syncAddress = async (
  locationName: string,
): Promise<string | null | undefined> => {
  const trimmedLocationName = locationName.trim()

  if (!form.getFieldValue('isInPerson') || !trimmedLocationName) return null

  const mapCenter = templateMap.value?.mapCenter
  if (!mapCenter) return addressRowIdOriginal ?? null

  const position = form.getFieldValue('location')
  const location = position
    ? {
        type: 'Point' as const,
        coordinates: [position.longitude, position.latitude],
      }
    : null

  if (addressRowIdOriginal) {
    const result = await updateAddressByRowIdMutation.executeMutation({
      input: {
        addressPatch: {
          ...form.getFieldValue('address'),
          location,
          name: trimmedLocationName,
        },
        rowId: addressRowIdOriginal,
      },
    })
    return getResultData(result) ? addressRowIdOriginal : undefined
  }

  const result = await createAddressMutation.executeMutation({
    input: {
      address: {
        ...form.getFieldValue('address'),
        createdBy: store.signedInAccountId || '',
        location,
        name: trimmedLocationName,
      },
    },
  })
  return getResultData(result)?.createAddress?.address?.rowId
}

const form = useForm({
  defaultValues: {
    // a geocode replaces the stored fields, so they only change with a new search
    address: {
      city: event?.addressByAddressId?.city,
      country: event?.addressByAddressId?.country,
      line1: event?.addressByAddressId?.line1,
      line2: event?.addressByAddressId?.line2,
      postalCode: event?.addressByAddressId?.postalCode,
      region: event?.addressByAddressId?.region,
    } as AddressFields,
    categoryIds:
      event?.eventCategoryMappingsByEventId?.nodes
        .filter(isNeitherNullNorUndefined)
        .map((node) => node.categoryId) ?? [],
    description: (event?.description as string) ?? '',
    end: (event?.end as string) ?? '',
    feedbackDeadline: (event?.feedbackDeadline as string) ?? '',
    formatIds:
      event?.eventFormatMappingsByEventId?.nodes
        .filter(isNeitherNullNorUndefined)
        .map((node) => node.formatId) ?? [],
    guestCountMaximum: event?.guestCountMaximum
      ? String(event.guestCountMaximum)
      : '',
    headerImageStorageKey:
      headerImageOriginal.value?.uploadByUploadId?.storageKey ?? '',
    headerImageUploadId:
      headerImageOriginal.value?.uploadByUploadId?.rowId ?? '',
    invitationText: event?.invitationText ?? '',
    isInPerson: event?.isInPerson ?? false,
    isRemote: event?.isRemote ?? false,
    // an untouched map would store its default centre as the location
    location: (locationPositionInitial
      ? {
          latitude: locationPositionInitial.latitude,
          longitude: locationPositionInitial.longitude,
        }
      : null) as { latitude: number; longitude: number } | null,
    locationName: event?.addressByAddressId?.name ?? '',
    name: (event?.name as string) ?? '',
    publication: (publicationStateInitial === 'draft'
      ? 'draft'
      : publicationStateInitial === 'scheduled'
        ? 'schedule'
        : publicationStateInitial
          ? 'now'
          : (event?.publication ?? 'now')) as 'draft' | 'now' | 'schedule',
    publishedAt:
      publicationStateInitial === 'scheduled' ||
      (!publicationStateInitial && event?.publication === 'schedule')
        ? (event?.publishedAt ?? '')
        : '',
    rowId: (event?.rowId as string) ?? '',
    slug: (event?.slug as string) ?? '',
    start: (event?.start as string) ?? '',
    timeZone: event?.timeZone ?? (useTimeZone() || getLocalTimeZone()),
    url: (event?.url as string) ?? '',
    visibility:
      (event?.visibility as EventVisibility) ?? EventVisibility.Public,
  },
  validators: {
    onSubmit: formSchema,
  },
  onSubmit: async ({ value }) => {
    if (!store.signedInAccountId) {
      signInReason.value = 'save'
      isSignInDrawerOpen.value = true
      return
    }

    if (value.rowId) {
      // Edit
      const addressId = await syncAddress(value.locationName)
      if (addressId === undefined) return

      const result = await updateEventMutation.executeMutation({
        input: {
          rowId: value.rowId,
          eventPatch: {
            addressId,
            createdBy: store.signedInAccountId,
            description: value.description || null,
            end: value.end || null,
            feedbackDeadline: value.feedbackDeadline || null,
            guestCountMaximum: value.guestCountMaximum
              ? +value.guestCountMaximum
              : null,
            invitationText: value.invitationText || null,
            isInPerson: value.isInPerson,
            publishedAt: getPublishedAt(value),
            isRemote: value.isRemote,
            name: value.name || null,
            slug: value.slug || null,
            start: value.start || null,
            timeZone: value.timeZone || null,
            url: value.url || null,
            visibility: value.visibility || null,
          },
        },
      })

      if (!getResultData(result)) return

      const categoryMappingsSynced = await syncEventCategoryMappings({
        eventId: value.rowId,
        originalCategoryIds:
          event?.eventCategoryMappingsByEventId?.nodes
            .filter(isNeitherNullNorUndefined)
            .map((node) => node.categoryId) ?? [],
        selectedCategoryIds: value.categoryIds,
      })
      const formatMappingsSynced = await syncEventFormatMappings({
        eventId: value.rowId,
        originalFormatIds:
          event?.eventFormatMappingsByEventId?.nodes
            .filter(isNeitherNullNorUndefined)
            .map((node) => node.formatId) ?? [],
        selectedFormatIds: value.formatIds,
      })
      const headerImageSynced = await syncHeaderImage(value.rowId)
      if (
        !categoryMappingsSynced ||
        !formatMappingsSynced ||
        !headerImageSynced
      )
        return

      toast.success(t('eventUpdateSuccess'))
      // the saved values are the new baseline for unsaved changes
      form.reset(value)

      // the edit page loads the event by the slug in its url
      if (value.slug !== event?.slug && store.signedInUsername) {
        await navigateTo(
          localePath({
            name: 'event-edit-username-event_name',
            params: {
              username: store.signedInUsername,
              event_name: value.slug,
            },
          }),
          { replace: true },
        )
      }
    } else {
      // Add
      const addressId = await syncAddress(value.locationName)
      if (addressId === undefined) return

      const result = await createEventMutation.executeMutation({
        input: {
          event: {
            addressId,
            createdBy: store.signedInAccountId || '',
            description: value.description || null,
            end: value.end || null,
            feedbackDeadline: value.feedbackDeadline || null,
            guestCountMaximum: value.guestCountMaximum
              ? +value.guestCountMaximum
              : null,
            invitationText: value.invitationText || null,
            isInPerson: value.isInPerson,
            publishedAt: getPublishedAt(value),
            isRemote: value.isRemote,
            name: value.name || '',
            slug: value.slug || '',
            start: value.start || '',
            timeZone: value.timeZone,
            url: value.url || null,
            visibility: value.visibility || EventVisibility.Public,
          },
        },
      })

      const data = getResultData(result)
      if (!data) return

      const eventId = data.createEvent?.event?.rowId
      if (eventId) {
        const categoryMappingsSynced = await syncEventCategoryMappings({
          eventId,
          originalCategoryIds: [],
          selectedCategoryIds: value.categoryIds,
        })
        const formatMappingsSynced = await syncEventFormatMappings({
          eventId,
          originalFormatIds: [],
          selectedFormatIds: value.formatIds,
        })
        const headerImageSynced = await syncHeaderImage(eventId)
        if (
          !categoryMappingsSynced ||
          !formatMappingsSynced ||
          !headerImageSynced
        )
          return
      }

      toast.success(t('eventCreateSuccess'))
      removeEventDraftStored()

      if (!store.signedInUsername || !value.slug)
        throw new Error(
          'Aborting navigation: required data for path templating is missing!',
        )

      form.reset(value)
      await navigateTo(
        localePath({
          name: 'event-view-username-event_name',
          params: {
            username: store.signedInUsername,
            event_name: value.slug,
          },
        }),
        { replace: true },
      )
    }
  },
  onSubmitInvalid: focusFieldInvalid,
})

// signed out, the values are kept on the device, so leaving to sign in loses nothing
const isChanged = useFormLeaveConfirmation(form, () => !store.signedInAccountId)
const isEditChanged = computed(
  () => !!form.getFieldValue('rowId') && isChanged.value,
)
useBottomBar(isEditChanged)
const headerImageStorageKey = form.useStore(
  (state) => state.values.headerImageStorageKey,
)
const headerImageUploadId = form.useStore(
  (state) => state.values.headerImageUploadId,
)
const locationValue = form.useStore((state) => state.values.location)
// float noise from the map must not count as a change
const isSamePosition = (
  a: { lat: number; lng: number },
  b: { latitude: number; longitude: number },
) => Math.abs(a.lat - b.latitude) < 1e-9 && Math.abs(a.lng - b.longitude) < 1e-9
watch(
  () => templateMap.value?.mapCenter,
  (center) => {
    const location = form.getFieldValue('location')
    if (
      !center ||
      !templateMap.value?.isPositionSet ||
      (location && isSamePosition(center, location))
    )
      return

    form.setFieldValue('location', {
      latitude: center.lat,
      longitude: center.lng,
    })
  },
)
// a discard restores the stored position, which the map has to show again
watch(locationValue, (location) => {
  const map = templateMap.value?.map
  const center = templateMap.value?.mapCenter
  if (!location || !map || (center && isSamePosition(center, location))) return

  map.setView([location.latitude, location.longitude], map.getZoom())
})
const discard = () => form.reset()

// draft
// the values stay on the device while signed out, so they survive signing in, which usually leaves this page
const formValues = form.useStore((state) => state.values)
const saveDraft = () => {
  if (!store.signedInAccountId && !event?.rowId)
    setEventDraftStored(formValues.value)
}
watchDebounced(formValues, saveDraft, { debounce: 500, deep: true })
// the debounce would drop the last input of a visitor who leaves right away; an untouched form must not replace a stored draft that is yet to be restored into it
const saveDraftChanged = () => {
  if (isChanged.value) saveDraft()
}
onBeforeUnmount(saveDraftChanged)
useEventListener('pagehide', saveDraftChanged)
onMounted(() => {
  if (event && !event.rowId) saveDraft()
})

// time zone
const timeZoneOptions = Intl.supportedValuesOf('timeZone')
const showTimeZone = async () => {
  isTimeZoneShown.value = true
  await nextTick()
  document.getElementById('input-time-zone')?.focus()
}
// the entered wall-clock times stay and their instants shift, except for the publication, which is a moment independent of the event's place
const applyTimeZone = (field: AnyFieldApi, value: string) => {
  const timeZoneOld = timeZone.value

  for (const name of ['end', 'feedbackDeadline', 'start'] as const) {
    const instant = form.getFieldValue(name)

    if (!instant) continue

    form.setFieldValue(
      name,
      toDate(
        toCalendarDateTime(parseAbsolute(instant, timeZoneOld)),
        value,
      ).toISOString(),
    )
  }

  field.handleChange(value)
}

// methods
const dateTimeFormatter = (x?: string) =>
  x
    ? new Date(x).toLocaleString(locale.value, {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: timeZone.value,
      })
    : undefined
const getInvitationTextPreview = (template: string) =>
  getInvitationText({
    template,
    values: {
      event: form.getFieldValue('name') || t('invitationTextPreviewEvent'),
      link: `${requestUrl.origin}/…`,
      name: t('invitationTextPreviewName'),
      organizer: store.signedInUsername ?? '',
      start:
        dateTimeFormatter(form.getFieldValue('start')) ??
        dateTimeFormatter(now.value.toISOString()) ??
        '',
    },
  })
const insertInvitationTextPlaceholder = async (
  field: AnyFieldApi,
  placeholder: InvitationTextPlaceholder,
) => {
  const value = String(field.state.value ?? '')
  const insertion = getInvitationTextPlaceholder(placeholder)
  const textarea = document.getElementById('input-invitation-text')

  if (!(textarea instanceof HTMLTextAreaElement)) {
    field.handleChange(value + insertion)
    return
  }

  const { selectionEnd, selectionStart } = textarea
  field.handleChange(
    value.slice(0, selectionStart) + insertion + value.slice(selectionEnd),
  )

  await nextTick()
  textarea.focus()
  textarea.setSelectionRange(
    selectionStart + insertion.length,
    selectionStart + insertion.length,
  )
}
// the calendars compare whole days, as their bounds' time of day would otherwise disable the bounding day itself
const isoToCalendarDate = (value?: string) =>
  value ? toCalendarDate(parseAbsolute(value, timeZone.value)) : undefined
const isoToCalendarDateTime = (value?: string) =>
  value ? toCalendarDateTime(parseAbsolute(value, timeZone.value)) : undefined
const applyDateSelection = (field: AnyFieldApi, date?: DateValue) => {
  if (!date) {
    field.handleChange('')
    return
  }

  const time =
    isoToCalendarDateTime(field.state.value) ?? getDateTimeDefault(field.name)
  field.handleChange(
    toDate(toCalendarDateTime(date, time), timeZone.value).toISOString(),
  )
}
const applyTimeSelection = (field: AnyFieldApi, time?: TimeValue) => {
  if (!time) {
    field.handleChange('')
    return
  }

  const date =
    isoToCalendarDateTime(field.state.value) ?? getDateTimeDefault(field.name)
  field.handleChange(
    toDate(toCalendarDateTime(date, time), timeZone.value).toISOString(),
  )
}
// stays synchronous: lazily importing `slugify` here let a submit right after
// typing race the slug update, which silently dropped the save
const onInputName = (value: string, nameField: AnyFieldApi) => {
  nameField.handleChange(value)
  updateSlug()
}
// a slug typed by hand is kept until it is cleared
const onInputSlug = (value: string, slugField: AnyFieldApi) => {
  isSlugCustom.value = !!value
  slugField.handleChange(value)
}
const updateSlug = () => {
  if (isSlugCustom.value) return

  form.setFieldValue(
    'slug',
    slugify(form.getFieldValue('name') ?? '', {
      lower: true,
      strict: true,
    }),
  )
}

// computations
const timeZone = form.useStore((state) => state.values.timeZone)
const slug = form.useStore((state) => state.values.slug)
const nowCalendarDate = computed(() =>
  toCalendarDate(nowCalendarDateTime.value),
)
const invitationTextPlaceholderLabels = computed<
  Record<InvitationTextPlaceholder, string>
>(() => ({
  event: t('invitationTextPlaceholderEvent'),
  link: t('invitationTextPlaceholderLink'),
  name: t('invitationTextPlaceholderName'),
  organizer: t('invitationTextPlaceholderOrganizer'),
  start: t('invitationTextPlaceholderStart'),
}))
// each text once, as reused texts repeat across events
const invitationTextsPrevious = computed(() => {
  const texts = new Set<string>()

  return (invitationTextsQuery.data.value?.allEvents?.nodes ?? []).flatMap(
    (node) => {
      if (
        !node.invitationText ||
        node.rowId === event?.rowId ||
        texts.has(node.invitationText)
      )
        return []

      texts.add(node.invitationText)
      return [{ ...node, invitationText: node.invitationText }]
    },
  )
})
const nowCalendarDateTime = computed(() =>
  toCalendarDateTime(fromDate(now.value, timeZone.value)),
)
// what an empty field's picker starts from: the end two hours and the
// deadline right at the start, as most events last a couple of hours and
// responses rarely matter once they began; others the next full hour
const getDateTimeDefault = (name: string) => {
  const start = isoToCalendarDateTime(form.getFieldValue('start'))

  if (start && name === 'end') return start.add({ hours: 2 })
  if (start && name === 'feedbackDeadline') return start

  return nowCalendarDateTime.value
    .add({ hours: 1 })
    .set({ minute: 0, second: 0, millisecond: 0 })
}
const setDateTimeDefault = (field: AnyFieldApi) =>
  field.handleChange(
    toDate(getDateTimeDefault(field.name), timeZone.value).toISOString(),
  )
const isWarningStartPastShown = computed(() => {
  const start = form.getFieldValue('start')
  return !!start && new Date(start) < now.value
})
const errorMessages = computed(() =>
  api.value.errors
    ? getCombinedErrorMessages(api.value.errors, {
        [`postgres${MODERATION_ERROR_CODE}`]: t('globalErrorModerated'),
      })
    : undefined,
)

// `handleSubmit` silently drops a first attempt while a field is still
// validating, as the debounced slug check is right after the name changes
const submit = async () => {
  await form.validateAllFields('change')

  const invalidNames = Object.entries(form.state.fieldMeta)
    // fields stay untouched until `handleSubmit`, so validity alone tells which tab holds an error
    .filter(([, meta]) => meta && !meta.isValid)
    .map(([name]) => name)

  if (invalidNames.length) {
    // the first invalid field may sit on the hidden tab, where its error is not visible
    tab.value = invalidNames.every((name) => name === 'invitationText')
      ? 'invitation'
      : 'event'
  }

  await form.handleSubmit()
}
</script>

<i18n lang="yaml">
de:
  attendanceType: Anwesenheitstyp
  categories: Kategorien
  changesDiscard: Verwerfen
  changesUnsaved: Ungespeicherte Änderungen
  dateTimePlaceholder: Datum und Uhrzeit wählen
  description: Beschreibung
  end: Ende
  endAdd: Ende hinzufügen
  endClear: Ende entfernen
  eventCreate: Veranstaltung erstellen
  eventCreateSuccess: Veranstaltung erfolgreich erstellt.
  eventUpdate: Änderungen speichern
  eventUpdateSuccess: Aktualisiert
  feedbackDeadline: Rückmeldefrist
  feedbackDeadlineAdd: Rückmeldefrist hinzufügen
  feedbackDeadlineClear: Rückmeldefrist entfernen
  feedbackDeadlineHint: Ab diesem Zeitpunkt können Gäste ihre Rückmeldung nicht mehr ändern.
  formats: Formate
  headerImage: Titelbild
  headerImageAdd: Titelbild hinzufügen
  headerImageRemove: Entfernen
  headerImageReplace: Ändern
  headerImageSelect: Titelbild auswählen
  invitationText: Einladungstext
  invitationTextHint: Ersetzt beim Teilen einer Einladung den Standardtext. Platzhalter werden für jeden Gast ausgefüllt, und der Einladungslink wird angehängt, sofern der Text ihn nicht enthält.
  invitationTextPlaceholder: 'Du bist eingeladen! Hier ist Deine Einladung:'
  invitationTextPlaceholderEvent: Name der Veranstaltung
  invitationTextPlaceholderInsert: Platzhalter einfügen
  invitationTextPlaceholderLink: Einladungslink
  invitationTextPlaceholderName: Name des Gasts
  invitationTextPlaceholderOrganizer: Dein Nutzername
  invitationTextPlaceholderStart: Startzeit
  invitationTextPreview: Vorschau
  invitationTextPreviewEvent: Deine Veranstaltung
  invitationTextPreviewName: Alex
  invitationTextReuse: Text einer früheren Veranstaltung übernehmen
  isInPerson: vor Ort
  isRemote: digital
  location: Ort
  locationHint: Suche nach einer Adresse oder verschiebe die Karte, um den Ort zu bestimmen.
  locationNotFound: Nichts gefunden.
  locationPlaceholder: Adresse oder Ort suchen
  locationResults: Suchergebnisse
  locationSearch: Ort suchen
  locationSearchError: Die Adresssuche ist fehlgeschlagen. Bitte versuche es später erneut.
  maximumInviteeCount: Maximale Gästezahl
  moreSummaryGuestCountMaximum: höchstens {count} Gäste
  moreSummarySlug: 'Kennung im Link: {slug}'
  name: Name
  namePlaceholder: Willkommensfeier
  publication: Veröffentlichung
  publicationDraft: Als Entwurf speichern
  publicationDraftDescription: Nur du kannst die Veranstaltung sehen, bis du sie veröffentlichst.
  publicationNow: Jetzt veröffentlichen
  publicationNowDescription: Alle, die die Sichtbarkeit zulässt, sehen die Veranstaltung sofort.
  publicationPublished: Veröffentlicht
  publicationSchedule: Planen
  publicationScheduleDescription: Die Veranstaltung erscheint zur gewählten Zeit. Bis dahin kannst nur du sie sehen.
  publishedAt: Veröffentlichung am
  slug: Kennung im Link
  slugHint: Erscheint in der Adresse der Veranstaltung und darf nur Buchstaben, Ziffern und Bindestriche enthalten.
  start: Beginn
  tabEvent: Veranstaltung
  tabInvitation: Einladung
  tabsLabel: Bereiche des Formulars
  timeZone: Zeitzone
  timeZoneChange: Zeitzone ändern
  timeZoneDescription: Zeiten in {timeZone}.
  url: Weblink
  urlAdd: Weblink hinzufügen
  urlRemove: Weblink entfernen
  validationEndAfterStart: Das Ende darf nicht vor dem Beginn liegen.
  validationExistenceNone: Du hast bereits eine Veranstaltung mit der ID "{slug}" angelegt
  validationFeedbackDeadlineBeforeStart: Die Rückmeldefrist darf nicht nach dem Beginn liegen.
  validationInvitationTextBrace: Geschweifte Klammern dürfen nur die angebotenen Platzhalter umschließen.
  validationPublishedAtFuture: Wähle einen Zeitpunkt in der Zukunft.
  validationWarningNameChangeSlug: Wenn Du den Namen änderst, funktionieren bestehende Links zur Veranstaltung möglicherweise nicht mehr
  validationWarningSlugChange: Wenn Du die Kennung änderst, funktionieren bestehende Links zur Veranstaltung nicht mehr
  visibility: Sichtbarkeit
  visibilityPrivate: privat
  visibilityPrivateDescription: Nur eingeladene Gäste können diese Veranstaltung ansehen und daran teilnehmen.
  visibilityPublic: öffentlich
  visibilityPublicDescription: Alle können diese Veranstaltung finden, ansehen und daran teilnehmen.
en:
  attendanceType: Attendance type
  categories: Categories
  changesDiscard: Discard
  changesUnsaved: Unsaved changes
  dateTimePlaceholder: Pick date and time
  description: Description
  end: End
  endAdd: Add end
  endClear: Remove end
  eventCreate: Create event
  eventCreateSuccess: Event created successfully.
  eventUpdate: Save changes
  eventUpdateSuccess: Updated
  feedbackDeadline: RSVP deadline
  feedbackDeadlineAdd: Add RSVP deadline
  feedbackDeadlineClear: Remove RSVP deadline
  feedbackDeadlineHint: From this point in time on, guests can no longer change their response.
  formats: Formats
  headerImage: Cover image
  headerImageAdd: Add a cover photo
  headerImageRemove: Remove
  headerImageReplace: Change
  headerImageSelect: Select a cover image
  invitationText: Invitation text
  invitationTextHint: Replaces the default text when you share an invitation. Placeholders are filled in for each guest, and the invitation link is appended unless the text contains it.
  invitationTextPlaceholder: "You're invited! Here is your invitation:"
  invitationTextPlaceholderEvent: Event name
  invitationTextPlaceholderInsert: Insert placeholder
  invitationTextPlaceholderLink: Invitation link
  invitationTextPlaceholderName: Guest's name
  invitationTextPlaceholderOrganizer: Your username
  invitationTextPlaceholderStart: Start time
  invitationTextPreview: Preview
  invitationTextPreviewEvent: Your event
  invitationTextPreviewName: Alex
  invitationTextReuse: Use the text of an earlier event
  isInPerson: in person
  isRemote: remote
  location: Location
  locationHint: Search for an address or move the map to set the location.
  locationNotFound: Nothing found.
  locationPlaceholder: Search for an address or place
  locationResults: Search results
  locationSearch: Search location
  locationSearchError: The address search failed. Please try again later.
  maximumInviteeCount: Maximum guest count
  moreSummaryGuestCountMaximum: up to {count} guests
  moreSummarySlug: 'Link identifier: {slug}'
  name: Name
  namePlaceholder: Welcome Party
  publication: Publication
  publicationDraft: Save as draft
  publicationDraftDescription: Only you can see the event until you publish it.
  publicationNow: Publish now
  publicationNowDescription: Everyone the visibility allows can see the event right away.
  publicationPublished: Published
  publicationSchedule: Schedule
  publicationScheduleDescription: The event appears at the chosen time. Until then, only you can see it.
  publishedAt: Publication date
  slug: Link identifier
  slugHint: Appears in the event's address and may only contain letters, digits, and hyphens.
  start: Start
  tabEvent: Event
  tabInvitation: Invitation
  tabsLabel: Form sections
  timeZone: Time zone
  timeZoneChange: Change time zone
  timeZoneDescription: Times are in {timeZone}.
  url: Weblink
  urlAdd: Add weblink
  urlRemove: Remove weblink
  validationEndAfterStart: The end must not be before the start.
  validationExistenceNone: You have already created an event with id "{slug}"
  validationFeedbackDeadlineBeforeStart: The RSVP deadline must not be after the start.
  validationInvitationTextBrace: Curly braces may only enclose the offered placeholders.
  validationPublishedAtFuture: Choose a time in the future.
  validationWarningNameChangeSlug: If you change the name, existing links to the event may no longer work
  validationWarningSlugChange: If you change the identifier, existing links to the event will no longer work
  visibility: Visibility
  visibilityPrivate: private
  visibilityPrivateDescription: Only invited guests can view and join this event.
  visibilityPublic: public
  visibilityPublicDescription: Anyone can find, view and join this event.
</i18n>
