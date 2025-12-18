# 🚀 Instrukcja Deploymentu na SEOHost

## Wymagania
- Hosting SEOHost z obsługą **Node.js** (plan z SSH i Node.js)
- Domena podpięta do hostingu
- Dostęp SSH lub panel DirectAdmin

---

## ⚠️ WAŻNE: SEOHost i Node.js

SEOHost oferuje różne plany. Sprawdź czy Twój plan obsługuje:
1. **Node.js** - wymagane do uruchomienia backendu
2. **SSH** - do instalacji i zarządzania

Jeśli masz **hosting współdzielony bez Node.js**, masz 2 opcje:
- **Opcja A:** Upgrade do planu z Node.js (VPS lub dedykowany)
- **Opcja B:** Użyj statycznych LP bez backendu (ograniczone trackowanie)

---

## 📋 Krok po kroku (Plan z Node.js)

### 1. Przygotowanie plików

Na swoim komputerze, w folderze `lp-tracker`:

```powershell
# Usuń node_modules i pliki tymczasowe
Remove-Item -Recurse -Force node_modules
Remove-Item -Force tracker.db -ErrorAction SilentlyContinue

# Spakuj projekt
Compress-Archive -Path * -DestinationPath lp-tracker.zip
```

### 2. Upload na serwer

**Przez panel DirectAdmin:**
1. Zaloguj się do DirectAdmin
2. Przejdź do **File Manager**
3. Wejdź do folderu domeny (np. `/domains/romancek.cz/public_html/`)
4. Upload `lp-tracker.zip`
5. Rozpakuj archiwum

**Lub przez FTP/SFTP:**
```
Host: ftp.romancek.cz (lub IP serwera)
User: twój_login
Pass: twoje_hasło
Folder: /domains/romancek.cz/public_html/
```

### 3. Połączenie SSH

```bash
ssh user@romancek.cz
# lub
ssh user@IP_SERWERA -p 22
```

### 4. Instalacja zależności

```bash
cd /home/user/domains/romancek.cz/public_html/

# Sprawdź wersję Node.js
node -v  # Powinno być 18+

# Zainstaluj zależności
npm install --production
```

### 5. Konfiguracja .env

```bash
# Edytuj plik .env
nano .env
```

Zmień wartości:
```env
PORT=3000
BASE_URL=https://romancek.cz

# Twój link afiliacyjny
FIREADS_OFFER_URL=https://fckme.chat/link/3092/21023409
LINK_A=https://fckme.chat/link/3092/21023409
LINK_B=https://fckme.chat/link/3092/21023409

FIREADS_IP=51.38.159.81
```

### 6. Uruchomienie z PM2

```bash
# Zainstaluj PM2 globalnie (jeśli nie ma)
npm install -g pm2

# Uruchom aplikację
pm2 start server.js --name lp-tracker

# Zapisz konfigurację (auto-start po restarcie)
pm2 save
pm2 startup
```

### 7. Konfiguracja Reverse Proxy (Apache/Nginx)

**Dla Apache (.htaccess):**
```apache
RewriteEngine On
RewriteRule ^(.*)$ http://localhost:3000/$1 [P,L]
```

**Lub poproś support SEOHost o konfigurację proxy:**
> "Proszę o skonfigurowanie reverse proxy dla domeny romancek.cz 
> na port 3000 gdzie działa aplikacja Node.js"

### 8. SSL (HTTPS)

W panelu DirectAdmin:
1. Przejdź do **SSL Certificates**
2. Wybierz **Let's Encrypt**
3. Zaznacz domenę i kliknij **Save**

---

## 🔗 Struktura URL po deployu

| URL | Opis |
|-----|------|
| `https://romancek.cz/dashboard` | Panel statystyk |
| `https://romancek.cz/lp-cz/v1-portal` | LP v1 - Klasyczny Portal |
| `https://romancek.cz/lp-cz/v2-agegate` | LP v2 - Age Gate |
| `https://romancek.cz/lp-cz/v3-quiz` | LP v3 - Quiz Funnel |
| `https://romancek.cz/lp-cz/v4-chatbot` | LP v4 - Chatbot |
| `https://romancek.cz/lp-cz/v5-advertorial` | LP v5 - Romancek Style |

---

## 🔧 Konfiguracja FireAds Postback

W panelu FireAds ustaw URL postback:
```
https://romancek.cz/postback
```

Parametry które FireAds wyśle:
- `sid` - ID sesji (zawiera wersję LP i visitor ID)
- `status` - status leada
- `amount` - wartość
- inne...

---

## 📊 Testowanie

### Test lokalny przed uploadem:
```powershell
cd C:\Users\broofie\CascadeProjects\lp-tracker
npm start
# Otwórz http://localhost:3000
```

### Test po deployu:
1. Otwórz `https://romancek.cz/lp-cz/v1-portal`
2. Kliknij w profil lub przycisk
3. Sprawdź czy przekierowuje do oferty
4. Sprawdź dashboard: `https://romancek.cz/dashboard`

### Test postback (symulacja):
```bash
curl "https://romancek.cz/postback?sid=cz-v1-portal_test123&status=1&amount=5.50"
```

---

## 🛠️ Rozwiązywanie problemów

### Aplikacja nie działa:
```bash
# Sprawdź logi PM2
pm2 logs lp-tracker

# Restart
pm2 restart lp-tracker
```

### Port 3000 zajęty:
```bash
# Zmień port w .env na inny (np. 3001)
PORT=3001
pm2 restart lp-tracker
```

### Brak uprawnień:
```bash
chmod +x server.js
chmod -R 755 public/
```

### Baza danych nie działa:
```bash
# Sprawdź czy better-sqlite3 się skompilował
npm rebuild better-sqlite3
```

---

## 📁 Struktura plików na serwerze

```
/home/user/domains/romancek.cz/public_html/
├── server.js           # Główny serwer
├── database.js         # Konfiguracja bazy
├── package.json        # Zależności
├── .env                # Konfiguracja (EDYTUJ!)
├── tracker.db          # Baza SQLite (tworzy się automatycznie)
├── node_modules/       # Zależności (po npm install)
└── public/
    ├── dashboard.html  # Panel statystyk
    ├── assets/
    │   ├── images/     # TUTAJ WRZUĆ ZDJĘCIA
    │   └── videos/     # TUTAJ WRZUĆ WIDEO
    └── lp-cz/
        ├── v1-portal.html
        ├── v2-agegate.html
        ├── v3-quiz.html
        ├── v4-chatbot.html
        └── v5-advertorial.html
```

---

## 🖼️ Dodawanie zdjęć

Upload zdjęcia do `/public/assets/images/`:
- `profile1.jpg` - `profile4.jpg` (galeria profili)
- `avatar1.jpg` - `avatar3.jpg` (miniatury)
- `match1.jpg` - `match3.jpg` (wyniki)

Zalecane rozmiary:
- Profile: 300x400px
- Avatary: 100x100px
- Wideo: max 5MB, format .mp4

---

## 🆘 Kontakt z supportem SEOHost

Jeśli potrzebujesz pomocy z konfiguracją Node.js:

**Temat:** Konfiguracja aplikacji Node.js
**Treść:**
```
Dzień dobry,

Proszę o pomoc w konfiguracji aplikacji Node.js na domenie romancek.cz.

Potrzebuję:
1. Włączenia obsługi Node.js 18+
2. Konfiguracji reverse proxy z domeny na port 3000
3. Certyfikatu SSL Let's Encrypt

Aplikacja znajduje się w: /domains/romancek.cz/public_html/
Uruchamiana komendą: node server.js

Dziękuję
```

---

## ✅ Checklist przed startem kampanii

- [ ] Aplikacja działa na serwerze
- [ ] SSL aktywny (https://)
- [ ] Link afiliacyjny w .env poprawny
- [ ] Postback URL ustawiony w FireAds
- [ ] Zdjęcia uploadowane
- [ ] Test kliknięcia → przekierowanie działa
- [ ] Dashboard pokazuje statystyki
