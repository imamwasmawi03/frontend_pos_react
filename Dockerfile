# syntax=docker/dockerfile:1

# ==================== BUILD ====================
FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_API_URL=/api/web
ARG VITE_API_KEY=

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_API_KEY=$VITE_API_KEY

COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

COPY . .
# Jika .env.production ikut ter-copy di server (mis. tidak di-.dockerignore),
# hapus agar tidak menimpa ENV VITE_* hasil --build-arg dari /opt/frontend_pos_react/.env.production.
RUN rm -f .env.production .env.local .env && npm run build

# ==================== RUNTIME ====================
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]