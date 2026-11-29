# 1. Start from an official, ultra-lightweight Node.js 24 Alpine Linux image (minimal size & security surface)
FROM node:24-alpine

# 2. Create and switch to the /app folder inside the container
WORKDIR /app

# 3. Set safe default environment variables (can be overridden when running the container)
ENV NODE_ENV=production
ENV PORT=8080

# 4. Copy ONLY package files first so Docker caches dependencies when only your code changes
COPY package.json package-lock.json ./

# 5. Install production dependencies cleanly (skips dev tools like nodemon)
RUN npm ci --omit=dev

# 6. Copy the rest of your Stayora app code (files listed in .dockerignore are skipped)
COPY --chown=node:node . .

# 7. Switch from root to the built-in non-root "node" user for security
USER node

# 8. Document the port Stayora listens on (matches PORT=8080 in .env.example)
EXPOSE 8080

# 9. Start the Stayora server when the container boots
CMD ["node", "server.js"]
