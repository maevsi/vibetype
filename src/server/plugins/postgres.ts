export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('close', async () => {
    sql.end({ timeout: 5 })
  })
})
