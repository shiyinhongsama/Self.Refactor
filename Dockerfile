FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY astro.config.mjs atlas.config.mjs tsconfig.json ./
COPY website ./website
COPY 前端 ./前端
COPY 后端 ./后端
COPY 架构与基础设施 ./架构与基础设施
COPY AI-Agent ./AI-Agent
COPY 通用工程 ./通用工程
COPY 源码阅读 ./源码阅读
COPY 项目 ./项目
COPY 面试 ./面试
COPY 00-库务/MOC ./00-库务/MOC
COPY assets ./assets
ARG ATLAS_BASE=/
ARG ATLAS_SITE=http://localhost:8080
ENV ATLAS_BASE=${ATLAS_BASE} ATLAS_SITE=${ATLAS_SITE}
RUN npm run build

FROM nginx:1.27-alpine
COPY website/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
