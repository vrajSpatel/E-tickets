# Build from the repository root: docker build -f server/Dockerfile .
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci -w server --omit=dev
COPY server/src server/src
USER node
EXPOSE 4000
# node directly, not npm: npm doesn't pass SIGTERM on, which graceful shutdown needs
CMD ["node", "server/src/index.js"]
