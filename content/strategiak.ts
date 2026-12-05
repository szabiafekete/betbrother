/** Strategy guide shown on /strategiak. Plain Hungarian; figures match the app's defaults. */

export type StrategyParam = { name: string; default: string; suggestion: string };

export type StrategyEntry = {
  id: "margin" | "model" | "value" | "kelly" | "flat" | "handicap" | "totals" | "rest" | "clv" | "acca" | "manual";
  title: string;
  whatItDoes: string;
  whenToUse: string;
  params: StrategyParam[];
};

export const INTRO =
  "A value hosszú távon számít. Egy +5%-os fogadás is elveszhet, akár ötször egymás után. A számok sok fogadás átlagában jönnek ki, ezért kis tétekkel és türelemmel használd őket.";

export const STRATEGIES: StrategyEntry[] = [
  {
    id: "margin",
    title: "Tippmix-árrés",
    whatItDoes:
      "Megmutatja, mennyit tesz rá a Tippmix a valós esélyekre. 2,48 és 1,41 szorzónál a két esély összege 111,2%, vagyis az árrés 11,2%. A fair szorzó azt mutatja, mit fizetne a Tippmix árrés nélkül.",
    whenToUse:
      "Két hasonló meccs közül az alacsonyabb árrésű olcsóbb neked. Az NBA-n a Tippmix árrése általában 10 és 12% között van.",
    params: [
      {
        name: "Árrés levonása",
        default: "arányos",
        suggestion:
          "Maradj az arányosnál. A hatvány módszer a nagy esélyes oldalnak ad kicsit nagyobb esélyt; akkor válaszd, ha úgy látod, a Tippmix a meglepetés-szorzókba tesz több árrést.",
      },
    ],
  },
  {
    id: "model",
    title: "Saját modell",
    whatItDoes:
      "A lejátszott meccsek eredményeiből minden csapat kap egy támadó- és egy védőértéket. Ebből jön a várható pontkülönbség és összpontszám, azokból pedig a győzelmi, hendikep- és összpontszám-esély.",
    whenToUse:
      "Ez adja a value-t és a javasolt tétet. Az első hetekben, amíg kevés a lejátszott meccs (kevés adat jelölés), a modell durva becslés; csak kis tétekkel bízz benne. A Statisztika oldalon látod, mennyire talál.",
    params: [
      {
        name: "Visszahúzás",
        default: "5 meccs",
        suggestion: "Ennyi átlagos meccsel hígítja a modell minden csapat értékét. Szezon elején 8–10, decembertől 5. Nagyobb szám óvatosabb modellt ad.",
      },
      { name: "Hazai pálya", default: "+2 pont", suggestion: "Az NBA-ban a hazai előny 1,5 és 2,5 pont között szokott lenni." },
      { name: "Pontkülönbség szórása", default: "12 pont", suggestion: "11 és 13 között szokásos. Ebből lesz a pontkülönbségből győzelmi esély." },
    ],
  },
  {
    id: "value",
    title: "Value",
    whatItDoes:
      "Value = modell esélye × Tippmix-szorzó − 1. A +5% azt jelenti, hogy száz ilyen, egyenként 1000 Ft-os fogadás átlagosan 5000 Ft hasznot hozna, ha a modell esélye pontos.",
    whenToUse:
      "Csak a küszöb feletti value-ra fogadj. Egy meccs value-ja semmit nem garantál, az előny sok fogadás után jön ki.",
    params: [
      {
        name: "Value-küszöb",
        default: "3%",
        suggestion:
          "A Tippmix 11% körüli árrése miatt a modell kis tévedése is könnyen value-nak látszik. Amíg a modellt 100 meccsnél kevesebben ellenőrizted, állítsd 5%-ra.",
      },
    ],
  },
  {
    id: "kelly",
    title: "Kelly",
    whatItDoes:
      "A tétet az előny nagyságához igazítja: nagyobb value és kisebb szorzó nagyobb tétet ad. A teljes Kelly tét (esély × szorzó − 1) / (szorzó − 1) a bankrollból; ennek csak egy részét tesszük meg.",
    whenToUse:
      "Ha már bízol a modell esélyeiben. A teljes Kelly a pontos esélyekre épít, és egy hibás modellel gyorsan elviszi a bankroll nagy részét, ezért mindig csak a töredékét használd.",
    params: [
      { name: "Kelly-hányad", default: "0,25", suggestion: "0,1 és 0,25 között. Kezdetben 0,1, ha a modell még kevés meccsen bizonyított." },
      { name: "Tétplafon", default: "a bankroll 2%-a", suggestion: "Egyetlen fogadás se legyen ennél nagyobb, akármekkora a value." },
      { name: "Kezdő bankroll", default: "100 000 Ft", suggestion: "A fogadásra szánt összeg induláskor. A tétek a mostani bankrollból számolnak: kezdő összeg + az eddigi lezárt fogadások profitja. Csak akkor írd át, ha pénzt teszel hozzá vagy veszel ki." },
    ],
  },
  {
    id: "flat",
    title: "Fix tét",
    whatItDoes: "Minden fogadásra ugyanannyi megy, a bankroll 1%-a.",
    whenToUse:
      "Összehasonlítási alapnak. Ha a Kelly nem hoz többet a fix tétnél, nem éri meg bonyolítani. Kötéshez és value nélküli fogadáshoz az app ezt javasolja.",
    params: [{ name: "Fix tét", default: "a bankroll 1%-a", suggestion: "0,5 és 2% között." }],
  },
  {
    id: "handicap",
    title: "Hendikep",
    whatItDoes:
      "Beírod a Tippmix hendikepvonalát és szorzóját, például Pistons −4,5 @ 1,87, és a modell várható pontkülönbségéből kiszámolja, mekkora eséllyel jön be.",
    whenToUse:
      "Ha a Tippmix vonala messze van a modell várható különbségétől. Ha a modell 6 pontos hazai győzelmet vár, a −4,5-ös vonal 50%-nál jobb esélyű.",
    params: [
      {
        name: "Pontkülönbség szórása",
        default: "12 pont",
        suggestion: "Ha a Statisztika szerint a modell magabiztosabb a valóságnál, emeld 13-ra.",
      },
    ],
  },
  {
    id: "totals",
    title: "Összpontszám",
    whatItDoes:
      "Ugyanez a két csapat együttes pontjaira: Több vagy Kevesebb mint 221,5 @ 1,90. A modell várható összpontszámából számol.",
    whenToUse: "Ha a Tippmix vonala legalább 5 ponttal eltér a modell várható összpontszámától.",
    params: [{ name: "Összpontszám szórása", default: "19 pont", suggestion: "17 és 20 között szokásos." }],
  },
  {
    id: "rest",
    title: "Pihenőnap (back-to-back)",
    whatItDoes:
      "Ha egy csapat az előző napon is játszott (B2B jel), a modell 2 ponttal rontja a várható eredményét. A menetrendet a PropLine eredménylistájából olvassa.",
    whenToUse: "Ha a Tippmix-szorzó nem mozdult a fáradtság miatt. Ilyenkor a pihent ellenfél lehet érdekes.",
    params: [{ name: "Back-to-back levonás", default: "−2 pont", suggestion: "−1 és −3 pont között." }],
  },
  {
    id: "clv",
    title: "CLV (záró szorzó)",
    whatItDoes:
      "Összeveti a szorzódat a kezdés előtti utolsó Tippmix-szorzóval, árrés nélkül. Ha 2,10-ra fogadtál, és kezdéskor a fair szorzó 2,00 volt, a CLV +5%.",
    whenToUse:
      "Ez a leggyorsabb visszajelzés. A profit 100 fogadás után is lehet szerencse, a tartósan pozitív átlagos CLV viszont azt jelzi, hogy jobb áron fogadsz, mint ahova a szorzó kezdésig beáll.",
    params: [
      {
        name: "Cél",
        default: "átlagosan +2% felett",
        suggestion: "Kezdés előtt nyisd meg az appot, hogy legyen friss záró szorzó. A beírt hendikep- és összpontszám-fogadásoknak nincs CLV-je.",
      },
    ],
  },
  {
    id: "acca",
    title: "Kötés",
    whatItDoes:
      "A szorzók összeszorzódnak, de a Tippmix árrése is. Három 11%-os árrésű meccs kötésében az árrés már 37% körül van.",
    whenToUse: "Csak ha minden láb value. Egyetlen negatív value-jú láb az egész kötést negatívvá teheti; a szelvény ilyenkor figyelmeztet.",
    params: [{ name: "Tét", default: "fix tét", suggestion: "Kötésre az app a fix tétet javasolja, Kellyt nem." }],
  },
  {
    id: "manual",
    title: "Egyéni",
    whatItDoes: "Minden fogadás, amit nem a fenti szabályok szerint tettél, például megérzésből.",
    whenToUse: "Külön számoljuk, így a Statisztika oldalon látod, a megérzéseid hoznak-e többet, mint a modell.",
    params: [],
  },
];
