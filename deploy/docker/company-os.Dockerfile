FROM node:24-slim

# Company OS workspace service. The build context is apps/company-os; the
# Dockerfile lives in deploy/docker so deploy/ stays the single hosting home.
WORKDIR /app

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY vite.config.ts tsconfig.json index.html ./
COPY src ./src
COPY server ./server
RUN npm run build && npm prune --omit=dev

ENV DUSK_COMPANY_OS_PORT=7490 \
    DUSK_COMPANY_OS_DATA=/data \
    NODE_ENV=production
EXPOSE 7490

# /data holds the task board and the append-only audit trail; owned by the
# unprivileged runtime user, never root.
RUN mkdir -p /data && chown -R node:node /data
VOLUME /data
USER node
CMD ["node", "--experimental-strip-types", "server/main.ts"]
