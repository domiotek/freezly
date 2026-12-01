# Freezly

Domowa zamrażarka w pudełkach. Każde pudełko wielokrotnego użytku ma naklejkę z kodem QR. Skan pokazuje, co jest w środku, kiedy to zamrożono i do kiedy trzeba zjeść.

Aplikacja dla jednej osoby, działa pod https://freezly.omiotech.pl (wejście sekretem).

## Co umie

- **Pudełka**: rejestracja hurtem według rozmiaru (S, M, L). Aplikacja nadaje ID, np. M6. ID nigdy nie są używane ponownie, a pudełka się wycofuje, a nie usuwa.
- **Dania**: definiujesz raz, z terminem przydatności (1–12 miesięcy albo bez terminu). Danie można edytować i archiwizować.
- **Napełnianie**: wybierasz danie (albo dodajesz nowe), datę zamrożenia i puste pudełka. Powstaje jedna partia. Pomyłkę cofasz przez „Cofnij napełnienie”, bez śladu w historii.
- **Zamrażarka**: co jest w środku, posortowane od najkrótszego terminu. Termin liczony jest na bieżąco z daty zamrożenia i terminu dania.
- **Wyjmowanie**: pudełko staje się puste, a wyjęcie trafia do historii dania.
- **Naklejki QR**: arkusz A4 na zwykłą drukarkę, 24 naklejki w siatce 3 × 8. Kod prowadzi do `https://freezly.omiotech.pl/b/<ID>`.

Interfejs jest po polsku, projektowany najpierw pod telefon. Na komputerze lista i szczegóły są obok siebie.

## Stos

- [React Router](https://reactrouter.com/) v8 w trybie framework (SSR) na **Cloudflare Workers** (plan darmowy)
- **Cloudflare D1** (SQLite) przez **Drizzle ORM**; migracje generuje drizzle-kit, a stosuje Wrangler
- Zwykły CSS z tokenami (`app/styles/tokens.css`), bez frameworka CSS
- Vitest do testów jednostkowych

## Uruchomienie lokalne

Wymagany Node z `.nvmrc` (np. `nvm install` / `nvm use`).

```bash
npm install
cp .dev.vars.example .dev.vars        # wpisz w nim własny APP_SECRET
npm run db:migrate:local              # lokalna baza D1 w .wrangler/
npm run dev                           # http://localhost:5173
```

Wartość sekretu wygenerujesz tak:

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

## Polecenia

| Co | Polecenie |
|---|---|
| Serwer deweloperski | `npm run dev` |
| Testy | `npm test` |
| Sprawdzenie typów | `npm run typecheck` |
| Build produkcyjny | `npm run build` |
| Nowa migracja po zmianie `app/db/schema.ts` | `npm run db:generate` |
| Migracje lokalnie / na produkcji | `npm run db:migrate:local` / `npm run db:migrate:remote` |
| Ręczny deploy | `npm run deploy` |

## Wdrażanie

Push na `main` uruchamia GitHub Actions (`.github/workflows/ci.yml`):

1. typecheck, testy i build;
2. jeśli przeszły: migracje D1 na produkcji, potem deploy Workera.

Pull requesty są tylko sprawdzane. Sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID` są w środowisku `production` repozytorium.

Sekret dostępu do aplikacji ustawia się w Cloudflare, nie w repo:

```bash
npx wrangler secret put APP_SECRET
```

Zmiana tej wartości wylogowuje wszystkie urządzenia.

## Struktura

```
app/
  routes/        ekrany (konfiguracja tras w app/routes.ts)
  components/    elementy UI przeniesione z makiet
  lib/           logika: *.ts czyste i testowane, *.server.ts zapytania do D1
  db/            schemat Drizzle
migrations/      wygenerowany SQL (commitowany)
workers/app.ts   wejście Workera
openspec/        specyfikacje i historia zmian
design/mockups/  zatwierdzone makiety UI
```

## Jak powstają zmiany

Projekt prowadzony jest w [OpenSpec](https://github.com/Fission-AI/OpenSpec). Każda funkcja to zmiana w `openspec/changes/` z propozycją, specyfikacją (delta), designem i listą zadań. Po wdrożeniu zmiana trafia do `openspec/changes/archive/`, a wymagania do `openspec/specs/`, które opisują, co aplikacja robi dziś.

Zasady pracy w kodzie (m.in. dane zmieniamy tylko w akcjach, niczego z historią nie kasujemy, adresy `/b/<ID>` muszą działać zawsze) są w [CLAUDE.md](CLAUDE.md).
