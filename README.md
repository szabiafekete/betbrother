# BetBrother

Privát NBA-szorzókalkulátor és fogadásnapló Tippmixhez. A Tippmix-szorzókat a [PropLine](https://prop-line.com) API-ból tölti, a csapatokat saját modellel értékeli, és minden fogadásodat nyilvántartja.

## Telepítés Vercelre

Kb. 10 perc. Kell hozzá egy Vercel-fiók (az ingyenes Hobby csomag elég) és a PropLine API-kulcsod.

### 1. A projekt importálása

1. A Vercelen: **Add New… → Project**, majd válaszd a `szabiafekete/betbrother` repót.
2. A **Production Branch** legyen az az ág, amelyiken a kód van (jelenleg `claude/blissful-archimedes-ahm2sh`, vagy `main`, ha már beolvasztottad).
3. A keretrendszert a Vercel magától felismeri (Next.js). Még ne indítsd a telepítést, előbb jön az adatbázis és a változók.

### 2. Adatbázis (Neon)

1. A projektben: **Storage → Create Database → Neon** (Marketplace), ingyenes csomag, régiónak válaszd a Frankfurtot (`eu-central-1`).
2. Kösd a projekthez. A Vercel ekkor magától beállítja a `DATABASE_URL` változót.

A táblákat nem kell kézzel létrehozni: minden telepítés előtt a `vercel-build` parancs lefuttatja az adatbázis-frissítést (`npm run db:migrate`).

### 3. Környezeti változók

**Settings → Environment Variables**, mindhárom környezethez (Production, Preview, Development):

| Név | Mit írj bele |
|---|---|
| `PROPLINE_API_KEY` | A PropLine API-kulcsod. |
| `APP_PASSWORD` | A belépési jelszó, amit kitalálsz. |
| `SESSION_SECRET` | Legalább 32 karakteres véletlen szöveg. |
| `CRON_SECRET` | Egy másik, legalább 32 karakteres véletlen szöveg. |

Véletlen szöveget így kapsz a saját gépeden:

```bash
openssl rand -base64 48
```

A Vercel a `CRON_SECRET` értékét magától elküldi a napi elszámoló futásnak, ezt nem kell máshol beállítani.

Az API-kulcsod szerepelt a beszélgetésünkben. Ha biztosra akarsz menni, kérj újat a PropLine oldalán, és azt írd be.

### 4. Telepítés

**Deployments → Deploy**. Ha kész, nyisd meg a kapott címet, és lépj be a jelszóval.

## Mit csinál magától

- **Szorzók:** a Mai meccsek oldal megnyitásakor tölti le, legfeljebb 10 percenként. A Frissítés gomb 2 percenként egyszer kér újat.
- **Kérés-keret:** napi 900 saját kérésnél, vagy ha a PropLine szerint 100-nál kevesebb maradt, nem kér többet. A felső sávban látod a mai számot.
- **Eredmények és elszámolás:** naponta 09:00 UTC-kor (télen 10:00, nyáron 11:00 magyar idő szerint) a Vercel lefuttatja, és oldalbetöltéskor is frissül (6 óránként egyszer).
- **Az első eredménylekérés** 30 napnyi meccset tölt le, hogy a modellnek legyen miből tanulnia.

## Helyi futtatás

```bash
npm install
```

Valódi adatbázis nélkül, mintaadatokkal (nem használ API-kérést):

```bash
DATABASE_URL=pglite:./.pglite npm run dev:seed
```

```bash
DATABASE_URL=pglite:./.pglite PROPLINE_API_KEY=helyi APP_PASSWORD=jelszo SESSION_SECRET=$(openssl rand -base64 48) npm run dev
```

Tesztek:

```bash
npm test
```
