# Build a reproducible static production bundle.
FROM node:26.13.1-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund

COPY . .
ARG SITE_URL=https://edavarnya.localhost
ENV SITE_URL=${SITE_URL}
RUN npm run check && npm run build && npm test

# Unprivileged Nginx serves only the generated static site.
FROM nginxinc/nginx-unprivileged:1.30.8-alpine3.24 AS runtime
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/

EXPOSE 8080 8443
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1
