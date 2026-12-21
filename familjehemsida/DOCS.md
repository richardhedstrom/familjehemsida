# Familjehemsida

Första gången du öppnar sidan skapar du ett administratörskonto. Lägg sedan till
familjemedlemmar under **Familj & konto**.

All data (databas och bilder) ligger i tilläggets `/data` och följer med i
Home Assistants säkerhetskopior.

## Nå sidan utifrån (Cloudflare Tunnel)
Peka tunneln mot `http://<HA-värdens IP>:3000` (t.ex. via tillägget *Cloudflared*,
`additional_hosts` → `hostname: gundlamosse.se`, `service: http://homeassistant:3000`
eller värdens IP).

## Inställningar
- `public_url` – sidans publika adress, t.ex. `https://gundlamosse.se`. Används i inbjudningslänkar och för Google-inloggning.
- `google_client_id` / `google_client_secret` – OAuth-klient från Google Cloud (typ *Webbapplikation*).
  Godkänd omdirigerings-URI: `https://gundlamosse.se/auth/google/callback`.
  Google-knappen visas bara när sidan öppnas via `public_url`; i hemnätet loggar man in med lösenord.

## Roller
- **Admin / Boende** – ser allt (listor, praktiskt, skriva berättelser).
- **Gäst** – ser startsidan, berättelser och familjen.
Nya Google-konton utan inbjudan hamnar i kö och godkänns under *Familjen*.
- `reset_admin_password` – nödläge om du glömt lösenordet. Fyll i ett nytt lösenord, spara och starta om appen; alla administratörer får det. Töm fältet och starta om igen efteråt.
