# Contributing to Our Project

First off, thank you for considering contributing to our project! 🎉 We’re excited to have you on board and appreciate the effort you're putting into making our project better. Whether you’re a seasoned developer or a newbie, we believe every contribution counts, and this guide will help you get started.

We put continuous effort into making the contribution process as simple as possible. Please follow the steps below, and if you ever get stuck, don’t hesitate to ask questions – we're here to help!


## Guidelines

### Git & GitHub

To get started with open-source contributions and to ensure a structured approach, check out [@dargmuesli's Contributing Guidelines](https://gist.github.com/dargmuesli/430b7d902a22df02d88d1969a22a81b5#contribution-workflow).

Whenever switching branches, it makes sense to run `pnpm install` while the development server is stopped. This prevents issues with dependencies as they tend to differ between all branches.

### Dependencies

Occasionally a dependency has to be held back, for example when a new release breaks the lint run over code that is actually fine.
Pin it with a [pnpm override](https://pnpm.io/settings#overrides) in `pnpm-workspace.yaml` and add a comment naming the upstream issue and the condition under which the pin can be dropped again.

An override on its own does not hold, though.
Renovate reads `pnpm-workspace.yaml` and will open a pull request that raises the pinned version straight back up, so disable the package in `.renovaterc.json` as well.

### Semantic Versioning

Read [@dargmuesli's guide on Semantic Versioning](https://gist.github.com/dargmuesli/430b7d902a22df02d88d1969a22a81b5#file-semantic-versioning-md) to find out how to correctly format pull request, issue and commit titles and how this necessity speeds up our development.

### Breaking changes

A change is breaking when it only works with something new from another service of the stack, for example a database function, a token claim or an environment variable that only a newer `sqitch`, `postgraphile` or `stack` release provides.
A new major release is how the stack learns that it has to deploy the other service first, so the change is breaking even when nothing changes for users.

1. Mark the pull request title with `!` and target `beta`.
1. State the requirement in the pull request body: the service, its minimum version, and what happens when it is missing.
1. Once merged, add the pull request to the draft release pull request from `beta` to `main` and extend its upgrade instructions.

Breaking changes stay on `beta` until the stack releases the majors of its services together.
The [release bundle document of `stack`](https://github.com/maevsi/stack/blob/main/docs/release-bundle.md) holds the rules that all services share, including the order in which their release pull requests are merged.

### Components

Components in `src/app/components/app/` follow the shadcn-vue components in `src/app/components/scn/`.

1. Wrap the shadcn-vue or reka-ui primitive if one exists.
1. Accept a `class` prop and merge it last with `cn`.
1. Set `data-slot` to the component's role, for example `button`.
1. Let attributes and native events fall through instead of redeclaring and re-emitting them.
1. Use `defineModel` for two-way bindings.
1. Express variants as `data-variant` and `data-size` attributes styled with `data-[variant=…]:` utilities instead of conditional class lists.

### Forms

Every field takes one of four presence levels, decided by asking these questions in order, where the first "yes" wins:

1. Is the field needed at all? If not, remove it.
1. Can the form not be saved without it? Then it is required: always visible, its label unmarked, its control carrying `required`.
1. Does it work without anyone touching it, and do most people never change it? Then it goes into the form's one `AppFieldMore` disclosure, whose summary slot names the values inside.
1. Do most people leave it empty, and does empty mean something clear, like "no end"? Then `AppFieldReveal` shows an "Add …" button in its place, and `AppFieldRemove` takes it back.
1. Otherwise it stays visible and its label is an `AppFieldLabel` with `is-optional`.

Further rules:

- A form whose fields are all optional marks none of them and says once what is needed.
- A field revealed through `AppFieldReveal` carries no "Optional" marker, since adding it was a choice.
- Switches, segmented controls and selects with a preselected value are never marked.
- Fields of which at least one is needed share a `FieldSet` that shows their error once.
- Labels take no typography of their own, and placeholders show an example, never the field's name or "Optional", except in the single-purpose sign-in steps.
- The submit button stays enabled, and `useForm`'s `onSubmitInvalid` is `focusFieldInvalid`, which moves focus to the first invalid field.

### Vue

To allow you and other developers to quickly navigate through Vue Single-File Components many `pages` and `components` in this repository share a common structure in `script setup` that's inspired by [Vue's Options API](https://vueschool.io/articles/vuejs-tutorials/options-api-vs-composition-api/).
Such structure should be migrated to use [`composable`s](https://nuxt.com/docs/guide/directory-structure/composables) as explained in [this video by Alexander Lichter](https://www.youtube.com/watch?v=iKaDFAxzJyw).

1. import-like and meta elements have to be added first without preceding comments
    1. `import`: like `import { x } from 'y'`
    1. `definePageMeta`
    1. `use`: like `const { x } = useNuxtApp()`

1. below, elements that define the data structure of a component **require separation by comments**
    1. `// data`: like `const x = ref(...)`
    1. `// api data`: like `const x = useXMutation()`
    1. `// computations`: like `const x = computed(() => y)`
    1. `// vuelidate`: rules and `const v$ = useVuelidate(rules, form)`
    1. `// methods`: use `const x = () => ...` instead of `function x() {...}`
    1. `// lifecycle`: like `onMounted()`, `watch()`, ... (in that order)
    1. `// initialization`: like `init()`, `useHeadDefault()`, ... (in that order)

If you find yourself adding empty lines to a Vue component's template to add structure to it, you should extract the separated parts into individual components.

### Playwright

We use [Playwright](https://playwright.dev/docs/intro) for end-to-end testing.
If your CI pipeline is failing because of incorrect test snapshots, `pnpm build` the application, update the snapshots using `pnpm test:e2e:docker:server:node:update` and commit the resulting changes if they match your expectation.

Pages backed by GraphQL data can't be tested against a real database in e2e tests, since Playwright's network mocking only intercepts requests made from the browser, not the server-side fetches Nuxt's SSR performs. Instead, when `NUXT_PUBLIC_VIO_IS_TESTING` is set (which the Playwright config always sets for its `webServer`), the app's GraphQL client is pointed at `server/api/test/service/postgraphile/graphql.get.ts`, a Nitro route that returns fixed, deterministic responses per `operationName` instead of talking to a real backend. If you're writing an e2e test for a page that queries GraphQL data, add a `case` for its operation name there rather than trying to mock the network in the test itself.

### Tailwind CSS

1. Follow [Tailwind's core concepts](https://tailwindcss.com/docs)
1. Use `flex` as spacing strategy, not `space-*` or `m-*` (except where this really doesn't make sense)

### TypeScript

1. Use `const` to define variables, not `let` (except where this really doesn't make sense)

### dargstack

Always do either frontend-only development using `pnpm dev` or fullstack development running [`maevsi/stack`](https://github.com/maevsi/stack).
You cannot run both at the same time as each development server writes different content to the `node_modules` directory.

When switching back from fullstack development to frontend-only development, `pnpm` will ask for permission to take back control of the dependency linking.
You can allow that.
