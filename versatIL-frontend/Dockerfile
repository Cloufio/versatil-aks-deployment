# tech stack menggunakan vite + react
FROM node:20-alpine AS builder

WORKDIR /app

# copy package.json terus install semua library
COPY package*.json ./
RUN npm install

# copy semua kode terus build project
COPY . .
RUN npm run build

# pindah nginx buat server
FROM nginx:1.25-alpine

# hapus config bawaan nginx
RUN rm /etc/nginx/conf.d/default.conf

# copy hasil build tadi ke folder html nginx
COPY --from=builder /app/dist ./usr/share/nginx/html

# pake config nginx hasil konfigurasi
COPY nginx.conf /etc/nginx/conf.d/default.conf

# buka port 80 buat akses web
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]