# Zero-dependency Node.js multiplayer game server (HTTP + WebSocket)
# Ready for Hugging Face Spaces (Docker SDK, non-root UID 1000, port 7860) & any Docker host
FROM node:22-alpine

WORKDIR /app
COPY package.json server.js ./
COPY public ./public
RUN chmod -R a+rX /app

ENV NODE_ENV=production
ENV PORT=7860
ENV SAVE_PATH=/tmp/save.json
EXPOSE 7860

CMD ["node", "server.js"]
