
# =========================
# Base stage (shared)
# =========================
FROM node:22-alpine AS base

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@10.15.0

# Copy dependency files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./


# =========================
# Development stage (used by docker-compose.yml)
# =========================
FROM base AS development

# Install all dependencies (including dev)
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

EXPOSE 3000

# Start in watch mode (hot reload)
CMD ["pnpm", "run", "start:dev"]


# =========================
# Build stage
# =========================
FROM development AS build

# Build NestJS application
RUN pnpm run build


# =========================
# Production stage (default target — must stay last)
# =========================
FROM base AS production

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

# Copy compiled application
COPY --from=build /app/dist ./dist

# Application port
EXPOSE 3000

# Start application
CMD ["node", "dist/main.js"]
