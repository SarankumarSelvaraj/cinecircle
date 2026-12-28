# =============================================================================
# CineCircle — Frontend Dockerfile
# Multi-stage: stage 1 builds the Vite/React app, stage 2 serves it via Nginx
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Install dependencies and run `vite build` to produce the static dist/ folder
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package.json first for layer caching
# Note: npm workspaces keeps the lock file at the monorepo root, not inside
# client/. We use npm install so Docker resolves dependencies from package.json.
COPY package.json ./

# Install ALL dependencies (Vite and TypeScript are devDependencies)
RUN npm install

# Copy source code (node_modules, dist, .env excluded by .dockerignore)
COPY . .

# ---------------------------------------------------------------------------
# VITE_API_BASE_URL build argument
#
# Because Nginx proxies /api/* to the backend container, the frontend
# can use a root-relative path instead of a hardcoded hostname.
# Setting this to /api/v1 means the React bundle calls /api/v1/... and
# Nginx forwards those requests to the backend service internally.
#
# This makes the same Docker image work in local Docker, Render, and any
# other host — no rebuild needed when the deployment URL changes.
# ---------------------------------------------------------------------------
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

# Build the production bundle
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Nginx server
# Copy only the compiled static files. The Node.js runtime is not needed here.
# nginx:alpine is ~25 MB — far smaller than keeping Node in the final image.
# -----------------------------------------------------------------------------
FROM nginx:stable-alpine AS runner

# Remove the default Nginx welcome page
RUN rm -rf /usr/share/nginx/html/*

# Copy the React build output from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80 (Nginx default)
EXPOSE 80

# Health check — verifies Nginx is serving the index page
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:80 || exit 1

# Nginx starts automatically — no CMD needed (inherited from base image)
