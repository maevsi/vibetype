export default defineNuxtPlugin(() => {
  // the browser's own install prompt can cover the page's controls, and users should install the store apps instead of the web app
  window.addEventListener('beforeinstallprompt', (event) =>
    event.preventDefault(),
  )
})
