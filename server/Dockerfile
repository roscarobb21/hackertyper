FROM node:20-alpine

WORKDIR /app

COPY . .
# COPY package*.json ./
RUN npm install

EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=5s --retries=5 --start-period=30s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/ping || exit 1

CMD ["node", "server.js"]
