# RythmApp

Aplikacja Expo (SDK 58) / React Native: tracker aktywności, nastroju i energii.

## Uruchomienie frontendu

Potrzebny Node 20+.

```bash
cd frontend
npm ci
npx expo start
```

Podgląd:

- **Telefon:** zainstaluj Expo Go dla SDK 58 i zeskanuj kod QR z terminala (telefon i komputer w tej samej sieci).
- **Emulator Androida:** w terminalu Expo naciśnij `a` (albo `npx expo start --android`).
- **Przeglądarka:** naciśnij `w` (albo `npm run web`). Przy pierwszym uruchomieniu może być potrzebne `npx expo install react-dom react-native-web @expo/metro-runtime`.

## Uruchomienie z backendem na PC (np. na MacBooku)

Backend, baza i model AI działają na PC z GPU i są dostępne pod prywatnym adresem z tunelu Cloudflare
(adres i klucz publishable u właściciela repo, szczegóły w `infra/README.md`). Lokalnie potrzebny jest tylko frontend:

```bash
cd frontend
cp .env.example .env.local   # uzupełnij wartości (adres API, projekt Supabase, klucz publishable)
npm ci
npx expo start               # w = przeglądarka, i = symulator iOS, QR = Expo Go na telefonie
```

Rejestracja, logowanie, check-iny i „Wyciągnij wnioski” (Bielik) idą przez adres z `EXPO_PUBLIC_API_URL`.

## Motyw

W profilu („Wygląd”) można wybrać motyw: Systemowy, Jasny albo Ciemny. Kolory są w `frontend/src/styles/theme.js` (dwie palety o tych samych kluczach); w komponentach używaj `useTheme()` i `useStyles(makeStyles)`, bez kolorów wpisanych na sztywno.

## Lokalizacja

Przy włączonym GPS aplikacja pobiera pozycję tylko podczas check-inu (uprawnienie „podczas używania”). Na symulatorze iOS pozycję ustawisz przez `xcrun simctl location booted set 50.0647,19.9450`.

## Mapa

Mapa miejsc to Leaflet + Leaflet.heat z kafelkami OpenStreetMap (telefon: WebView, web: iframe). Biblioteki są wbudowane w `frontend/src/components/map/leafletAssets.js`; po ich aktualizacji uruchom `npm run build:map-assets`.

Publiczne serwery kafelków OSM są tylko dla małego ruchu ([zasady](https://operations.osmfoundation.org/policies/tiles/)). Przed wydaniem w sklepie ustaw własną domenę jako Referer (`MAP_BASE_URL` w `MapView.jsx`) albo przejdź na innego dostawcę kafelków.

## Powiadomienia

Przypomnienia o check-inach to lokalne powiadomienia planowane na telefonie (losowe godziny w oknie aktywności, kilka dni naprzód, odświeżane przy otwarciu aplikacji). W profilu jest przycisk „Wyślij testowe powiadomienie”. Na webie nie działają. Push z serwera nie jest zaimplementowany.

Backend musi być w aktualnej wersji, żeby wpisy z powiadomień zapisywały się z `is_manual = false` (po `git pull` na serwerze: `systemctl --user restart rythm-backend`).

## Testy i lint

```bash
cd frontend
npm test
npm run lint
npm run format:check
```
