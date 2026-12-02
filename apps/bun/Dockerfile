# Stage dev : hot reload Bun (utilisé par docker-compose.yml, bind-mount du source).
FROM oven/bun:1 AS dev
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
EXPOSE 3000
CMD ["bun", "run", "--hot", "src/index.ts"]

# Stage prod : run sans --hot, deps de prod uniquement.
FROM oven/bun:1 AS prod
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY . .
EXPOSE 3000
CMD ["bun", "run", "src/index.ts"]
