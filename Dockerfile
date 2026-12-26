# Zero-dependency Node.js multiplayer game server (HTTP + WebSocket)
# Works seamlessly on Back4App Containers, Render, Railway & any Docker host
FROM node:22-alpine

WORKDIR /app
COPY package.json server.js ./
COPY public ./public
RUN chmod -R a+rX /app

ENV NODE_ENV=production
ENV SAVE_PATH=/tmp/save.json
EXPOSE 3000

CMD ["node", "server.js"]
