# QuizArena – Node-Server mit eingebauter SQLite-Datenbank (läuft ohne Root-Rechte auf Port 8088)
FROM node:22-alpine
ENV NODE_ENV=production PORT=8088 DATA_DIR=/data
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force && mkdir /data && chown node:node /data
COPY LICENSE THIRD-PARTY.md ./
COPY licenses/ licenses/
COPY core/ core/
COPY backend/ backend/
COPY public/ public/
USER node
VOLUME /data
EXPOSE 8088
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=3s --start-period=15s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8088/healthz || exit 1
CMD ["node", "--no-warnings", "backend/node.js"]
