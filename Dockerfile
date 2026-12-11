# Core de la biblioteca (Express + Prisma + Socket.IO) — puerto 4001
FROM node:22-slim
# openssl: lo necesita el motor de migraciones de Prisma
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# 1) Dependencias primero (capa cacheada mientras package*.json no cambie).
#    El postinstall corre "prisma generate", por eso el schema y la config van antes.
COPY package*.json prisma7.config.ts ./
COPY prisma ./prisma
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npm ci

# 2) El código
COPY src ./src
RUN mkdir -p uploads/portadas && chown -R node:node uploads

USER node
EXPOSE 4001
CMD ["node", "src/server.js"]
