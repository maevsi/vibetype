# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
# check=skip=SecretsUsedInArgOrEnv

# the image whose skew protection storage seeds this build
ARG SKEW_PROTECTION_SOURCE_IMAGE=ghcr.io/maevsi/vibetype:latest@sha256:d59c7f3b4bf03431203733886d0869279c5eb94fa6c80300eb107843f7500e08

# <DEPENDENCIES>
FROM ghcr.io/maevsi/postgraphile:3.9.9@sha256:7a4e7e20c43ff44902aa92ce130bab41af2cad2982258fa147e43a2b0b8497b9
FROM ghcr.io/maevsi/sqitch:15.10@sha256:e255d2951278a4f74df06848c0467db118169021f919f5d3c1254cbaf61395e9
# </DEPENDENCIES>

FROM ${SKEW_PROTECTION_SOURCE_IMAGE} AS skew-protection-source

#############
# Create base image.

FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base-image

# The `CI` environment variable must be set for pnpm to run in headless mode
ENV CI=true

WORKDIR /srv/app/

# renovate: datasource=repology depName=alpine_3_25/git
ARG GIT_VERSION="2.56.1-r0"
# renovate: datasource=repology depName=alpine_3_25/tini
ARG TINI_VERSION="0.19.0-r3"
# renovate: datasource=repology depName=alpine_edge/mkcert
ARG MKCERT_VERSION="1.4.4-r31"
RUN --mount=type=cache,id=apk-cache,target=/var/cache/apk \
    apk update \
    && apk add \
      git="${GIT_VERSION}" \
      tini="${TINI_VERSION}" \
    && apk add --repository=https://dl-cdn.alpinelinux.org/alpine/edge/testing \
      mkcert="${MKCERT_VERSION}" \
    && npm i -g pnpm


#############
# Serve Nuxt in development mode.

FROM base-image AS development

ENV CI=false

RUN mkdir \
      /srv/.pnpm-store \
      /srv/app/node_modules \
    && chown node:node \
      /srv/.pnpm-store \
      /srv/app/node_modules

VOLUME /srv/.pnpm-store
VOLUME /srv/app
VOLUME /srv/app/node_modules

# hadolint ignore=DL3066
USER node

# tini forwards stop signals, which the pnpm wrapper on PID 1 does not pass on.
ENTRYPOINT ["/sbin/tini", "--", "/srv/app/docker-entrypoint.sh"]
CMD ["pnpm", "run", "--dir", "src", "dev", "--host", "0.0.0.0"]
EXPOSE 3000

HEALTHCHECK --start-period=300s CMD ["wget", "-O", "/dev/null", "http://127.0.0.1:3000/api/service/vibetype/healthcheck"]


########################
# Prepare Nuxt.

FROM base-image AS prepare

COPY ./pnpm-lock.yaml ./pnpm-workspace.yaml ./package.json ./
COPY ./patches ./patches

# glibc builds of native dependencies are for the e2e stage, which runs these `node_modules` on Ubuntu
# TODO: evaluate dropping libc arguments by running e2e tests separately
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm fetch --config.supportedArchitectures='{"libc":["musl","glibc"]}'

COPY ./ ./

# BuildKit can prune the cache mount while the fetch layer above stays cached, so missing tarballs are downloaded instead of failing the build
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --prefer-offline


########################
# Build for Node deployment.

FROM prepare AS build-node

ARG RELEASE_NAME
ENV RELEASE_NAME=${RELEASE_NAME}

ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=6144"

# restore previous builds' assets from the source image and keep this build's assets for the next one
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN \
    --mount=type=bind,from=skew-protection-source,source=/srv/app,target=/tmp/skew-protection-source \
    if [ -d /tmp/skew-protection-source/.skew-protection ]; then \
      mkdir -p src/node_modules/.cache/nuxt-seo \
      && cp -r /tmp/skew-protection-source/.skew-protection src/node_modules/.cache/nuxt-seo/skew-protection; \
    fi \
    && pnpm --dir src run build:node \
    && mkdir -p src/node_modules/.cache/nuxt-seo/skew-protection


# ########################
# # Build for static deployment.

# FROM prepare AS build-static

# ARG NUXT_PUBLIC_I18N_BASE_URL=https://localhost:3002
# ENV NUXT_PUBLIC_I18N_BASE_URL=${NUXT_PUBLIC_I18N_BASE_URL}

# ENV NODE_ENV=production
# RUN pnpm --dir src run build:static


# ########################
# # Build for static deployment.

# FROM prepare AS build-static-test

# RUN pnpm --dir src run build:static:test


########################
# Nuxt: lint

FROM prepare AS lint

RUN pnpm -r run lint


########################
# Nuxt: test (unit)

FROM prepare AS test-unit

RUN pnpm -r run test


########################
# Nuxt: test (e2e, base-image)

FROM mcr.microsoft.com/playwright:v1.66.1 AS test-e2e-base-image

# The `CI` environment variable must be set for pnpm to run in headless mode
ENV CI=true
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# renovate: datasource=deb distro=ubuntu depName=mkcert suite=resolute
ENV MKCERT_VERSION="1.4.4-1ubuntu2"

WORKDIR /srv/app/

RUN npm i -g pnpm \
    && apt-get update && apt-get install --no-install-recommends -y \
      mkcert="${MKCERT_VERSION}" \
    && rm -rf /var/lib/apt/lists/*


########################
# Nuxt: test (e2e)

FROM test-e2e-base-image AS test-e2e_development

ARG USER_NAME=e2e
ARG USER_ID=1000
ARG GROUP_ID=1000

RUN groupadd -g $GROUP_ID -o $USER_NAME \
    && useradd -m -l -u $USER_ID -g $GROUP_ID -o -s /bin/bash $USER_NAME \
    && mkdir /srv/app/node_modules \
    && chown $USER_ID:$GROUP_ID /srv/app/node_modules

USER $USER_NAME

VOLUME /srv/.pnpm-store
VOLUME /srv/app
VOLUME /srv/app/node_modules

ENTRYPOINT ["/srv/app/docker-entrypoint.sh"]


########################
# Nuxt: test (e2e, preparation)

FROM test-e2e-base-image AS test-e2e-prepare

COPY --from=prepare /srv/app/ ./


# ########################
# # Nuxt: test (e2e, development)

# FROM test-e2e-prepare AS test-e2e-dev

# # a rebuild is necessary because the node image we're pulling dependencies from uses alpine linux while here we use debian
# RUN pnpm -r rebuild

# ENV NODE_ENV=development

# RUN pnpm --dir tests run test:e2e:server:dev


########################
# Nuxt: test (e2e, node)

FROM test-e2e-prepare AS test-e2e-node

COPY --from=build-node /srv/app/src/.output ./src/.output

RUN pnpm --dir tests run test:e2e:server:node


# ########################
# # Nuxt: test (e2e, static)

# FROM test-e2e-prepare AS test-e2e-static

# COPY --from=build-static-test /srv/app/src/.output/public ./src/.output/public

# RUN pnpm --dir tests run test:e2e:server:static


#######################
# Collect build, lint and test results.

FROM base-image AS collect

RUN chown node:node .

COPY --from=build-node --chown=node /srv/app/src/.output ./src/.output
COPY --from=build-node --chown=node /srv/app/src/node_modules/.cache/nuxt-seo/skew-protection ./.skew-protection
COPY --from=build-node --chown=node /srv/app/src/node/server/node.mjs ./src/node/server/node.mjs
COPY --from=build-node --chown=node /srv/app/src/package.json ./src/package.json
COPY --from=build-node --chown=node /srv/app/package.json ./package.json
COPY --from=build-node --chown=node /srv/app/docker-entrypoint.sh ./docker-entrypoint.sh
# COPY --from=build-static /srv/app/package.json /dev/null
COPY --from=lint /srv/app/package.json /dev/null
COPY --from=test-unit /srv/app/package.json /dev/null
# COPY --from=test-e2e-dev /srv/app/package.json /dev/null
COPY --from=test-e2e-node /srv/app/package.json /dev/null
# COPY --from=test-e2e-static /srv/app/package.json /dev/null


# #######################
# # Provide a web server.

# FROM nginx:1.25.2-alpine AS production

# WORKDIR /usr/share/nginx/html

# COPY ./docker/nginx.conf /etc/nginx/nginx.conf

# COPY --from=collect /srv/app/.output/public/ ./

# HEALTHCHECK --interval=10s CMD wget -O /dev/null http://localhost:3000/api/service/vibetype/healthcheck || exit 1
# EXPOSE 3000
# LABEL org.opencontainers.image.source="https://github.com/maevsi/vibetype"
# LABEL org.opencontainers.image.description="Find events, guests and friends 💙❤️💚"


#######################
# Provide a web server.
# Requires node (cannot be static) as the server acts as backend too.

FROM collect AS production

ENV CI=false
ENV NODE_ENV=production

ARG RELEASE_NAME
ENV RELEASE_NAME=${RELEASE_NAME}

# Update dependencies, and remove the build tools, which the server never runs and whose packages would only add vulnerabilities to the image.
RUN --mount=type=cache,id=apk-cache,target=/var/cache/apk \
    apk upgrade \
    && apk del git mkcert \
    && npm rm -g pnpm \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

# hadolint ignore=DL3066
USER node

# The server ran from `src` through `pnpm --dir src` before, so it keeps that working directory.
WORKDIR /srv/app/src

# tini forwards stop signals to node.
ENTRYPOINT ["/sbin/tini", "--", "/srv/app/docker-entrypoint.sh"]
CMD ["node", "node/server/node.mjs"]
HEALTHCHECK --interval=10s CMD ["wget", "-O", "/dev/null", "http://127.0.0.1:3000/api/service/vibetype/healthcheck"]
EXPOSE 3000
LABEL org.opencontainers.image.source="https://github.com/maevsi/vibetype"
LABEL org.opencontainers.image.description="Find events, guests and friends 💙❤️💚"
