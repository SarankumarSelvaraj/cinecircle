# =============================================================================
# CineCircle — Backend Dockerfile
# Multi-stage: stage 1 compiles TypeScript, stage 2 runs the production binary
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Builder
# Install ALL dependencies (including devDeps) and compile TypeScript → dist/
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder

# Set working directory inside the container
WORKDIR /app

# Copy package.json first — Docker caches this layer separately.
# If only source files change (not package.json), this layer is reused,
# making rebuilds much faster.
# Note: this is an npm workspaces project; the root package-lock.json is
# not inside server/, so we use npm install to generate a fresh lock inside
# the container. The result is deterministic because package.json pins ranges.
COPY package.json ./

# Install ALL dependencies (devDependencies needed for tsc)
RUN npm install

# Copy the full source code (node_modules and dist are excluded via .dockerignore)
COPY . .

# Compile TypeScript to JavaScript
# Output goes to ./dist/ as configured in tsconfig.json
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Production runner
# Start fresh — copy only the compiled output and production dependencies.
# This keeps the final image small (no tsc, ts-node, type definitions, etc.)
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner

# NODE_ENV=production tells Express to enable production optimisations
# and tells npm ci to skip devDependencies
ENV NODE_ENV=production

WORKDIR /app

# Copy package files
COPY package.json ./

# Install ONLY production dependencies
# This excludes typescript, ts-node, nodemon, and all @types/* packages
RUN npm install --omit=dev

# Copy compiled JavaScript from the builder stage
COPY --from=builder /app/dist ./dist

# Create a non-root user for security
# Running as root inside a container is a security risk
RUN addgroup -S cinecircle && adduser -S cinecircle -G cinecircle

# Create the logs directory and set ownership so the non-root user can write to it.
# Winston transports write error.log and combined.log here.
RUN mkdir -p /app/logs && chown -R cinecircle:cinecircle /app/logs

USER cinecircle

# Expose the port the Express server listens on
EXPOSE 5000

# Health check — Docker will mark the container unhealthy if this fails.
# --interval: check every 30s
# --timeout: fail if no response in 10s
# --start-period: give the app 20s to boot before the first check
# --retries: mark unhealthy after 3 consecutive failures
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:5000/health || exit 1

# Start the compiled application
CMD ["node", "dist/index.js"]
