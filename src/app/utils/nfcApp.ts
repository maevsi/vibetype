/** Links to the Android app's NFC screen for browsers without Web NFC, which loads `returnUrl` again with `nfcSerialNumber` or `nfcError` added, while app versions without that screen land on the store page to update. */
export const nfcAppUrl = ({
  returnUrl,
  writeUrl,
}: {
  returnUrl: string
  writeUrl?: string
}) => {
  const query = new URLSearchParams({ return: returnUrl })
  if (writeUrl) query.set('write', writeUrl)
  const fallbackUrl =
    'https://play.google.com/store/apps/details?id=si.maev.twa'
  return `intent://nfc?${query}#Intent;scheme=vibetype;package=si.maev.twa;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
}
