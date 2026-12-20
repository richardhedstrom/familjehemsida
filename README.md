# Familjehemsida – Gundla mosse

Familjens egen sida: delade att-göra-listor, reseberättelser med bilder och
praktiska anteckningar/länkar. Paketerad som ett Home Assistant-tillägg.

**Stack:** SvelteKit (Node 22) · SQLite (better-sqlite3) · Tailwind 4 · sharp (bildskalning till WebP) · PWA

## Installera i Home Assistant
1. Inställningar → Tillägg → Tilläggsbutik → ⋮ → Förråd → lägg till URL:en till det här repot.
2. Installera **Familjehemsida** och starta. (Första bygget på Pi 5 tar ca 5–10 min.)
3. Öppna `http://<HA-IP>:3000` och skapa administratörskontot.
4. Peka Cloudflare Tunnel mot `http://<HA-IP>:3000`.

## Utveckling
```sh
cd familjehemsida/app
npm install
npm run dev          # http://localhost:5173, data i ./data
```

## Struktur
- `familjehemsida/config.yaml`, `Dockerfile` – tilläggsdefinition
- `familjehemsida/app/` – webbappen
  - `src/lib/server/` – databas (migrationer), auth, bildhantering, markdown
  - `src/routes/` – sidor: `/listor`, `/berattelser`, `/praktiskt`, `/familj`
