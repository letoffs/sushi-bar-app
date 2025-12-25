# Dockerfile
# Многоэтапная сборка для оптимизации

# Этап 1: Сборка
FROM node:18-alpine as builder

WORKDIR /app

# Копируем package.json и package-lock.json
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci --only=production

# Копируем исходный код
COPY . .

# Этап 2: Продакшн
FROM node:18-alpine

WORKDIR /app

# Копируем зависимости и приложение из builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app ./

# Создаем не-root пользователя для безопасности
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Открываем порт
EXPOSE 3000

# Запускаем приложение
CMD ["node", "backend/server.js"]