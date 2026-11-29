# Depo kök dizininden derleyin:
#   docker build -f server/Dockerfile -t the-kuran-ai .
#   docker run -p 8787:8787 -e ANTHROPIC_API_KEY=... the-kuran-ai
FROM node:22-alpine AS build
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8787 PROMPTS_PATH=/app/prompts.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY server/package.json ./
COPY assets/ai/prompts.json ./prompts.json
USER node
EXPOSE 8787
CMD ["node", "dist/index.js"]
