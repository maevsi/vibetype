import * as Sentry from '@sentry/nuxt'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useStore = defineStore(SITE_NAME, () => {
  const localePath = useLocalePath()
  const router = useRouter()
  const runtimeConfig = useRuntimeConfig()

  // const jwt = ref<string>() // we don't store the JWT itself for security reasons
  const jwtPayload = ref<Jwt>()
  const signedInAccountId = ref<string>()
  const signedInUsername = ref<string>()

  const jwtRemove = () => {
    jwtSet(undefined)
    Sentry.setUser(null)
  }

  const jwtSet = (jwtPayloadNew?: Jwt) => {
    const jwtPayloadValid =
      jwtPayloadNew?.exp !== undefined &&
      jwtPayloadNew.exp > Math.floor(Date.now() / 1000)
        ? jwtPayloadNew
        : undefined
    jwtPayload.value = jwtPayloadValid

    if (jwtPayloadValid?.role === `${SITE_NAME}_account`) {
      signedInAccountId.value = jwtPayloadValid.sub as string | undefined
      signedInUsername.value = jwtPayloadValid.username as string | undefined

      // the sign-out keeps clearing the user, so a disabled tracking never leaves stale user data on the sentry project
      if (runtimeConfig.public.sentry.features.userTracking) {
        Sentry.setUser({
          id: jwtPayloadValid.sub as string | undefined,
          username: jwtPayloadValid.username as string | undefined,
        })
      }
    } else {
      signedInAccountId.value = undefined
      signedInUsername.value = undefined

      Sentry.setUser(null)
    }
  }

  // the browser's history is the only one that also knows about its own back button, deep links and replaced redirects, while `back` is the previous in-app entry vue-router records in it
  // with a target, going back only counts when the previous entry is that target, as the page would be pushed on top of it otherwise
  const navigateBack = (target?: string) =>
    (
      target
        ? window.history.state?.back === target
        : window.history.state?.back
    )
      ? router.back()
      : navigateTo(
          target || localePath(signedInUsername.value ? 'dashboard' : 'index'),
          { replace: true },
        )

  return {
    jwtPayload,
    signedInAccountId,
    signedInUsername,
    jwtRemove,
    jwtSet,
    navigateBack,
  }
})
