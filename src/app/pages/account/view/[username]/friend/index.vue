<template>
  <Loader :api is-page>
    <AppError
      v-if="!account"
      :error="{ message: 'Account data missing', status: 404 }"
    />
    <template v-else>
      <LayoutTopBar>{{ title }}</LayoutTopBar>
      <LayoutPage>
        <AccountFriendshipList
          v-if="authentication.isSignedIn && isOwnProfile"
          :signed-in-account-id="authentication.signedInAccountId"
        />
        <AppAlert v-else-if="authentication.isSignedIn">
          {{ t('friendsPrivate') }}
        </AppAlert>
      </LayoutPage>
    </template>
  </Loader>
</template>

<script setup lang="ts">
// validation
await useSignInRequired()

// page
const authentication = useAuthentication()
const store = useStore()
const route = useRoute()
const { t } = useI18n()
const isOwnProfile = computed(
  () => store.signedInUsername === route.params.username,
)
const title = computed(() =>
  isOwnProfile.value
    ? t('titleOwn')
    : t('title', { username: route.params.username }),
)
useHeadDefault({ title })

// api data
const accountQuery = useApiQuery({
  query: accountByUsernameQuery,
  variables: {
    username: route.params.username,
  },
})
const api = await useApiData([accountQuery])
const account = computed(() => accountQuery.data.value?.accountByUsername)
</script>

<i18n lang="yaml">
de:
  friendsPrivate: Freunde sind nur für das Konto selbst sichtbar.
  title: Freunde von {username}
  titleOwn: Meine Freunde
en:
  friendsPrivate: Friends are only visible to the account itself.
  title: "{username}'s friends"
  titleOwn: My friends
</i18n>
