# Weather Service (Project 3)

Node + TypeScript, Open‑Meteo API, Redis cache, hourly chart with Chart.js.

## Run

```bash
npm i
npm run build
npm start
# open http://localhost:8080
```

## Redis

```bash
docker run -p 6379:6379 -d redis:7-alpine
export REDIS_URL=redis://localhost:6379
npm start
```
