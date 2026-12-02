# 上游 Dockerfile 使用 Node 18 且没有构建前端。
# Vite 8 需要 Node 20.19+ 或 22.12+，这里用 Node 22，并先 npm run build。
FROM node:22-bookworm-slim AS build

WORKDIR /usr/src/app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-bookworm-slim

WORKDIR /usr/src/app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /usr/src/app/dist ./dist
COPY server ./server
COPY tools ./tools

ENV PORT=17810
ENV HOST=0.0.0.0
EXPOSE 17810

CMD ["npm", "start"]
