import { defineNuxtModule } from 'nuxt/kit'

// `@comark/vue` and `@nuxtjs/mdc` (pulled in by `@nuxt/content`) both
// auto-import `parseMarkdown` at equal priority, so unimport warns on every
// prepare and build; `comark`'s is imported explicitly where it's used.
// TODO: remove once `@comark/vue` stops colliding with `@nuxtjs/mdc`
const isNotComarkParse = (i?: { from?: string }) =>
  i?.from !== '@comark/vue/parse'

export default defineNuxtModule({
  meta: {
    name: 'comark-imports',
  },
  setup(_options, nuxt) {
    nuxt.hook('imports:extend', (imports) => {
      imports.splice(0, imports.length, ...imports.filter(isNotComarkParse))
    })
    nuxt.hook('nitro:config', ({ imports }) => {
      if (imports && imports.imports)
        imports.imports = imports.imports.filter(isNotComarkParse)
    })
  },
})
