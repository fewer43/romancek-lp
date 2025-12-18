# LP Tracker - System Śledzenia Konwersji Landing Page

System do śledzenia wyświetleń, kliknięć i leadów z różnych wariantów Landing Page, zintegrowany z FireAds postback.

## 🚀 Szybki Start

### 1. Instalacja

```bash
cd lp-tracker
npm install
```

### 2. Konfiguracja

Skopiuj plik `.env.example` do `.env` i uzupełnij:

```bash
cp .env.example .env
```

Edytuj `.env`:
```
PORT=3000
BASE_URL=https://twoja-domena.com
FIREADS_OFFER_URL=https://fireads.pl/offer/TWOJ_OFFER_ID
```

### 3. Uruchomienie

```bash
# Tryb produkcyjny
npm start

# Tryb deweloperski (auto-reload)
npm run dev
```

## 📊 Dostępne Strony

| URL | Opis |
|-----|------|
| `/dashboard` | Panel ze statystykami |
| `/lp/v1` | LP Minimalistyczny |
| `/lp/v2` | LP Social Proof |
| `/lp/v3` | LP Video |
| `/lp/v4` | LP Urgency/Scarcity |
| `/lp/v5` | LP Long Form |

## 🔗 API Endpoints

### Tracking

- `GET /track?lp=v1&vid=visitor_id` - Rejestruje wyświetlenie strony
- `GET /click?lp=v1&vid=visitor_id` - Rejestruje kliknięcie i przekierowuje do oferty

### Postback (FireAds)

- `GET/POST /postback` - Odbiera dane o leadach z FireAds

Parametry postback:
- `sid` - ID sesji (format: `lpVersion_visitorId`)
- `status` - Status leada (-1: odrzucony, 0: oczekujący, 1: zatwierdzony)
- `amount` - Wartość leada
- `currency` - Waluta
- inne parametry FireAds

### Statystyki

- `GET /api/stats?date=2024-01-01` - Statystyki dla konkretnego dnia
- `GET /api/stats/total` - Statystyki całkowite

## ⚙️ Konfiguracja FireAds

### 1. Ustaw URL postback w FireAds

W ustawieniach konta FireAds ustaw:
```
https://twoja-domena.com/postback
```

### 2. Używaj parametru SID w linkach

System automatycznie dodaje `sid` do linku afiliacyjnego w formacie:
```
lpVersion_visitorId
```

Przykład: `v1_abc123xyz456`

To pozwala połączyć lead z konkretną wersją LP.

## 🖥️ Deployment

### Opcja 1: VPS (Zalecane)

1. **Kup VPS** (np. DigitalOcean, Hetzner, OVH) - od ~$5/mies
2. **Zainstaluj Node.js 18+**
3. **Sklonuj projekt i zainstaluj zależności**
4. **Użyj PM2 do zarządzania procesem:**

```bash
npm install -g pm2
pm2 start server.js --name lp-tracker
pm2 save
pm2 startup
```

5. **Skonfiguruj Nginx jako reverse proxy:**

```nginx
server {
    listen 80;
    server_name twoja-domena.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }
}
```

6. **Dodaj SSL z Let's Encrypt:**
```bash
sudo certbot --nginx -d twoja-domena.com
```

### Opcja 2: Railway/Render (Prostsze)

1. Połącz repo z GitHub
2. Ustaw zmienne środowiskowe
3. Deploy automatyczny

## 📈 Metryki

System śledzi:

| Metryka | Opis |
|---------|------|
| **Views** | Wyświetlenia Landing Page |
| **Clicks** | Kliknięcia w przycisk CTA |
| **Leads** | Potwierdzone leady z FireAds |
| **CTR** | Click-Through Rate (Clicks/Views) |
| **CR** | Conversion Rate (Leads/Clicks) |
| **Revenue** | Przychód z leadów |

## 🔒 Bezpieczeństwo

- Postbacki są akceptowane tylko z IP FireAds: `51.38.159.81`
- Odkomentuj weryfikację IP w `server.js` dla produkcji
- Używaj HTTPS w produkcji

## 📁 Struktura Projektu

```
lp-tracker/
├── server.js          # Główny serwer Express
├── database.js        # Konfiguracja SQLite
├── package.json       # Zależności
├── .env.example       # Przykładowa konfiguracja
├── tracker.db         # Baza danych (tworzona automatycznie)
└── public/
    ├── dashboard.html # Panel statystyk
    └── lp/
        ├── v1.html    # LP Minimalistyczny
        ├── v2.html    # LP Social Proof
        ├── v3.html    # LP Video
        ├── v4.html    # LP Urgency
        └── v5.html    # LP Long Form
```

## 🎯 Warianty LP

1. **V1 - Minimalistyczny**: Czysty design, jeden CTA, focus na prostocie
2. **V2 - Social Proof**: Testimoniale, liczniki, dowody społeczne
3. **V3 - Video**: Wideo jako główny element, storytelling
4. **V4 - Urgency**: Countdown, ograniczone miejsca, FOMO
5. **V5 - Long Form**: Szczegółowy content, budowanie wartości, FAQ

## 💡 Wskazówki

- Testuj każdy wariant przez minimum 100 wyświetleń przed wyciąganiem wniosków
- Monitoruj CTR i CR - to kluczowe metryki
- Najlepszy LP to ten z najwyższym CR przy akceptowalnym CTR
- Pamiętaj o A/B testach - zmieniaj jeden element na raz
