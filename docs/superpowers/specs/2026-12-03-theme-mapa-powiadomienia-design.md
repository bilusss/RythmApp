# RythmApp: dark theme, mapa z lokalizacją, powiadomienia

Data: 2026-12-03. Status: zaakceptowany. Plany: `docs/superpowers/plans/`.

## Cel

Dodać do aplikacji trzy brakujące elementy: ciemny motyw, prawdziwą mapę z pobieraniem lokalizacji i
powiadomienia o check-inach. Każdy krok to osobny PR, sprawdzony w działającej aplikacji.

## Non-goals

- Push wysyłany z backendu (FCM/APNs, EAS, development build).
- Lokalizacja w tle. Pobieramy ją tylko w momencie zapisu check-inu.
- Migracja na Expo Router lub TypeScript (mimo zaleceń `AGENTS.md`, projekt ich nie używa).
- Zmiany w draft PR #2 (Bielik). Nie mergujemy żadnego PR.

## Ograniczenia

- Expo SDK 58, wszystko musi działać w Expo Go. Web nie może się popsuć.
- Biblioteki instalujemy przez `npx expo install`. Przed użyciem API sprawdzamy dokumentację v58.
- Każdy PR przechodzi `npm test`, `npm run lint`, `npm run format:check`.
- Teksty w aplikacji po polsku.

## Rozważane warianty

| Obszar | Warianty | Wybór i powód |
|---|---|---|
| Powiadomienia | lokalne / push z backendu / lokalne i później push | **Lokalne** (wybór autora): działają w Expo Go, bez serwera 24/7. Minus: harmonogram odnawia się po otwarciu aplikacji. |
| Mapa | `react-native-maps` / Leaflet + OpenStreetMap / `expo-maps` | **Leaflet + OSM** (wybór autora): prawdziwa heatmapa, bez klucza API, także na webie. Minus: działa w WebView. `expo-maps`: iOS 17+, niepotwierdzone Expo Go i heatmapa. |
| Baza PR | `main` / `feat/bielik-insights` / najpierw naprawa PR #2 | **`main`** (wybór autora). Minus: PR #2 dostanie więcej konfliktów. |

## Kolejność PR (stos)

Każdy PR ma jako bazę gałąź poprzedniego. Merge po kolei od pierwszego, po stronie autora.

### PR 1: Dark theme (`feat/dark-theme`)

- `theme.js`: dwie palety (jasna bez zmian wizualnych, ciemna) o tych samych nazwach tokenów.
- `ThemeProvider` + `useTheme()`. Style budowane z palety (`makeStyles(colors)`).
- Kolory wpisane na sztywno w ekranach i komponentach trafiają do tokenów. Kolory kategorii
  dostają ciemne warianty tła i tekstu.
- Profil: „Wygląd” z opcjami Systemowy / Jasny / Ciemny, domyślnie Systemowy, zapis w AsyncStorage.
- `app.json`: `userInterfaceStyle: automatic`. StatusBar zgodny z motywem.
- Testy: wybór palety, zapis preferencji, render ekranów w obu motywach.

### PR 2: Pobieranie lokalizacji (`feat/location`)

- `expo-location`, tylko uprawnienie „podczas używania”, opis uprawnienia po polsku.
- `getCurrentCoords()` działa na iOS, Androidzie i webie, z limitem czasu; zapis check-inu nigdy
  nie blokuje się na GPS.
- Włączenie przełącznika GPS w konfiguracji prosi o zgodę. Przy odmowie przełącznik zostaje
  wyłączony i pokazujemy, jak zmienić to w ustawieniach systemu.
- Ekran check-inu pokazuje prawdziwy stan: pobieranie / pobrana / niedostępna / wyłączona
  (dziś zawsze pisze „pobrana automatycznie”).

### PR 3: Mapa (`feat/map`)

- Leaflet + `leaflet.heat` z kafelkami OpenStreetMap: na telefonie w `react-native-webview`,
  na webie bez WebView. Biblioteka jest dołączona do aplikacji, z sieci idą tylko kafelki.
- Dane: wpisy `done` z ostatnich 7 dni ze współrzędnymi; heatmapa plus etykiety dominującej
  kategorii (obecna logika `locationClusters`).
- Widoczna atrybucja OSM i poprawny Referer (wymóg zasad kafelków OSM). Ciemne kafelki przez
  filtr CSS.
- Nazwy kategorii są wpisywane przez użytkownika, więc do HTML trafiają tylko jako dane
  z ucieczką znaków.
- Stany: brak zgody, brak danych, brak sieci.
- Przycisk „Moja lokalizacja” centruje mapę.

### PR 4: Powiadomienia (`feat/notifications`)

- `expo-notifications`, powiadomienia lokalne.
- Losowanie godzin jak w specyfikacji 3.1: okno aktywności dzielone na N bloków, po jednej losowej
  minucie, obsługa snu po północy.
- Planowanie na kilka dni naprzód w granicy 64 oczekujących na iOS. Odświeżenie po otwarciu
  aplikacji i zmianie ustawień; anulowanie po wyłączeniu i wylogowaniu.
- Zgoda przy włączaniu przełącznika, kanał na Androidzie.
- Dotknięcie powiadomienia (także przy zamkniętej aplikacji) otwiera check-in z godziną
  powiadomienia. Backend: `POST /checkins` przyjmuje opcjonalne `is_manual`, żeby takie wpisy nie
  były oznaczane jako ręczne.
- Profil: przycisk „Wyślij testowe powiadomienie”.
- Web: informacja, że powiadomienia działają tylko na telefonie.
- Harmonogram serwerowy (`queued`/`sent`) zostaje bez zmian i nie jest używany przez aplikację.

## Testowanie

- TDD dla logiki (motyw, uprawnienia, dane mapy, losowanie godzin), moduły natywne mockowane.
- Ręcznie: symulator iOS (Expo Go) i web, ze zrzutami ekranu opisanymi w PR.
- Test całej ścieżki: backend lokalnie z `backend/.env` i jedno konto testowe w Supabase autora
  (zostają po nim dane testowe; dane innych kont nie są ruszane).
- Android: brak SDK na tym komputerze, więc nie będzie przetestowany; PR to zaznaczą.

## Decyzje zostawione wykonawcy

Konkretne kolory ciemnej palety, liczba planowanych dni, parametry heatmapy, podział na pliki.
