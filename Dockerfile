# compose.yaml also runs the migrations from this stage, because drizzle-kit isn't in the final image.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
RUN npm ci
COPY apps/web apps/web
RUN npm run build -w apps/web

FROM node:24-alpine
WORKDIR /app
# Docker sets HOSTNAME to the container's id, and Next.js would listen only there.
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static apps/web/.next/static
# shortcut: apps/web/public isn't copied, add it here when the app has that folder.
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
