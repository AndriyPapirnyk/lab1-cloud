FROM node:26-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npx prisma generate

COPY src ./src

USER node

ENV NPM_CONFIG_UPDATE_NOTIFIER=false
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && exec node src/index.ts"]
