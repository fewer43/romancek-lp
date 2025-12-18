# 📋 Instrukcja Deploymentu - Romancek.cz

## 🗂️ Struktura plików

```
lp-tracker/
├── server.js              # Główny serwer Node.js
├── database.js            # Obsługa SQLite
├── package.json           # Zależności
├── .env                   # Konfiguracja (EDYTUJ!)
├── tracker.db             # Baza danych (tworzy się automatycznie)
│
└── public/
    ├── dashboard.html     # Panel statystyk (zabezpieczony hasłem)
    │
    ├── assets/
    │   └── images/
    │       ├── meta.jpg           # ⬅️ OG:IMAGE (1200x630px)
    │       ├── profile1.jpg       # Zdjęcie profilu 1
    │       ├── profile2.jpg       # Zdjęcie profilu 2
    │       ├── profile3.jpg       # Zdjęcie profilu 3
    │       ├── profile4.jpg       # Zdjęcie profilu 4
    │       ├── avatar1.jpg        # Avatar 1 (mały)
    │       ├── avatar2.jpg        # Avatar 2 (mały)
    │       ├── avatar3.jpg        # Avatar 3 (mały)
    │       ├── match1.jpg         # Match 1
    │       ├── match2.jpg         # Match 2
    │       └── match3.jpg         # Match 3
    │
    └── lp-cz/
        ├── index.html             # Losowanie LP (strona główna)
        ├── v1-portal.html         # LP wariant 1
        ├── v2-agegate.html        # LP wariant 2
        ├── v3-quiz.html           # LP wariant 3
        ├── v4-chatbot.html        # LP wariant 4
        └── v5-advertorial.html    # LP wariant 5
```

---

## 🖼️ Zdjęcia - gdzie wrzucić i jak nazwać

### Lokalizacja: `public/assets/images/`

| Plik | Rozmiar | Opis |
|------|---------|------|
| `meta.jpg` | 1200x630px | OG:Image - wyświetla się przy udostępnianiu linku |
| `profile1.jpg` - `profile4.jpg` | 300x400px | Zdjęcia profilowe kobiet |
| `avatar1.jpg` - `avatar3.jpg` | 100x100px | Małe awatary |
| `match1.jpg` - `match3.jpg` | 150x150px | Zdjęcia w wynikach |

**WAŻNE:** Jeśli zdjęcie nie istnieje, wyświetli się inicjał (L, M, P, J).

---

## ⚙️ Konfiguracja (.env)

Przed deploymentem edytuj plik `.env`:

```env
# Serwer
PORT=3000
BASE_URL=https://romancek.cz

# Dashboard - ZMIEŃ HASŁO!
DASHBOARD_USER=twoj_login
DASHBOARD_PASS=twoje_bezpieczne_haslo

# Link afiliacyjny
FIREADS_OFFER_URL=https://fckme.chat/link/3092/21023409
LINK_A=https://fckme.chat/link/3092/21023409
LINK_B=https://fckme.chat/link/3092/21023409

# FireAds IP (dla postbacka)
FIREADS_IP=51.38.159.81
```

---

## 🚀 Deployment na SEOHost VPS

### Krok 1: Przygotuj paczkę

Na swoim komputerze:

```powershell
cd C:\Users\broofie\CascadeProjects\lp-tracker

# Usuń node_modules (zainstalujemy na serwerze)
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item tracker.db -ErrorAction SilentlyContinue

# Spakuj projekt
Compress-Archive -Path * -DestinationPath romancek-deploy.zip -Force
```

### Krok 2: Upload na serwer

1. Zaloguj się do panelu SEOHost
2. Wgraj `romancek-deploy.zip` przez FTP do `/home/user/domains/romancek.cz/`
3. Lub użyj SCP:
```bash
scp romancek-deploy.zip user@serwer:/home/user/domains/romancek.cz/
```

### Krok 3: Rozpakuj i zainstaluj

Połącz się przez SSH:

```bash
ssh user@twoj-serwer.seohost.pl

cd /home/user/domains/romancek.cz/
unzip romancek-deploy.zip -d public_nodejs
cd public_nodejs

# Zainstaluj zależności
npm install --production

# Edytuj konfigurację
nano .env
# Zmień:
# - BASE_URL=https://romancek.cz
# - DASHBOARD_USER=twoj_login
# - DASHBOARD_PASS=bezpieczne_haslo
```

### Krok 4: Uruchom z PM2

```bash
# Zainstaluj PM2 globalnie (jeśli nie masz)
npm install -g pm2

# Uruchom aplikację
pm2 start server.js --name romancek

# Zapisz konfigurację PM2
pm2 save

# Ustaw autostart
pm2 startup
```

### Krok 5: Konfiguracja reverse proxy

Skontaktuj się z supportem SEOHost lub dodaj do `.htaccess` (jeśli Apache):

```apache
RewriteEngine On
RewriteRule ^(.*)$ http://localhost:3000/$1 [P,L]
```

Lub dla Nginx (w konfiguracji domeny):

```nginx
location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_cache_bypass $http_upgrade;
}
```

### Krok 6: SSL (Let's Encrypt)

W panelu SEOHost włącz darmowy certyfikat SSL dla domeny romancek.cz.

---

## 🔗 URL-e po deployu

| URL | Funkcja |
|-----|---------|
| `https://romancek.cz/` | Strona główna (losuje LP) |
| `https://romancek.cz/dashboard` | Panel statystyk (wymaga logowania) |
| `https://romancek.cz/lp-cz/v1-portal` | LP wariant 1 |
| `https://romancek.cz/lp-cz/v2-agegate` | LP wariant 2 |
| `https://romancek.cz/lp-cz/v3-quiz` | LP wariant 3 |
| `https://romancek.cz/lp-cz/v4-chatbot` | LP wariant 4 |
| `https://romancek.cz/lp-cz/v5-advertorial` | LP wariant 5 |

---

## 📊 FireAds - Konfiguracja Postbacka

W panelu FireAds ustaw URL postbacka:

```
https://romancek.cz/postback?sid={sid}&status={status}&payout={payout}
```

---

## 🔐 Dostęp do Dashboardu

Po wejściu na `/dashboard` przeglądarka zapyta o login i hasło.

**Domyślne dane (ZMIEŃ!):**
- Login: `admin`
- Hasło: `romancek2024`

---

## 🛠️ Przydatne komendy PM2

```bash
# Status
pm2 status

# Logi
pm2 logs romancek

# Restart
pm2 restart romancek

# Stop
pm2 stop romancek

# Usuń
pm2 delete romancek
```

---

## ✅ Checklist przed uruchomieniem

- [ ] Wgrano zdjęcia do `public/assets/images/`
- [ ] Wgrano `meta.jpg` (1200x630px)
- [ ] Zmieniono hasło do dashboardu w `.env`
- [ ] Zmieniono `BASE_URL` na `https://romancek.cz`
- [ ] Skonfigurowano reverse proxy
- [ ] Włączono SSL
- [ ] Ustawiono postback w FireAds
- [ ] Przetestowano wszystkie LP
- [ ] Przetestowano dashboard
