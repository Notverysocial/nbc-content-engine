# Multi-stage Remotion build for Railway deployment
FROM node:20-bookworm as base

# Install system dependencies required for Chromium
RUN apt-get update && apt-get install -y --no-install-recommends \
  libnss3 \
  libdbus-1-3 \
  libatk1.0-0 \
  libgbm-dev \
  libasound2 \
  libxrandr2 \
  libxkbcommon-dev \
  libxfixes3 \
  libxcomposite1 \
  libxdamage1 \
  libatk-bridge2.0-0 \
  libcups2 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with legacy peer deps flag
RUN npm install --legacy-peer-deps

# Copy source code
COPY . .

# Compile TypeScript
RUN npx tsc

# Expose port for render API
EXPOSE 3000

# Start render API server
CMD ["node", "dist/api/render.js"]
