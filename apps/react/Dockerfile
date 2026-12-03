# Stage dev : serveur Vite + HMR (utilisé par docker-compose.yml, bind-mount du source).
FROM oven/bun:1 AS dev
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
EXPOSE 5173
CMD ["bun", "run", "dev"]

# Stage build : build statique optimisé (dist/).
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# Stage prod : assets statiques servis par nginx, sans root (image « unprivileged », port 8080).
FROM nginxinc/nginx-unprivileged:1.31-alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
