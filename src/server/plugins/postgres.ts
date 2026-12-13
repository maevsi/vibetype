import { definePlugin } from 'nitro'

export default definePlugin((nitroApp) => {
  nitroApp.hooks.hook('close', async () => {
    sql.end({ timeout: 5 })
  })
})
