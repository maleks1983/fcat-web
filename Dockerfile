# Build the frontend
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Serve it with nginx; /api and /uploads are proxied to the fcat backend
FROM nginx:1.27-alpine
ENV BACKEND_URL=http://fcat:8080
# Substitute only BACKEND_URL, leave nginx $variables alone
ENV NGINX_ENVSUBST_FILTER=BACKEND_URL
COPY deploy/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
