<template>
  <div v-if="!isMounted" :class="cn('flex justify-center', classComputed)">
    <AppLoaderLogo class="size-8" />
  </div>
  <div v-else :class="cn('relative isolate', classComputed)">
    <!-- while fullscreen, the map moves to the body: in place, an ancestor's stacking context would keep it below the bottom navigation and the sticky bars -->
    <Teleport :disabled="!isFullscreen" to="body">
      <div
        :class="
          isFullscreen
            ? 'fixed inset-0 z-1500 bg-surface'
            : 'relative size-full'
        "
      >
        <div :id="templateIdMap" class="size-full" />
        <button
          v-if="isPreview && !isFullscreen"
          :aria-label="t('fullscreenOpen')"
          class="absolute inset-0 z-1000 cursor-zoom-in"
          type="button"
          @click="fullscreenControl?.setFullscreen(true)"
        />
        <Teleport v-if="overlayElement" :to="overlayElement">
          <slot />
        </Teleport>
        <div
          class="pointer-events-none absolute inset-x-4 bottom-4 z-1000 mx-auto w-fit max-w-full rounded-pill bg-black/70 px-4 py-2 text-center text-body-small text-white transition-opacity duration-300"
          :class="hint ? 'opacity-100' : 'opacity-0'"
          role="status"
        >
          {{ hint }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import {
  useMediaQuery,
  useMounted,
  useScrollLock,
  useTimeoutFn,
} from '@vueuse/core'

import type { Control, FullscreenControl, Map, LatLng, Marker } from 'leaflet'
import type { DeepReadonly, HtmlHTMLAttributes, WatchStopHandle } from 'vue'

import type { GeocodeResult } from '#shared/utils/address'

import { cn } from '@/utils/shadcn'

// leaflet takes its control and marker icons as markup, so these are Heroicons' outline paths
const getIcon = (path: string, className = 'size-6') =>
  `<svg aria-hidden="true" class="${className}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" viewBox="0 0 24 24"><path d="${path}"/></svg>`
const iconBack = getIcon('M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18')
const iconFullscreen = getIcon(
  'M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15',
)
const iconLocate = getIcon(
  'M7.5 3.75H6A2.25 2.25 0 0 0 3.75 6v1.5M16.5 3.75H18A2.25 2.25 0 0 1 20.25 6v1.5m0 9V18A2.25 2.25 0 0 1 18 20.25h-1.5m-9 0H6A2.25 2.25 0 0 1 3.75 18v-1.5M15 12a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
)
const iconPin = getIcon(
  'M15 10.5a3 3 0 1 1-6 0a3 3 0 0 1 6 0M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0',
  'size-5 -rotate-45',
)
const zoomControlOptions = {
  zoomInText: getIcon('M12 4.5v15m7.5-7.5h-15'),
  zoomOutText: getIcon('M5 12h14'),
}

export type AppMapEvent = {
  accountByCreatedBy?: { username: string } | null
  addressByAddressId?: {
    location?: {
      latitude: number
      longitude: number
    } | null
  } | null
  name: string
  slug?: string
}
export type AppMapProps = {
  events?: readonly DeepReadonly<AppMapEvent>[]
  geocoder?: boolean
  // a preview without controls or gestures until it is opened fullscreen
  isPreview?: boolean
  isZoomControlHidden?: boolean
  positionInitial?: {
    latitude: number
    longitude: number
    zoomLevel: number
  }
}
const {
  class: classProps = undefined,
  events = undefined,
  geocoder = undefined,
  isPreview = false,
  isZoomControlHidden = false,
  positionInitial = {
    latitude: 51.12421275782688,
    longitude: 10.283203125000002,
    zoomLevel: 6,
  },
} = defineProps<AppMapProps & { class?: HtmlHTMLAttributes['class'] }>()
const emit = defineEmits<{
  geocode: [result: GeocodeResult]
}>()
const isGeocodeListened = !!getCurrentInstance()?.vnode.props?.onGeocode
const classComputed = computed(() =>
  cn('h-96 w-full overflow-hidden rounded-large text-fg-1', classProps),
)

const templateIdMap = useId()
// a deep ref would wrap leaflet's internals in proxies, so removed markers keep their zoom listeners and throw on the next zoom, which leaves the remaining markers at their old positions
const map = shallowRef<Map>()
// leaflet isolates its container, so only an element inside it can lie between the tiles (z-index 400) and the controls (z-index 1000)
const overlayElement = ref<HTMLElement>()
const mapCenter = ref<LatLng>()
const mapZoom = ref<number>()
// stays false until the view differs from the initial one, so programmatic initial centring never counts as input
const isPositionSet = ref(false)

const { t, locale } = useI18n()
const colorMode = useColorMode()
const isMounted = useMounted()
const { isFeatureEnabled } = useFeatureFlags()
const { isAndroid } = usePlatform()
const localePath = useLocalePath()
const router = useRouter()

// two-finger and ctrl gestures keep the page scrollable, except in fullscreen where the map is the whole page
const isTouchDevice = useMediaQuery('(hover: none) and (pointer: coarse)')
const isFullscreen = ref(false)
const hint = ref<string>()
const { start: startHintTimeout, stop: stopHintTimeout } = useTimeoutFn(
  () => {
    hint.value = undefined
  },
  1500,
  { immediate: false },
)
const showHint = (message: string) => {
  hint.value = message
  stopHintTimeout()
  startHintTimeout()
}
let previewZoomControl: Control | undefined
const applyGestureHandling = () => {
  const mapLocal = map.value
  if (!mapLocal) return
  if (isPreview) {
    for (const handler of [
      mapLocal.boxZoom,
      mapLocal.doubleClickZoom,
      mapLocal.dragging,
      mapLocal.keyboard,
      mapLocal.pinchZoom,
      mapLocal.scrollWheelZoom,
    ])
      if (isFullscreen.value) handler.enable()
      else handler.disable()
    if (isFullscreen.value) previewZoomControl?.addTo(mapLocal)
    else {
      previewZoomControl?.remove()
      // an animated pan would still run while the map shrinks back into the page, undoing the recentring of `invalidateSize` in the fullscreen watch
      mapLocal.setView(
        [positionInitial.latitude, positionInitial.longitude],
        positionInitial.zoomLevel,
        { animate: false },
      )
    }
    fullscreenControl
      ?.getContainer()
      ?.classList.toggle('hidden', !isFullscreen.value)
    return
  }
  if (isTouchDevice.value && !isFullscreen.value) mapLocal.dragging.disable()
  else mapLocal.dragging.enable()
}
watch([isFullscreen, isTouchDevice], applyGestureHandling)
let fullscreenControl: FullscreenControl | undefined
const isScrollLocked = useScrollLock(import.meta.client ? document.body : null)
// a fullscreen map owns one history entry, so a back navigation, like the swipe gesture on phones, closes it instead of leaving the page behind it
const onPopState = () => {
  if (history.state?.map === templateIdMap) return

  fullscreenControl?.setFullscreen(false)
}
watch(isFullscreen, async (isFullscreenValue) => {
  isScrollLocked.value = isFullscreenValue
  if (isFullscreenValue) {
    history.pushState({ ...history.state, map: templateIdMap }, '')
    window.addEventListener('popstate', onPopState)
  } else {
    window.removeEventListener('popstate', onPopState)
    // only while the entry is still current, as a navigation away from the page must not be undone
    if (history.state?.map === templateIdMap) history.back()
  }
  // moving the map in the document drops its focus and leaves leaflet with the size of the old place
  await nextTick()
  map.value?.invalidateSize()
  fullscreenControl?.getContainer()?.querySelector('a')?.focus()
})
let locateControl: Control | undefined
let locateButton: HTMLAnchorElement | undefined
// leaflet translates its texts only when it renders them, so a locale change needs the controls re-added
watch(locale, () => {
  const mapLocal = map.value
  if (!mapLocal) return
  mapLocal.getContainer().setAttribute('aria-label', t('map'))
  mapLocal.zoomControl?.remove().addTo(mapLocal)
  fullscreenControl?.remove().addTo(mapLocal)
  if (locateButton) {
    locateButton.title = t('locate')
    locateButton.setAttribute('aria-label', t('locate'))
  }
})
// since Android 14 the app cannot ask for the location while the browser is in front, so a tap opens the app's `LocationPermissionActivity`, and app versions without it land on the store page to update
const openLocationPermission = () => {
  const fallbackUrl =
    'https://play.google.com/store/apps/details?id=si.maev.twa'
  window.location.href = `intent://location-permission#Intent;scheme=vibetype;package=si.maev.twa;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
}
const locate = () => {
  const mapLocal = map.value
  if (!mapLocal) return

  navigator.geolocation.getCurrentPosition(
    async ({ coords: { latitude, longitude } }) => {
      mapLocal.setView([latitude, longitude], 16)
      // the position may equal the initial centre, which the move handler would not count as input
      isPositionSet.value = true

      // without a listener the lookup would only spend a slot of the rate limit shared by all users
      if (!isGeocodeListened) return

      try {
        const result = await $fetch<{
          address?: Record<string, unknown>
          display_name?: string
          name?: string
        }>('/api/service/nominatim/reverse', {
          query: {
            'accept-language': locale.value,
            lat: latitude,
            lon: longitude,
          },
        })

        if (!result.display_name) throw new Error('no address found')

        emit('geocode', {
          ...getAddressFromNominatim(result),
          label: result.display_name,
        })
      } catch {
        toast.error(t('geocodeError'))
      }
    },
    ({ code, PERMISSION_DENIED, POSITION_UNAVAILABLE }) => {
      if (code === PERMISSION_DENIED && isAndroid) {
        toast.error(t('locateDeniedAndroid'), {
          action: { label: t('locateAllow'), onClick: openLocationPermission },
        })
        return
      }

      toast.error(
        code === PERMISSION_DENIED
          ? t('locateDenied')
          : code === POSITION_UNAVAILABLE
            ? t('locateUnavailable')
            : t('locateTimeout'),
      )
    },
    { timeout: 10000 },
  )
}
// built from elements, as event names are user input that must not become markup
const getMarkerPopup = (event: DeepReadonly<AppMapEvent>) => {
  const username = event.accountByCreatedBy?.username
  if (!username || !event.slug) {
    const name = document.createElement('span')
    name.textContent = event.name
    return name
  }
  const link = document.createElement('a')
  link.textContent = event.name
  link.href = router.resolve(
    localePath({
      name: 'event-view-username-event_name',
      params: { username, event_name: event.slug },
    }),
  ).href
  // the href keeps opening in a new tab possible, while a plain click stays in the app instead of reloading it
  link.addEventListener('click', (clickEvent) => {
    if (clickEvent.ctrlKey || clickEvent.metaKey || clickEvent.shiftKey) return
    clickEvent.preventDefault()
    navigateTo(link.getAttribute('href'))
  })
  return link
}
let stopMarkerWatch: WatchStopHandle | undefined
const initialize = async () => {
  const {
    Control,
    DivIcon,
    DomEvent,
    DomUtil,
    FullscreenControl,
    Map: LeafletMap,
    Marker,
    TileLayer,
    ZoomControl,
  } = await import('leaflet')
  const { MarkerClusterGroup } = await import('leaflet.markercluster')
  map.value = new LeafletMap(templateIdMap, {
    ...(isPreview
      ? {
          boxZoom: false,
          doubleClickZoom: false,
          dragging: false,
          keyboard: false,
          scrollWheelZoom: false,
          pinchZoom: false,
        }
      : {}),
    maxBounds: [
      [-90, -180],
      [90, 180],
    ],
    translate: (text) =>
      (
        ({
          'Enter fullscreen': t('enterFullscreen'),
          'Exit fullscreen': t('exitFullscreen'),
          Map: t('map'),
          'Zoom in': t('zoomIn'),
          'Zoom out': t('zoomOut'),
        }) as Record<string, string>
      )[text] ?? text,
    zoomControl: false,
  }).setView(
    [positionInitial.latitude, positionInitial.longitude],
    positionInitial.zoomLevel,
  ) // Kassel: 51.3144643, 9.4957866
  overlayElement.value = DomUtil.create(
    'div',
    'pointer-events-none absolute inset-0 z-500',
    map.value.getContainer(),
  )
  new TileLayer('/api/service/openstreetmap/tile/{z}/{x}/{y}.png', {
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map.value)
  if (!isZoomControlHidden && !isPreview)
    map.value.zoomControl = new ZoomControl(zoomControlOptions).addTo(map.value)
  // the native fullscreen API cannot keep the map while it moves to the body, so leaflet only fills the window
  // the map's credit stands in the lower left corner, below the controls
  map.value.attributionControl?.setPosition('bottomleft')
  fullscreenControl = new FullscreenControl({
    enterText: iconFullscreen,
    // a back arrow, as a back navigation closes the fullscreen map too
    exitText: iconBack,
    pseudo: true,
  }).addTo(map.value)
  if (isPreview) previewZoomControl = new ZoomControl(zoomControlOptions)

  if (geocoder) {
    const { GeoSearchControl, OpenStreetMapProvider } =
      await import('leaflet-geosearch')
    // the app's own endpoint caches and rate limits requests to the geocoding service, as its usage policy demands
    const provider = new OpenStreetMapProvider({
      params: { 'accept-language': locale.value },
      searchUrl: '/api/service/nominatim/search',
    })
    const geosearch = new GeoSearchControl({
      provider,
      // Nominatim's usage policy forbids autocomplete, so the control only searches on submit instead of suggesting while the user types.
      autoComplete: false,
      clearSearchLabel: t('clearSearch'),
      notFoundMessage: t('notFoundMessage'),
      position: 'topright',
      searchLabel: t('searchLabel'),
      showMarker: false,
      showResultListOnSubmit: true,
      // an always open bar has no toggle that could close it and drop the typed text instead of searching
      style: 'bar',
      theme: colorMode.value === 'dark' ? 'dark' : 'light',
      updateMap: false,
    })
    geosearch.addTo(map.value)
    // the bar has no search button, so touch keyboards label their enter key as the search
    geosearch.searchElement.input.enterKeyHint = 'search'
    // the control reads its texts when it is built, so refresh them when the locale changes
    watch(locale, (localeValue) => {
      provider.options.params = { 'accept-language': localeValue }
      geosearch.setLabels({
        clearSearchLabel: t('clearSearch'),
        notFoundMessage: t('notFoundMessage'),
        searchLabel: t('searchLabel'),
      })
    })
    watch(
      () => colorMode.value,
      (colorModeValue) =>
        geosearch.searchElement.container.classList.toggle(
          'leaflet-geosearch-theme-dark',
          colorModeValue === 'dark',
        ),
    )
    map.value.on('geosearch/error', () => toast.error(t('geocodeError')))
    map.value.on('geosearch/showlocation', (showLocationEvent) => {
      const { location } = showLocationEvent
      map.value?.setView([location.y, location.x], 13)
      emit('geocode', {
        ...getAddressFromNominatim(location.raw),
        label: location.label,
      })
    })
  }
  // the privacy policy does not cover reading the device position and sending it to the reverse geocoder yet
  if (
    // the event form searches in a field of its own, so its map has no search control but still takes the position
    (geocoder || isGeocodeListened) &&
    'geolocation' in navigator &&
    isFeatureEnabled('location-live').value
  ) {
    locateControl = new Control({ position: 'topleft' })
    locateControl.onAdd = () => {
      const container = DomUtil.create('div', 'leaflet-bar feature-preview')
      const button = DomUtil.create('a', '', container)
      button.href = '#'
      button.role = 'button'
      button.title = t('locate')
      button.setAttribute('aria-label', t('locate'))
      button.innerHTML = iconLocate
      const onActivate = (activateEvent: Event) => {
        activateEvent.preventDefault()
        locate()
      }
      DomEvent.on(button, 'click', onActivate)
      DomEvent.on(button, 'keydown', (keyboardEvent) => {
        if ((keyboardEvent as KeyboardEvent).key === ' ')
          onActivate(keyboardEvent)
      })
      DomEvent.disableClickPropagation(container)
      locateButton = button
      return container
    }
    locateControl.addTo(map.value)
  }

  // with one-finger dragging disabled, leaflet leaves `touch-action: pan-x pan-y` on the container, so one finger scrolls the page while two zoom and pan the map
  const container = map.value.getContainer()
  container.addEventListener(
    'wheel',
    (wheelEvent) => {
      if (
        isPreview ||
        isFullscreen.value ||
        wheelEvent.ctrlKey ||
        wheelEvent.metaKey
      )
        return
      // stopping only leaflet's zoom, not the default action, keeps the page scrolling
      wheelEvent.stopImmediatePropagation()
      showHint(
        t('hintWheel', {
          key: /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl',
        }),
      )
    },
    { capture: true, passive: true },
  )
  container.addEventListener(
    'touchmove',
    (touchEvent) => {
      if (isPreview || isFullscreen.value) return
      // `pan-x pan-y` lets the browser scroll the page with two fingers too, which cancels leaflet's pinch midway and moves the map under the fingers, so the map keeps those gestures to itself
      if (touchEvent.touches.length > 1) {
        if (touchEvent.cancelable) touchEvent.preventDefault()
        return
      }
      if (isTouchDevice.value) showHint(t('hintTouch'))
    },
    { passive: false },
  )
  map.value.on('enterfullscreen', () => {
    isFullscreen.value = true
  })
  map.value.on('exitfullscreen', () => {
    isFullscreen.value = false
  })
  applyGestureHandling()

  mapCenter.value = map.value.getCenter()
  mapZoom.value = map.value.getZoom()
  const centerInitial = map.value.getCenter()
  let isFitting = false
  map.value.on('move', () => {
    mapCenter.value = map.value?.getCenter()
    if (!isFitting && mapCenter.value && !mapCenter.value.equals(centerInitial))
      isPositionSet.value = true
  })
  map.value.on('zoomend', () => {
    mapZoom.value = map.value?.getZoom()
  })

  // a drop turned so that its sharp corner points at the place
  const icon = new DivIcon({
    className: '',
    html: `<span class="flex size-11 rotate-45 items-center justify-center rounded-[50%_50%_0_50%] bg-inverse text-on-inverse shadow-float">${iconPin}</span>`,
    iconAnchor: [22, 53],
    iconSize: [44, 44],
    popupAnchor: [0, -56],
  })
  // nearby markers merge into one that shows their count when zooming out, as overlapping pins would hide each other
  const markerLayer = new MarkerClusterGroup({
    clusterLabel: (cluster) => t('cluster', { count: cluster.getChildCount() }),
    iconCreateFunction: (cluster) =>
      new DivIcon({
        className:
          'flex! items-center justify-center rounded-full bg-surface text-body-small-emphasized text-fg-1 shadow-float tabular-nums dark:shadow-none dark:inset-ring dark:inset-ring-border',
        html: String(cluster.getChildCount()),
        iconSize: [36, 36],
      }),
    showCoverageOnHover: false,
  }).addTo(map.value)
  // events load page by page, so the markers follow the prop
  stopMarkerWatch = watch(
    () => events,
    (eventsCurrent) => {
      markerLayer.clearLayers()
      const markers: Marker[] = []
      const positions: [number, number][] = []
      for (const event of eventsCurrent ?? []) {
        const location = event.addressByAddressId?.location
        if (!location) continue
        positions.push([location.latitude, location.longitude])
        // leaflet makes the marker a keyboard button, so it needs the name of the event it marks
        const marker = new Marker([location.latitude, location.longitude], {
          icon,
          interactive: !isPreview,
          keyboard: !isPreview,
          title: event.name,
        })
        if (!isPreview) marker.bindPopup(() => getMarkerPopup(event))
        markers.push(marker)
      }
      markerLayer.addLayers(markers)
      if (!positions.length) return
      isFitting = true
      map.value?.fitBounds(positions, { maxZoom: 15, padding: [30, 30] })
      isFitting = false
    },
    { immediate: true },
  )
}

watch(
  isMounted,
  async (mounted) => {
    if (!mounted) return
    await nextTick()
    if (!map.value) await initialize()
  },
  { immediate: true },
)
// the marker watch starts after an await, so vue does not stop it with the component
onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState)
  stopMarkerWatch?.()
  overlayElement.value = undefined
  map.value?.remove()
})
defineExpose({ isPositionSet, map, mapCenter, mapZoom })
</script>

<style>
@import url('leaflet/dist/leaflet.css');
@import url('leaflet-geosearch/assets/css/leaflet.css');

/* the controls are round buttons floating on the map, the credit a pill in its corner and the tiles darkened in dark mode, as leaflet styles them only light */
.leaflet-container {
  background-color: var(--surface-raised);
  font: inherit;
}

.dark .leaflet-tile-pane {
  filter: invert(0.92) hue-rotate(180deg) saturate(0.8) brightness(0.95);
}

.leaflet-container .leaflet-top .leaflet-control {
  margin: 12px 12px 0;
}

.leaflet-container .leaflet-bottom .leaflet-control {
  margin: 0 12px 12px;
}

.leaflet-container .leaflet-top .leaflet-control + .leaflet-control {
  margin-top: 8px;
}

.leaflet-container .leaflet-bar {
  border: none;
  border-radius: 9999px;
}

.leaflet-container .leaflet-bar:not(.leaflet-control-geosearch) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.leaflet-container .leaflet-control-attribution {
  border-radius: 9999px;
  background-color: var(--surface-glass);
  padding: 2px 8px;
  color: var(--fg-2);
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}

.leaflet-container .leaflet-control-attribution a {
  color: inherit;
}

.leaflet-container .leaflet-popup-content-wrapper,
.leaflet-container .leaflet-popup-tip {
  background-color: var(--surface-sheet);
  box-shadow: var(--shadow-float-value);
  color: var(--fg-1);
}

.leaflet-container .leaflet-popup-content-wrapper {
  border-radius: 16px;
}

.leaflet-container .leaflet-popup-content {
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}

.leaflet-container .leaflet-popup-content a {
  color: var(--fg-1);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* the search bar takes the app's roles in light and dark, while its theme class keeps setting the color scheme */
.leaflet-container .leaflet-control-geosearch {
  --geosearch-background: var(--surface-sheet);
  --geosearch-border: var(--border);
  --geosearch-button-hover: var(--surface-sheet-raised-hover);
  --geosearch-divider: var(--border);
  --geosearch-hover: var(--surface-sheet-raised-hover);
  --geosearch-icon: var(--fg-2);
  --geosearch-muted: var(--fg-3);
  --geosearch-strong: var(--fg-1);
  --geosearch-text: var(--fg-1);
}

.leaflet-container .leaflet-geosearch-bar {
  margin-top: 12px;
}

.leaflet-container .leaflet-geosearch-bar form {
  border: none;
  border-radius: 16px;
  box-shadow: var(--shadow-float-value);
  padding: 0 16px;
}

/* 16px keeps phones from zooming into the field, and a transparent field and button keep the bar's corners and dark edge visible */
.leaflet-container .leaflet-geosearch-bar form input {
  height: 44px;
  background-color: transparent;
  font-size: 16px;
}

.leaflet-container .leaflet-geosearch-bar button.reset {
  background-color: transparent;
  line-height: 44px;
}

.leaflet-container .leaflet-bar a {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 9999px;
  background-color: var(--surface);
  box-shadow: var(--shadow-float-value);
  color: var(--fg-1);
  transition: background-color 100ms ease;
}

.dark .leaflet-container .leaflet-bar a {
  box-shadow: inset 0 0 0 1px var(--border);
}

.leaflet-container .leaflet-bar a:focus {
  background-color: var(--surface);
}

.leaflet-container .leaflet-bar a.leaflet-disabled {
  background-color: var(--surface);
  color: var(--fg-3);
}

@media (hover: hover) {
  .leaflet-container .leaflet-bar a:hover:not(.leaflet-disabled) {
    background-color: var(--surface-raised-hover);
  }
}

.leaflet-container .leaflet-bar a:active:not(.leaflet-disabled) {
  transform: scale(0.97);
}

.dark .leaflet-container .leaflet-popup-content-wrapper {
  box-shadow: inset 0 0 0 1px var(--border);
}

.dark .leaflet-container .leaflet-geosearch-bar form {
  box-shadow: inset 0 0 0 1px var(--border);
}
</style>

<i18n lang="yaml">
de:
  clearSearch: Suche leeren
  cluster: '{count} Veranstaltungen'
  enterFullscreen: Vollbild öffnen
  fullscreenOpen: Karte im Vollbild öffnen
  exitFullscreen: Vollbild beenden
  geocodeError: Die Adresssuche ist fehlgeschlagen. Bitte versuche es später erneut.
  hintTouch: Verschiebe die Karte mit zwei Fingern.
  hintWheel: Zoome die Karte mit {key} + Scrollen.
  locate: Meinen Standort verwenden
  locateDenied: Der Zugriff auf Deinen Standort wurde verweigert. Erlaube ihn in den Einstellungen Deines Browsers.
  locateAllow: Erlauben
  locateDeniedAndroid: Die App darf Deinen Standort noch nicht verwenden. Erlaube es und versuche es dann erneut.
  locateTimeout: Dein Standort konnte nicht rechtzeitig ermittelt werden. Bitte versuche es erneut.
  locateUnavailable: Dein Standort ist derzeit nicht verfügbar.
  map: Karte
  notFoundMessage: Nichts gefunden.
  searchLabel: Adresse eingeben
  zoomIn: Vergrößern
  zoomOut: Verkleinern
en:
  clearSearch: Clear search
  cluster: '{count} events'
  enterFullscreen: Enter fullscreen
  fullscreenOpen: Open the map in fullscreen
  exitFullscreen: Exit fullscreen
  geocodeError: The address search failed. Please try again later.
  hintTouch: Use two fingers to move the map.
  hintWheel: Hold {key} and scroll to zoom the map.
  locate: Use my current location
  locateDenied: Access to your location was denied. Allow it in your browser settings.
  locateAllow: Allow
  locateDeniedAndroid: The app may not use your location yet. Allow it, then try again.
  locateTimeout: Your location could not be determined in time. Please try again.
  locateUnavailable: Your location is currently unavailable.
  map: Map
  notFoundMessage: Nothing found.
  searchLabel: Enter address
  zoomIn: Zoom in
  zoomOut: Zoom out
</i18n>
