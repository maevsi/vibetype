import type { NuxtError } from '#app'

export const showAppError = (error: string | Partial<NuxtError>) => {
  showError(error)

  // client errors like a missing event are expected, `showError` defaults to 500 for the rest
  if (typeof error === 'string' || (error.status ?? 500) >= 500)
    console.error(error)
}

// shows the error page once the getter returns an error, as a computed like a
// page's title must stay free of side effects, which Vue may skip or repeat
export const useAppErrorWatch = (
  getError: () => string | Partial<NuxtError> | undefined,
) =>
  watch(
    getError,
    (error) => {
      if (error) showAppError(error)
    },
    { immediate: true },
  )
