# PR 4/4: Powiadomienia o check-inach (lokalne)

**Goal:** Telefon przypomina o check-inie w losowych momentach dnia; dotknięcie otwiera formularz z godziną powiadomienia.

**Architecture:** Czysta logika losowania w `utils/schedule.js`, jedyne zetknięcie z `expo-notifications` w `api/notifications.js` (z wariantem `.web.js`), `App.js` spina to ze stanem.

**Gałąź:** `feat/notifications` → baza `feat/map`.

**Stan obecny:** Ustawienia mają `notificationsEnabled`, `notificationsCount` (1–10), `wakeTime`, `sleepTime`. `backend/src/scheduler.js` ma `slots()` i `TODO` zamiast wysyłki (zostaje bez zmian). `CheckInScreen` przyjmuje `scheduledAt`. `POST /checkins` zawsze zapisuje `is_manual: true`. Push z serwera jest poza zakresem.

## Jak przejąć ten PR

```bash
git fetch origin && git checkout <gałąź tego PR>
cd frontend && npm ci
npm test && npm run lint && npm run format:check   # musi być zielone
npx expo start        # i = symulator iOS, w = web
```

- `frontend/.env.local`: skopiuj z `frontend/.env.example` (adres API i publishable key Supabase).
- Backend: `cd backend && npm ci && npm test && npm start` (wymaga `backend/.env`, wzór w `.env.example`; sekrety od autora, nie commitujemy ich).
- Postęp: odhaczaj checkboxy w pliku planu i w opisie PR. Commit po każdym tasku.
- Spec: `docs/superpowers/specs/2026-12-03-theme-mapa-powiadomienia-design.md`.
- Dla agentów: skill `superpowers:executing-plans`.

## Global Constraints

- Expo SDK 58; wszystko działa w Expo Go; web nie może się popsuć.
- Biblioteki tylko przez `npx expo install`. Przed użyciem API przeczytaj dokumentację https://docs.expo.dev/versions/v58.0.0/ (patrz `frontend/AGENTS.md`).
- Projekt jest w JavaScript, bez Expo Router. Nie migrujemy.
- Teksty w aplikacji po polsku, z pełnymi znakami diakrytycznymi.
- TDD: najpierw czerwony test. Moduły natywne mockujemy w testach.
- Nie mergujemy; PR-y są w stosie, merge po kolei od PR 1.
- Draft PR #2 (Bielik) zostaje nietknięty.
- Po zmianach w gałęzi niżej: `git merge <gałąź bazowa>` w gałęzi wyżej (bez force push).

## Review Focus
- Sen po północy (np. 10:00–02:00) → godziny w oknie, także te po północy dzisiaj.
- Ponowne otwarcie aplikacji nie tworzy duplikatów i nie losuje dnia od nowa.
- Dotknięcie powiadomienia przy zamkniętej aplikacji → po przywróceniu sesji otwiera się check-in; to samo dotknięcie nie otwiera go drugi raz.
- Wylogowanie → żadnych dalszych powiadomień; dotknięcie starego przy wylogowaniu nic nie otwiera.
- Zgoda cofnięta w ustawieniach systemu → brak crasha, czytelna informacja w profilu.

## Task 1: Losowanie godzin
**Files:** Create `src/utils/schedule.js`, `tests/schedule.test.js`.

**Interfaces (Produces):** `planNotificationTimes({ count, wakeTime, sleepTime, now, seed }) -> Date[]` (rosnąco, tylko przyszłe, najwyżej 60).

- [x] Algorytm jak `slots()` w `backend/src/scheduler.js`: `len = (end - start) / n`, `pad = min(15, len / 4)`, jedna minuta na blok. Losowość deterministyczna: PRNG zasiany `seed|data|count|wake|sleep`.
- [x] Liczba dni naprzód: `min(7, floor(60 / count))` (limit iOS to 64 oczekujące); okno liczone także od „wczoraj”, gdy sen po północy.
- [x] Testy: `count` czasów na pełny przyszły dzień; wszystkie w oknie; odstępy > 0; nic przed `now`; ta sama para wejść → ten sam wynik; inny dzień → inne minuty; 10:00–02:00 o 00:30 zawiera czasy przed 02:00; `count=10` → ≤ 60; `count=0` lub puste godziny → `[]`.
- [x] Commit `feat(notifications): random check-in times`.

## Task 2: Warstwa powiadomień
**Files:** Create `src/api/notifications.js`, `src/api/notifications.web.js`, `tests/notifications.test.js`; Modify `app.json`. Install: `npx expo install expo-notifications`.

**Interfaces (Produces):**
- `ensurePermission() -> Promise<'granted'|'denied'|'blocked'|'unsupported'>`
- `syncSchedule(settings, { seed, now }) -> Promise<number>` (anuluje wszystko, planuje; 0 gdy wyłączone lub brak zgody; nie pyta o zgodę)
- `cancelSchedule()`, `sendTestNotification() -> Promise<boolean>` (za 5 s)
- `subscribeToTaps(onTap: (scheduledAt: Date) => void) -> unsubscribe` (obejmuje zimny start)

- [x] Kanał Androida `checkins` tworzony przed pytaniem o zgodę. Treść: tytuł „Czas na check-in”, tekst „Co teraz robisz i jak się czujesz?”, `data: { type: 'checkin', scheduledAt }`. Handler pokazuje baner także na pierwszym planie.
- [x] Równoległe wywołania `syncSchedule` są szeregowane.
- [x] Testy z mockiem modułu: kanał przed zgodą; liczba zaplanowanych; wyłączone → tylko anulowanie; obce `data` ignorowane; dwa równoległe sync → brak duplikatów; web → `unsupported`.
- [x] Przed pisaniem sprawdź w dokumentacji v58 nazwy: typ triggera daty, `getLastNotificationResponse`/`clearLastNotificationResponse`, pola handlera.
- [x] Commit `feat(notifications): local scheduling`.

## Task 3: Spięcie z aplikacją
**Files:** Modify `App.js`, `src/screens/OnboardingScreen.jsx`, `src/screens/ProfileScreen.jsx`, testy.

**Interfaces:** `App` dostaje prop `notifications` (domyślnie moduł z Task 2), `OnboardingScreen` prop `requestNotifications = ensurePermission`.

- [x] Przełącznik `push-permission` pyta o zgodę (jak GPS w PR 2); web: „Powiadomienia działają tylko w aplikacji na telefonie.”, przełącznik nadal zapisuje ustawienie konta.
- [x] `syncSchedule` po załadowaniu konta, zapisie ustawień i powrocie aplikacji na pierwszy plan; `cancelSchedule` przy wylogowaniu. Błąd planowania nie blokuje UI.
- [x] Tap → overlay `checkin` z `scheduledAt`; jeśli konto się jeszcze ładuje, tap czeka; „Odpuść check-in” tylko zamyka.
- [x] Profil: „Wyślij testowe powiadomienie” (`testID="test-notification"`), gdy brak zgody → informacja i „Otwórz ustawienia”.
- [x] Testy z fałszywym `notifications` na każdy punkt wyżej; commit `feat(notifications): wire into app`.

## Task 4: `is_manual` w backendzie
**Files:** Modify `backend/src/routes.js`, `frontend/src/api/mappers.js`; testy.

- [x] `POST /checkins` przyjmuje opcjonalne `is_manual: boolean`, domyślnie `true` (wydziel schemat tak, by dało się go przetestować `node --test` bez Supabase).
- [x] `toCheckinBody` wysyła `is_manual: entry.isManual`.
- [x] Commit `feat(backend): accept is_manual on check-in create`; README: jak testować powiadomienia.

## Weryfikacja
- [x] testy frontend i backend, lint, format zielone.
- [x] Symulator: testowe powiadomienie przychodzi; planowanie i anulowanie działa na prawdziwym module.
- [x] E2E z Supabase (backend lokalnie bez schedulera): `is_manual = false` i współrzędne w bazie.
- [ ] Ręcznie: tap w powiadomienie z tła i przy zamkniętej aplikacji (symulatora nie dało się tu klikać; logika ma testy).
- [ ] Web: brak błędów w konsoli.
- [ ] Android: nieprzetestowany (brak SDK) — do sprawdzenia przez kogoś z urządzeniem.
