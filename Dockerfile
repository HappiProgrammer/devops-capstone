
# ---- build stage ----
FROM node:24-alpine AS build

RUN apk upgrade --no-cache

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY src ./src


# ---- runtime stage ----
FROM node:24-alpine

LABEL org.opencontainers.image.source="https://github.com/HappiProgrammer/devops-capstone"

RUN apk upgrade --no-cache \
    && addgroup -S app \
    && adduser -S app -G app

WORKDIR /app

COPY --from=build /app /app

# Remove npm and npx from the runtime image.
RUN rm -rf /usr/local/lib/node_modules/npm \
    /usr/local/bin/npm \
    /usr/local/bin/npx

# Run as a non-root user.
USER app

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "src/server.js"]
