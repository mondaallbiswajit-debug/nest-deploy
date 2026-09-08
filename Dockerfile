```dockerfile
# =========================
# Build stage
# =========================
FROM node:22-alpine AS build

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@10.15.0

# Copy dependency files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

# Build NestJS application
RUN pnpm run build


# =========================
# Production stage
# =========================
FROM node:22-alpine AS production

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@10.15.0

# Copy dependency files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

# Copy compiled application
COPY --from=build /app/dist ./dist

# Application port
EXPOSE 3000

# Start application
CMD ["node", "dist/main.js"]
```
