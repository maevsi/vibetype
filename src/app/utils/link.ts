const TRUSTED_HOSTS = ['vibetype.app', 'vibetype.de']

// sites of our own, including subdomains, open without the confirmation modal
export const getIsTrustedUrl = (url: string) => {
  const { hostname } = new URL(url)

  return TRUSTED_HOSTS.some(
    (host) => hostname === host || hostname.endsWith(`.${host}`),
  )
}

// links in `v-html` content bypass `AppLink`, so clicks on them are routed here:
// same-origin links navigate client-side instead of reloading the document, which would drop the Android app's platform header,
// and links leaving to untrusted sites get the confirmation modal; trusted sites and other schemes like `mailto:` keep their native behavior
export const getLinkNavigation = (href: string, origin: string) => {
  const url = new URL(href, origin)

  if (url.origin === origin)
    return { path: `${url.pathname}${url.search}${url.hash}` }

  if (/^(ftp|https?):$/.test(url.protocol) && !getIsTrustedUrl(url.href))
    return { url: url.href }
}
