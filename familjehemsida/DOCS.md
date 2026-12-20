# Familjehemsida

Första gången du öppnar sidan skapar du ett administratörskonto. Lägg sedan till
familjemedlemmar under **Familj & konto**.

All data (databas och bilder) ligger i tilläggets `/data` och följer med i
Home Assistants säkerhetskopior.

## Nå sidan utifrån (Cloudflare Tunnel)
Peka tunneln mot `http://<HA-värdens IP>:3000` (t.ex. via tillägget *Cloudflared*,
`additional_hosts` → `hostname: gundlamosse.se`, `service: http://homeassistant:3000`
eller värdens IP).
