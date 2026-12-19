export const useCsrfImmediately = () => {
  // get csrf token
  const { csrf: csrfToken } = useCsrf()

  // early return if csrf cookie is already available
  const csrfCookieByRequest = useCookie(CSRF_COOKIE_NAME)
  if (csrfCookieByRequest.value) {
    return {
      csrfToken,
      csrfCookieValue: csrfCookieByRequest.value,
    }
  }

  // if csrf cookie is not available in the request, it might be available in the response (e.g. just set by the server)
  const requestEvent = useRequestEvent()
  const csrfCookieByResponse = getResponseCookie({
    name: CSRF_COOKIE_NAME,
    requestEvent,
  })
  if (csrfCookieByResponse) {
    return {
      csrfToken,
      csrfCookieValue: csrfCookieByResponse.value,
    }
  }

  throw new Error(
    'CSRF cookie is not set. Is it expected to be set in the current context?',
  )
}

// a csrf cookie or jwt created for the current request exists only in the
// response, so server-side requests must forward it, or the csrf token
// mismatches and the jwt's new claims are missing
export const useCsrfCookieHeader = () => {
  const requestEvent = useRequestEvent()
  return requestEvent ? getCookieHeaderCurrent({ requestEvent }) : undefined
}

export const useCsrfRequestFetch = createUseFetch((currentOptions) => {
  const { csrf } = useCsrf()
  const cookie = import.meta.server ? useCsrfCookieHeader() : undefined
  const requestEvent = import.meta.server ? useRequestEvent() : undefined
  return {
    headers: {
      ...toValue(currentOptions.headers),
      [CSRF_HEADER_NAME]: csrf,
      ...(cookie ? { cookie } : {}),
    },
    // a server-side request's cookies would otherwise stay in its internal response, so e.g. the session token renewed on each page load never reaches the browser, which signs the visitor out once the token from the sign-in expires
    ...(requestEvent
      ? {
          onResponse: ({ response }: { response: Response }) => {
            const setCookies = response.headers.getSetCookie()
            for (const setCookie of setCookies)
              requestEvent.res.headers.append('set-cookie', setCookie)
          },
        }
      : {}),
  }
})
