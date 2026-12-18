FROM node:26-alpine

WORKDIR /app

COPY package.json ./
COPY emulator.js sensors.json ./

USER node

CMD ["node", "emulator.js"]
