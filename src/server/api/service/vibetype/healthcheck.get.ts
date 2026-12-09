export default defineEventHandler((event) => {
  event.res.headers.set('content-type', 'text/plain')
  return 'OK'
})
