# ---------- STAGE 1: build de Vite ----------
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

# ---------- STAGE 2: Nginx sirviendo archivos estáticos ----------
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html

# COPY nginx.conf /etc/nginx/conf.d/default.conf  # si lo usás

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
