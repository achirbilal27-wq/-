FROM node:22-slim AS dependencies
WORKDIR /app
COPY package.json bun.lock ./
RUN npm install --global bun && bun install --frozen-lockfile

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY server.ts ./
COPY src ./src
EXPOSE 8080
CMD ["node_modules/.bin/tsx", "server.ts"]
