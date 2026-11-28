# Танки 1 на 1 — браузерная аркада в реальном времени

## Стек
- Клиент: Vite + TypeScript + HTML5 Canvas
- Сервер: Node.js + Express + Socket.io
- Связь: WebSocket (Socket.io)

## Установка и запуск (локально)

```bash
# сервер
cd server
npm install
npm run dev   # http://localhost:3001

# клиент (в другом терминале)
cd client
npm install
npm run dev   # http://localhost:5173
```

Или через Docker:
```bash
docker-compose up
```

## Управление
- Стрелки — движение танка
- Пробел — выстрел

## Протокол
См. `shared/protocol.ts`

## Статус
MVP прототип. Комнаты по приватным ссылкам, гостевой режим, состояние в памяти сервера.
