FROM node:22.23.5-bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node prisma/schema.prisma ./prisma/
RUN npm ci --include=dev

COPY --chown=node:node . .
RUN mkdir -p public/uploads storage/private

EXPOSE 3000
CMD ["sh", "-ec", "npm run build && exec ./node_modules/.bin/next start --hostname 0.0.0.0"]
