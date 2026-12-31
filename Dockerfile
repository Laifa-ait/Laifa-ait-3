# check=skip=SecretsUsedInArgOrEnv
# Stage 1: Build stage
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS builder
WORKDIR /app

# Client build arguments and environment variables (public Firebase web app config;
# database ID resolves from single source of truth config/firestore-databases.json)
ARG APP_ENV=production
ARG VITE_FIREBASE_PROJECT_ID=original-micron-7sjh2
ARG VITE_FIREBASE_AUTH_DOMAIN=original-micron-7sjh2.firebaseapp.com
ARG VITE_FIREBASE_API_KEY=AIzaSyCsGYo1B0vavSQbKdFvu0-7jfzILFHvejA
ARG VITE_FIREBASE_APP_ID=1:76420360525:web:d6781ea77ef0c2257aef04
ARG VITE_FIREBASE_STORAGE_BUCKET=original-micron-7sjh2.firebasestorage.app
ARG VITE_FIREBASE_MESSAGING_SENDER_ID=76420360525
ARG VITE_FIREBASE_MEASUREMENT_ID=G-XQW5YY2C36
ARG VITE_FIREBASE_DATABASE_ID=
ARG FIREBASE_DATABASE_ID=

ENV APP_ENV=$APP_ENV
ENV VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID
ENV VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN
ENV VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY
ENV VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID
ENV VITE_FIREBASE_STORAGE_BUCKET=$VITE_FIREBASE_STORAGE_BUCKET
ENV VITE_FIREBASE_MESSAGING_SENDER_ID=$VITE_FIREBASE_MESSAGING_SENDER_ID
ENV VITE_FIREBASE_MEASUREMENT_ID=$VITE_FIREBASE_MEASUREMENT_ID

# Copy package files and install all dependencies deterministically from package-lock.json
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# Copy the rest of the application files (includes config/firestore-databases.json)
COPY . .

# Resolve database ID from single source of truth config/firestore-databases.json if not overridden
RUN RESOLVED_DB_ID="${VITE_FIREBASE_DATABASE_ID:-$(node -p "const c = require('./config/firestore-databases.json'); if (!c[process.env.APP_ENV]) throw new Error('Invalid APP_ENV'); c[process.env.APP_ENV].databaseId")}" && \
    VITE_FIREBASE_DATABASE_ID="$RESOLVED_DB_ID" \
    FIREBASE_DATABASE_ID="${FIREBASE_DATABASE_ID:-$RESOLVED_DB_ID}" \
    npm run build

# Stage 2: Production stage
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ARG FIREBASE_PROJECT_ID=original-micron-7sjh2
ARG FIREBASE_DATABASE_ID=
ARG VITE_FIREBASE_PROJECT_ID=original-micron-7sjh2
ARG VITE_FIREBASE_AUTH_DOMAIN=original-micron-7sjh2.firebaseapp.com
ARG VITE_FIREBASE_API_KEY=AIzaSyCsGYo1B0vavSQbKdFvu0-7jfzILFHvejA
ARG VITE_FIREBASE_APP_ID=1:76420360525:web:d6781ea77ef0c2257aef04
ARG VITE_FIREBASE_STORAGE_BUCKET=original-micron-7sjh2.firebasestorage.app
ARG VITE_FIREBASE_MESSAGING_SENDER_ID=76420360525
ENV FIREBASE_PROJECT_ID=$FIREBASE_PROJECT_ID
ENV FIREBASE_DATABASE_ID=$FIREBASE_DATABASE_ID
ENV VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID
ENV VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN
ENV VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY
ENV VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID
ENV VITE_FIREBASE_STORAGE_BUCKET=$VITE_FIREBASE_STORAGE_BUCKET
ENV VITE_FIREBASE_MESSAGING_SENDER_ID=$VITE_FIREBASE_MESSAGING_SENDER_ID

# VITE_FIREBASE_* ENV vars remain intentionally present at runtime because ViteStaticService,
# firebase-admin.ts, and Storage bucket helpers read them via process.env in production.
# Copy package files and install only production dependencies deterministically (no lifecycle scripts)
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /opt/yarn*

# Copy built assets and assets required at runtime from builder with node ownership
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/dist-server ./dist-server
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/config ./config

# Security Hardening: Revoke write permissions on static assets and config to prevent tampering
RUN chmod -R a-w dist dist-server public config

# Set non-root user
USER node

# Expose port 3000 and 8080 for Cloud Run ingress and internal compatibility
EXPOSE 3000 8080

# Start the application directly with node (avoids PID 1 signal forwarding issues and npm overhead)
CMD ["node", "dist-server/server.cjs"]
