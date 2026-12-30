<template>
  <LayoutPage :hidden>
    <div class="flex flex-col gap-4">
      <AppStepProgress
        class="justify-start"
        :count="stepCount"
        :index="stepIndex"
      />
      <span class="text-heading-large text-balance">
        {{ t('title') }}
      </span>
      <div class="overflow-hidden rounded-card bg-surface-raised">
        <AppMap
          v-if="!hidden"
          ref="map"
          class="rounded-none"
          geocoder
          is-zoom-control-hidden
          :position-initial
        >
          <!-- the area's border, its diameter twice `MAP_CUTOUT_RADIUS_PIXELS` -->
          <div
            class="absolute top-1/2 left-1/2 size-70 -translate-1/2 rounded-full inset-ring-2 inset-ring-fg-1"
          />
          <div
            class="absolute top-1/2 left-1/2 size-4 -translate-1/2 rounded-full bg-inverse ring-3 ring-surface"
          />
        </AppMap>
      </div>
      <span v-if="mapCutoutRadiusInMeters" class="text-body">
        {{ t('radius', { radius: formattedRadius }) }}
      </span>
      <span class="text-body text-fg-2">
        {{ t('description') }}
      </span>
    </div>
    <template #bottom>
      <AppButton
        :aria-label="t('button')"
        class="w-full max-w-md"
        @click="save"
      >
        {{ t('button') }}
      </AppButton>
    </template>
  </LayoutPage>
</template>

<script setup lang="ts">
import { useMutation } from '@urql/vue'

import { graphql } from '~~/gql/generated'
import {
  getPreferenceEventLocationItem,
  useAllPreferenceEventLocationsQuery,
} from '~~/shared/utils/preference/eventLocation'

const { hidden, stepCount, stepIndex } = defineProps<{
  hidden: boolean
  stepCount: number
  stepIndex: number
}>()

const emit = defineEmits<{
  next: []
}>()

const { t, locale } = useI18n()

// api data
const allPreferenceEventLocationsQuery = useAllPreferenceEventLocationsQuery()
const createPreferenceEventLocationMutation = useMutation(
  graphql(`
    mutation CreatePreferenceEventLocation(
      $input: CreatePreferenceEventLocationInput!
    ) {
      createPreferenceEventLocation(input: $input) {
        preferenceEventLocation {
          ...PreferenceEventLocationItem
        }
      }
    }
  `),
)
const deletePreferenceEventLocationByRowIdMutation = useMutation(
  graphql(`
    mutation DeletePreferenceEventLocationByRowId(
      $input: DeletePreferenceEventLocationByRowIdInput!
    ) {
      deletePreferenceEventLocationByRowId(input: $input) {
        deletedPreferenceEventLocationId
      }
    }
  `),
)
const api = await useApiData([
  allPreferenceEventLocationsQuery,
  createPreferenceEventLocationMutation,
  deletePreferenceEventLocationByRowIdMutation,
])

// map - zoom level to radius
const EARTH_CIRCUMFERENCE_METERS = 40075016.686
const MAP_CUTOUT_RADIUS_PIXELS = 140
const MAP_TILE_SIZE_PIXELS = 256
const MAP_METERS_PER_PIXEL_AT_ZOOM_0 =
  EARTH_CIRCUMFERENCE_METERS / MAP_TILE_SIZE_PIXELS
const MAP_METERS_PER_PIXEL_AT = ({
  latitude,
  zoom,
}: {
  latitude: number
  zoom: number
}) =>
  (MAP_METERS_PER_PIXEL_AT_ZOOM_0 * Math.cos((latitude * Math.PI) / 180)) /
  Math.pow(2, zoom)
const templateMap = useTemplateRef('map')
const mapCutoutRadiusInMeters = computed(() => {
  const map = templateMap.value

  if (map?.mapCenter === undefined || map.mapZoom === undefined) return

  const metersPerPixel = MAP_METERS_PER_PIXEL_AT({
    latitude: map.mapCenter.lat,
    zoom: map.mapZoom,
  })

  return metersPerPixel * MAP_CUTOUT_RADIUS_PIXELS
})

// map - radius to zoom level
const positionInitial = ref<{
  latitude: number
  longitude: number
  zoomLevel: number
}>()
const getZoomLevelForRadius = ({
  latitude,
  radiusInMeters,
}: {
  latitude: number
  radiusInMeters: number
}) =>
  Math.log2(
    (EARTH_CIRCUMFERENCE_METERS * Math.cos((latitude * Math.PI) / 180)) /
      ((MAP_TILE_SIZE_PIXELS * radiusInMeters) / MAP_CUTOUT_RADIUS_PIXELS),
  )
const preferenceEventLocations = computed(
  () =>
    api.value.data.allPreferenceEventLocations?.nodes
      .map((item) => getPreferenceEventLocationItem(item))
      .filter(isNeitherNullNorUndefined) || [],
)
const preferenceEventLocationFirst = preferenceEventLocations.value[0]
if (preferenceEventLocationFirst) {
  positionInitial.value = {
    latitude: preferenceEventLocationFirst.location.latitude,
    longitude: preferenceEventLocationFirst.location.longitude,
    zoomLevel: getZoomLevelForRadius({
      latitude: preferenceEventLocationFirst.location.latitude,
      radiusInMeters: preferenceEventLocationFirst.radius,
    }),
  }
}

// map - formatters
const formatterKilometers = new Intl.NumberFormat(locale.value, {
  style: 'unit',
  unit: 'kilometer',
  unitDisplay: 'short',
  maximumFractionDigits: 0,
})
const formatterMeters = new Intl.NumberFormat(locale.value, {
  style: 'unit',
  unit: 'meter',
  unitDisplay: 'long',
  maximumFractionDigits: 0,
})
const formattedRadius = computed(() => {
  if (!mapCutoutRadiusInMeters.value) return null

  const radiusInKilometers = mapCutoutRadiusInMeters.value / 1000

  if (mapCutoutRadiusInMeters.value > 1000) {
    const value =
      radiusInKilometers < 25
        ? radiusInKilometers
        : radiusInKilometers <= 50
          ? Math.round(radiusInKilometers / 5) * 5
          : Math.round(radiusInKilometers / 50) * 50

    return formatterKilometers.format(value)
  } else {
    return formatterMeters.format(
      Math.round(mapCutoutRadiusInMeters.value / 50) * 50,
    )
  }
})

const store = useStore()
const save = async () => {
  if (!store.signedInAccountId) return

  const map = templateMap.value

  // without the map, as long as external content is not allowed, there is no area to store
  if (
    map?.mapCenter === undefined ||
    map.mapZoom === undefined ||
    mapCutoutRadiusInMeters.value === undefined
  ) {
    emit('next')
    return
  }

  for (const preferenceEventLocation of preferenceEventLocations.value) {
    const result =
      await deletePreferenceEventLocationByRowIdMutation.executeMutation({
        input: {
          rowId: preferenceEventLocation.rowId,
        },
      })

    if (!getResultData(result)) return
  }

  const result = await createPreferenceEventLocationMutation.executeMutation({
    input: {
      preferenceEventLocation: {
        createdBy: store.signedInAccountId,
        location: {
          type: 'Point',
          coordinates: [map.mapCenter.lng, map.mapCenter.lat],
        },
        radius: mapCutoutRadiusInMeters.value,
      },
    },
  })

  if (!getResultData(result)) return

  positionInitial.value = {
    latitude: map.mapCenter.lat,
    longitude: map.mapCenter.lng,
    zoomLevel: getZoomLevelForRadius({
      latitude: map.mapCenter.lat,
      radiusInMeters: mapCutoutRadiusInMeters.value,
    }),
  }

  emit('next')
}

const modelError = defineModel<Error>('error')
useApiErrorModel({
  errorModel: modelError,
  errors: () => api.value.errors,
})
</script>

<i18n lang="yaml">
de:
  button: Weiter
  description: "@.upper:{'globalSiteName'} schlägt Dir gelegentlich auch Veranstaltungen außerhalb dieses Gebiets vor, wenn sie für Dich relevant sind."
  radius: 'Umkreis: {radius}'
  title: Wo sollen wir nach Veranstaltungen für Dich suchen?
  # title: Finde lokale Veranstaltungen, die zu deinem Vibe passen.
en:
  button: Next
  description: "@.upper:{'globalSiteName'} suggests events outside of this area from time to time too when they're relevant for you."
  radius: 'Radius: {radius}'
  title: Where should we look for events for you?
  # title: Find local events that match your vibe.
</i18n>
