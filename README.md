## UMX AI Media Generation (Mobile + Backend)

Production-ready starter for an AI media generation SaaS:

- **Mobile**: React Native (Expo)
- **Backend**: Node.js (Express) + TypeScript
- **DB**: MongoDB (Mongoose)
- **Auth**: JWT access + refresh tokens
- **Jobs**: BullMQ + Redis (async generation)
- **Storage**: Cloudinary or AWS S3
- **Payments**: Stripe subscriptions + webhooks

### Prereqs

- Node.js 20+
- Docker Desktop (recommended) for MongoDB + Redis
- Expo Go (for device testing) or Android emulator

### 1) Start infra (MongoDB + Redis)

```bash
docker compose up -d
```

Or run everything (MongoDB + Redis + API + Worker):

```bash
docker compose -f docker-compose.full.yml up -d --build
```

### 2) Backend setup

```bash
cp .env.example .env
```

Fill required values in `.env` (do **not** commit it).

```bash
npm install
npm run dev:backend
```

Backend runs on `http://localhost:8080`.

### 3) Mobile setup

```bash
npm run dev:mobile
```

Set `EXPO_PUBLIC_API_BASE_URL` for the Expo app:

- Android emulator: `http://10.0.2.2:8080`
- iOS simulator: `http://localhost:8080`
- Physical device: your LAN IP, e.g. `http://192.168.1.50:8080`

### Local testing notes

- Stripe webhooks: use `stripe listen` and set `STRIPE_WEBHOOK_SECRET`.
- BullMQ worker: started by backend in dev (separate process in production).

### AI provider contract (HTTP adapter)

If you set `IMAGE_MODEL_API` and/or `VIDEO_MODEL_API`, the backend expects:

- **Text→Image** (`IMAGE_MODEL_API`): POST JSON `{ prompt, userId, type }` and return either `{ "url": "https://..." }` or `{ "base64": "<...>", "mimeType": "image/png" }`.
- **Text→Video / Image→Video** (`VIDEO_MODEL_API`): POST JSON and return `{ "url": "https://..." }`.

The worker downloads the returned URL and uploads the final asset to **Cloudinary/S3**.

