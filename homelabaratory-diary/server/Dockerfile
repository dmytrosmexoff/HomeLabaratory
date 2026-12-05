FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public

ENV NODE_ENV=production \
    PORT=3743 \
    DATA_DIR=/data

VOLUME ["/data"]
EXPOSE 3743

CMD ["node", "src/server.js"]
