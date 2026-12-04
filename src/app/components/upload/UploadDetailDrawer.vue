<template>
  <AppDrawer v-model="isOpen">
    <div class="flex flex-col gap-4 pb-2">
      <img
        v-if="upload.storageKey"
        :alt="name"
        class="max-h-64 w-full rounded-medium bg-surface-raised object-contain"
        :src="tusdFilesUrl + upload.storageKey"
        @load="onLoad"
      />
      <AppAlert v-else variant="error">{{ t('failed') }}</AppAlert>
      <form
        v-if="upload.storageKey"
        class="flex flex-col gap-2"
        @submit.prevent="onSave"
      >
        <Field>
          <FieldLabel :for="templateIdName">{{ t('name') }}</FieldLabel>
          <Input
            :id="templateIdName"
            v-model="name"
            :maxlength="UPLOAD_NAME_LENGTH_MAXIMUM"
            name="name"
            type="text"
          />
          <FieldDescription>{{ t('nameHint') }}</FieldDescription>
        </Field>
        <AppButton
          v-if="isNameDirty"
          :aria-label="t('save')"
          :disabled="!nameTrimmed"
          :loading="updateUploadMutation.fetching.value"
          type="submit"
          variant="secondary"
        >
          {{ t('save') }}
        </AppButton>
      </form>
      <dl
        v-if="upload.storageKey"
        class="grid grid-cols-3 gap-2 rounded-medium bg-surface-raised p-3"
      >
        <div class="flex flex-col gap-1">
          <dt class="text-caption text-fg-2">{{ t('size') }}</dt>
          <dd class="text-body-small">{{ bytesLabel(upload.sizeByte) }}</dd>
        </div>
        <div class="flex flex-col gap-1">
          <dt class="text-caption text-fg-2">{{ t('pixels') }}</dt>
          <dd class="text-body-small">{{ pixels ?? '-' }}</dd>
        </div>
        <div class="flex flex-col gap-1">
          <dt class="text-caption text-fg-2">{{ t('uploaded') }}</dt>
          <dd class="text-body-small">
            <AppTime
              :datetime="upload.createdAt"
              :options="{ dateStyle: 'medium' }"
            />
          </dd>
        </div>
      </dl>
      <div v-if="usages.length" class="flex flex-col gap-2">
        <span class="text-body">{{ t('usedAs') }}</span>
        <ul class="flex flex-col gap-1">
          <li v-for="usage in usages" :key="getUsageKey(usage)">
            <AppLink class="text-body-small" :to="getUsagePath(usage)">
              {{
                usage.kind === 'cover'
                  ? t('usageCover', { name: usage.eventName })
                  : t('usageProfilePicture')
              }}
            </AppLink>
          </li>
        </ul>
      </div>
      <AppAlert v-if="error" variant="error">{{ error.message }}</AppAlert>
    </div>
    <template #title>{{ upload.name ?? t('unnamed') }}</template>
    <template #footer>
      <AppButton
        v-if="upload.storageKey && !isProfilePicture"
        :aria-label="t('useAsProfilePicture')"
        :loading="profilePictureSetMutation.fetching.value"
        @click="onProfilePictureSet"
      >
        {{ t('useAsProfilePicture') }}
      </AppButton>
      <AppButton
        v-if="upload.storageKey"
        :aria-label="t('download')"
        variant="secondary"
        @click="onDownload"
      >
        {{ t('download') }}
      </AppButton>
      <AppButton
        :aria-label="t('delete')"
        variant="secondary-critical"
        @click="emit('delete')"
      >
        {{ t('delete') }}
      </AppButton>
    </template>
  </AppDrawer>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'

const { upload } = defineProps<{
  upload: UploadListItem
}>()

const emit = defineEmits<{
  changed: []
  delete: []
}>()

const { t } = useI18n()
const bytesLabel = useUploadBytesLabel()
const localePath = useLocalePath()
const store = useStore()
const templateIdName = useId()
const tusdFilesUrl = useTusdFilesUrl()

// data
const error = ref<Error>()
const isOpen = defineModel<boolean>('open')
const name = ref(upload.name ?? '')
const pixels = ref<string>()

// api data
const profilePictureSetMutation = useMutation(
  graphql(`
    mutation ProfilePictureSet($input: ProfilePictureSetInput!) {
      profilePictureSet(input: $input) {
        clientMutationId
      }
    }
  `),
)
const updateUploadMutation = useMutation(
  graphql(`
    mutation UpdateUploadName($input: UpdateUploadByRowIdInput!) {
      updateUploadByRowId(input: $input) {
        upload {
          id
          name
          rowId
        }
      }
    }
  `),
)

// computations
const isNameDirty = computed(() => nameTrimmed.value !== (upload.name ?? ''))
const isProfilePicture = computed(() =>
  usages.value.some((usage) => usage.kind === 'profilePicture'),
)
const nameTrimmed = computed(() => name.value.trim())
const usages = computed(() => getUploadUsages(upload))

// methods
const getUsageKey = (usage: UploadUsage) =>
  usage.kind === 'cover' ? `cover:${usage.eventSlug}` : usage.kind
const getUsagePath = (usage: UploadUsage) =>
  usage.kind === 'cover' && usage.username
    ? localePath({
        name: 'event-view-username-event_name',
        params: { event_name: usage.eventSlug, username: usage.username },
      })
    : localePath({
        name: 'account-view-username',
        params: { username: store.signedInUsername ?? '' },
      })
// same-origin, as browsers ignore the download name of a cross-origin link
const onDownload = () => {
  const anchor = document.createElement('a')

  anchor.download = `${nameTrimmed.value || upload.rowId}.jpg`
  anchor.href = `/api/service/tusd/files/${upload.storageKey}`
  anchor.click()
}
const onLoad = (event: Event) => {
  if (!(event.target instanceof HTMLImageElement)) return

  pixels.value = `${event.target.naturalWidth} × ${event.target.naturalHeight}`
}
const onProfilePictureSet = async () => {
  error.value = undefined

  const result = await profilePictureSetMutation.executeMutation({
    input: { uploadId: upload.rowId },
  })

  if (!getResultData(result)) {
    error.value = result.error ?? new Error(t('globalErrorNoData'))
    return
  }

  emit('changed')
  toast.success(t('profilePictureSaved'))
}
const onSave = async () => {
  if (!nameTrimmed.value || !isNameDirty.value) return

  error.value = undefined

  const result = await updateUploadMutation.executeMutation({
    input: { rowId: upload.rowId, uploadPatch: { name: nameTrimmed.value } },
  })

  if (!getResultData(result)) {
    error.value = result.error ?? new Error(t('globalErrorNoData'))
    return
  }

  name.value = nameTrimmed.value
  emit('changed')
}
</script>

<i18n lang="yaml">
de:
  delete: Löschen
  download: Herunterladen
  failed: Diese Datei wurde nicht vollständig hochgeladen. Lösche sie, um Platz zu schaffen.
  name: Name, nur für Dich sichtbar
  nameHint: Der Name erscheint nirgends bei anderen.
  pixels: Pixel
  profilePictureSaved: Profilbild gespeichert
  save: Name speichern
  size: Größe
  unnamed: Unbenanntes Bild
  uploaded: Hochgeladen
  useAsProfilePicture: Als Profilbild verwenden
  usageCover: 'Titelbild: {name}'
  usageProfilePicture: Profilbild
  usedAs: Verwendet als
en:
  delete: Delete
  download: Download
  failed: This file wasn't uploaded completely. Delete it to free up space.
  name: Name, only visible to you
  nameHint: Nobody else sees the name.
  pixels: Pixels
  profilePictureSaved: Profile picture saved
  save: Save name
  size: Size
  unnamed: Unnamed image
  uploaded: Uploaded
  useAsProfilePicture: Use as profile picture
  usageCover: 'Cover: {name}'
  usageProfilePicture: Profile picture
  usedAs: Used as
</i18n>
