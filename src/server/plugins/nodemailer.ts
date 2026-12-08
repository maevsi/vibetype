export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('close', () => {
    transporter.close()
  })
})
