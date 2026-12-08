export const defineEventOgImage = ({
  alt,
  event,
}: {
  alt: string
  event?: {
    accountByCreatedBy?: {
      displayName?: string | null
      username: string
    } | null
    addressByAddressId?: { name: string } | null
    description?: string | null
    eventUploadsByEventId?: Parameters<
      typeof getEventHeaderImageStorageKey
    >[0]['eventUploadsByEventId']
    name: string
    start?: string | null
    timeZone: string
  } | null
}) => {
  const { locale } = useI18n({ useScope: 'global' })
  const headerImageStorageKey = event
    ? getEventHeaderImageStorageKey(event)
    : undefined

  defineOgImage(
    'Event.takumi',
    event
      ? {
          displayName: event.accountByCreatedBy?.displayName || undefined,
          description: event.description
            ? getStringTruncated({
                string: getTextFromHtml(event.description),
                limit: 200,
                isLastWordIncluded: true,
              })
            : undefined,
          image: headerImageStorageKey
            ? // same-origin, as the renderer's request to the public tusd url can be refused on its way out of the server
              `/api/service/tusd/files/${headerImageStorageKey}`
            : `/assets/static/images/event/${getHeroImageName(event.name)}.jpg`,
          locale: locale.value,
          location: event.addressByAddressId?.name,
          start: event.start || undefined,
          timeZone: event.timeZone,
          title: event.name,
          username: event.accountByCreatedBy?.username,
        }
      : {},
    { alt },
  )
}
