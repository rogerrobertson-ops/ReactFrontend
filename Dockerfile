# syntax=docker/dockerfile:1

# ---- Build the static site --------------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- Serve it with nginx, running as a non-root user ------------------------------------
FROM nginxinc/nginx-unprivileged:1.28-alpine

# Where /api/* is forwarded. Override per environment, e.g. -e API_UPSTREAM=http://backend.internal:3000
ENV API_UPSTREAM=http://backend:3000 \
    NGINX_ENVSUBST_FILTER=^API_UPSTREAM$

COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
