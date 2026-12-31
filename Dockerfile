FROM node:26-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_PATH=/data/resolve-ops.db
RUN mkdir -p /data
EXPOSE 3000
CMD ["npm", "run", "start"]
