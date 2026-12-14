# syntax=docker/dockerfile:1
# One image with the API and the built front end: the API serves the app on port 7000.

# ---- build the front end ----
FROM node:22-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY public ./public
COPY src ./src
RUN npm run build

# ---- API production dependencies ----
FROM node:22-alpine AS api-deps
WORKDIR /app
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev

# ---- runtime ----
FROM node:22-alpine
ENV NODE_ENV=production PORT=7000 STATIC_DIR=/app/public
WORKDIR /app
COPY --from=api-deps /app/node_modules ./node_modules
COPY api/package.json api/app.js api/config.js api/db.js api/server.js api/schema.sql ./
COPY --from=web /app/dist ./public
USER node
EXPOSE 7000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:${PORT}/api/health || exit 1
CMD ["node", "server.js"]
