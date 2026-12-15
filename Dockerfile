FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
COPY fixtures ./fixtures
ENV PORT=4173
EXPOSE 4173
CMD ["node","src/server.ts"]
