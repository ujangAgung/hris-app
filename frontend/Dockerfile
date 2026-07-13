FROM node:20.18.0-alpine

WORKDIR /app

# Copy package files dulu supaya layer ini di-cache (install ulang cuma kalau package.json berubah)
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 5173

# --host 0.0.0.0 WAJIB supaya Vite dev server bisa diakses dari luar container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
