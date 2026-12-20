# syntax=docker/dockerfile:1

# ==================== BUILD ====================
FROM node:22-alpine AS builder
WORKDIR /app

# Vite menanamkan variabel VITE_* saat build, bukan saat runtime.
# Origin backend dipakai untuk health check (`/health`) dan fallback API.
ARG VITE_API_ORIGIN=/api
ARG VITE_API_URL=/api/web
ARG VITE_API_KEY=

ENV VITE_API_ORIGIN=$VITE_API_ORIGIN
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_API_KEY=$VITE_API_KEY

COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build

# ==================== RUNTIME ====================
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]