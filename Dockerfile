# Build the static site with pinned Node.js dependencies.
FROM node:26.13.1-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
ARG SITE_URL=http://localhost:8081
ENV SITE_URL=${SITE_URL}
RUN npm run check && npm run build && npm test

# Runtime image contains only the generated static site and Nginx configuration.
FROM nginx:alpine AS runtime
COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1
