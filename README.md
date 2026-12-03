# Elektroinstalace JD – web jdelectro.cz

Statický web elektrikáře Jaroslava Drahokoupila. Čisté HTML + CSS + vanilla JS, bez buildu a bez závislostí.
Hostování: GitHub Pages, formulář: Google Apps Script → Google tabulka + e-mail.

---

## Co je kde

```
index.html                    hlavní stránka (one-page: služby, postup, realizace, o mně, reference, FAQ, kontakt)
dekuji.html                   poděkování po odeslání formuláře (noindex)
404.html                      chybová stránka (GitHub Pages ji použije automaticky, noindex)
ochrana-osobnich-udaju.html   zásady ochrany osobních údajů (GDPR) k formuláři
CNAME                         vlastní doména pro GitHub Pages (jdelectro.cz)
robots.txt, sitemap.xml       pro vyhledávače
favicon.svg                   ikona v záložce (znak zvětšený a ztučněný pro 16–32 px)
favicon-16.png, favicon-32.png  PNG ikony pro starší prohlížeče
apple-touch-icon.png          ikona na plochu iPhonu (180 × 180)
site.webmanifest              ikony pro Android
_config.yml                   říká GitHub Pages, ať nezveřejňuje README, apps-script/ a design/
images/                       logo (SVG): logo.svg = znak v kruhu, logo-text*.svg = znak + název
assets/css/style.css          všechny styly (barvy a písmo nahoře v :root)
assets/js/main.js             menu, lightbox, předvyplnění služby
assets/js/form.js             validace a odeslání formuláře (URL Apps Scriptu nahoře)
assets/fonts/                 Barlow 400/500 (text) a Barlow Semi Condensed 700 (nadpisy), woff2 s češtinou, licence OFL
assets/img/                   obrázky (zatím zástupné), og-image.jpg, ikony
assets/img/realizace/         fotky realizací + před/po
apps-script/Code.gs           backend formuláře pro Google Apps Script
```

Lokální náhled: ve složce webu spusťte `python -m http.server 8000` a otevřete http://localhost:8000.
(Soubor index.html nejde otevřít napřímo dvojklikem, cesty začínají `/`.)

---

## Jak upravit web

### Zástupné texty (TODO)
Všechny neznámé údaje jsou ve zdrojovém kódu označené komentářem `<!-- TODO: … -->` a na webu jsou vidět
žlutě podbarvené nebo v hranatých závorkách. Hledejte (Ctrl+Shift+F ve VS Code):

| Hledat | Nahradit za | Kde |
|---|---|---|
| `XXXXXXXXX` (9× X) | číslo bez předvolby a mezer, např. `777123456` | odkazy `tel:` a WhatsApp (`wa.me/420…`), form.js, JSON-LD |
| `XXX XXX XXX` | číslo s mezerami, např. `777 123 456` (předvolba +420 už je před ním) | viditelný text na všech stránkách, form.js, Code.gs |
| `TODO@jdelectro.cz` | e-mail | všechny stránky, Code.gs |
| `[MĚSTO]`, `[Obec …]` | město a obce působnosti | index.html (title, description, H1, působnost) |
| `[IČO]`, `[Sídlo…]` | IČO a sídlo dle živnostenského rejstříku | patičky, kontakt, GDPR |
| `TODO` | – | zbytek (JSON-LD, odkazy na Instagram/Google, FAQ…) |

Po doplnění údaje **smažte i třídu `todo`** u daného prvku (žluté podbarvení).

**Trust signály v hero** (odborná způsobilost, pojištění, roky praxe, hodnocení na Googlu) jsou skryté
atributem `hidden`. Po doplnění skutečného údaje odstraňte `hidden` u položky `<li>` i u `<ul class="trust">`.
Nevyplněné nechte skryté.

**Recenze** v sekci Reference jsou jen šablona. Vložte skutečné recenze (ideálně zkopírované z Googlu,
se souhlasem zákazníka) a upravte počet hvězdiček a `aria-label`.

**FAQ**: odpovědi doplňte do `<details>` a **stejný text** i do `FAQPage` JSON-LD v `<head>` index.html.

### Vzhled
Styl „řemeslo a technika“: teplá bílá, grafit, žlutá jen jako akcent (tlačítka, podtržení, čísla, štítky),
ostré rohy (max 4 px), tenké linky, číslované sekce 01–08, výstražná páska jen střídmě (CTA pruh, formulář).
Bez barevných přechodů, stínů, záře a animací při scrollu. Nejmenší písmo na webu je 16 px.

### Barvy
V `assets/css/style.css` nahoře v `:root`:
- `--c-ink` – grafit `#23262B` (tmavé plochy, text) – stejný jako v logu
- `--c-accent` – žlutá firmy `#F2B200` pro tlačítka (text na ní je tmavý `--c-on-accent`) – stejná jako v logu
- `--c-bg-alt` – světle šedé pozadí sekcí

Kontrast: žlutou nepoužívejte jako text na bílém pozadí (nesplní přístupnost). Na tmavém je v pořádku.

### Fotky
Zástupné rámečky „FOTO: …“ (výstražná páska) v `assets/img/` nahraďte skutečnými fotkami **se stejnými názvy
souborů**, pak není třeba sahat do HTML. Na každém rámečku je napsané, co na fotce má být, a cílový rozměr.

| Soubor | Poměr | Šířky (px) |
|---|---|---|
| `hero-jaroslav-{600,900,1200}.webp` | 4:3 | 600, 900, 1200 |
| `o-mne-portret-{400,800}.webp` | 4:5 | 400, 800 |
| `realizace/realizace-N-{600,1200}.webp` | 4:3 | 600, 1200 |
| `realizace/pred-…`, `realizace/po-…` | 4:3 | 600, 1200 |
| `mapa-pusobnosti-{600,1200}.webp` | 3:2 | 600, 1200 |
| `og-image.jpg` (náhled při sdílení, teď s logem) | 1200 × 630 | JPG |

Převod do WebP:
- **Bez instalace:** https://squoosh.app – nahrát fotku, vpravo zvolit WebP, kvalita 75–80, *Resize* na danou šířku.
- **Hromadně** (nástroj `cwebp` od Googlu): `cwebp -q 78 -resize 1200 0 foto.jpg -o realizace-1-1200.webp`
- Cíl: do ~150 kB na 1200px fotku. Fotky před převodem ořízněte na správný poměr stran.

Upravte i popisky (`alt` a `<figcaption>`): co je na fotce a kde (např. „Nový rozvaděč v RD, Obec“).
Další realizaci přidáte zkopírováním jednoho `<li>…</li>` v galerii.

### Logo
Podle návrhu „12 Jeden tah · Odznak“ (zdroj v `design/logo/`, na web se nepublikuje). Soubory v `images/`:

| Soubor | Použití |
|---|---|
| `logo.svg` | znak ve žlutém kruhu (profilovka, nálepka, razítko) |
| `logo-text.svg` | znak + „Elektroinstalace JD“, grafitový text – na světlé pozadí |
| `logo-text-dark.svg` | znak + „Elektroinstalace JD“, bílý text – na tmavé pozadí (hlavička a patička webu) |
| `logo-dark.svg` | grafitový kruh, bílý znak, žlutá tečka (Instagram – tmavá, na žluté) |
| `logo-cerna.svg`, `logo-bila.svg` | jednobarevné verze (černá / bílá) |

Text v logu je převedený na křivky (Barlow Semi Condensed 700), takže logo nepotřebuje žádný font.
V 16 px je znak z návrhu příliš tenký, proto `favicon.svg` a `favicon-16.png` mají znak o 20 % větší
a s tučnějším tahem; `favicon-32.png`, `apple-touch-icon.png` a `assets/img/icon-*.png` jsou přesně podle návrhu.

---

## Formulář (Google Apps Script)

Formulář odesílá data na Google Apps Script, ten je zapíše do Google tabulky a pošle e-maily.
Zdarma, bez serveru a bez cookies.

1. **Tabulka:** na https://sheets.google.com vytvořte prázdnou tabulku (např. „Poptávky – web“).
   Z adresy zkopírujte ID: `docs.google.com/spreadsheets/d/`**`TOTO_JE_ID`**`/edit`.
2. **Skript:** v tabulce *Rozšíření → Apps Script*. Smažte obsah `Code.gs` a vložte obsah souboru
   `apps-script/Code.gs` z tohoto repozitáře.
3. Nahoře v `CONFIG` vyplňte `NOTIFY_EMAIL` (kam chodí poptávky), `SHEET_ID`, `PHONE`,
   případně `RESPONSE_TIME`. Uložte (Ctrl+S).
4. **Test v editoru:** nahoře vyberte funkci `testSubmission` → *Spustit*. Google si vyžádá oprávnění
   (Tabulky, Gmail): povolte je. U hlášky „Google tuto aplikaci neověřil“ klikněte na *Rozšířené → Přejít na…*
   (jde o váš vlastní skript). Do tabulky přibude testovací řádek a přijdou 2 e-maily.
5. **Nasazení:** *Nasadit → Nové nasazení →* ozubené kolo *→ Webová aplikace*.
   - *Spustit jako:* **Já** (Execute as: Me)
   - *Kdo má přístup:* **Kdokoli** (Who has access: Anyone)
   - *Nasadit* → zkopírujte **URL webové aplikace** (končí `/exec`).
6. **Vložte URL** na dvě místa:
   - `assets/js/form.js` → konstanta `FORM_ENDPOINT`
   - `index.html` → atribut `action` u `<form id="poptavka-form">` (pro odeslání bez JavaScriptu)
7. **Otestujte** na živém webu: vyplňte formulář (počkejte aspoň 3 s), po odeslání musí naskočit
   stránka Děkuji, v tabulce nový řádek a v e-mailu poptávka. Odpověď na e-mail jde rovnou zákazníkovi.
8. **Úpravy skriptu později:** *Nasadit → Spravovat nasazení →* tužka *→ Verze: Nová verze → Nasadit*.
   URL zůstane stejná. (Nové nasazení by vytvořilo novou URL.)

**Ochrana proti spamu:** skryté pole (honeypot), minimální čas vyplnění 3 s, limit 5 odeslání za hodinu
ze stejného telefonu/e-mailu. Roboti dostanou „úspěch“, ale nic se neuloží.

**Limity:** běžný Gmail účet pošle přes Apps Script cca **100 e-mailů denně** (Google Workspace cca 1500).
Každá poptávka spotřebuje 1–2 e-maily, takže pro malou firmu je to dostatečné.

---

## Nasazení na GitHub Pages

1. Nahrajte repozitář na GitHub (může být veřejný; u soukromého je Pages jen v placeném tarifu).
2. *Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save.*
3. *Custom domain:* `jdelectro.cz` → Save (soubor `CNAME` už v repozitáři je).
4. Po nastavení DNS (níže) a vydání certifikátu zaškrtněte **Enforce HTTPS** (může trvat až hodinu).
5. **Ověřte doménu** v nastavení účtu: *profil → Settings → Pages → Add a domain*. Přidáte TXT záznam
   do DNS. Zabrání to tomu, aby doménu převzal někdo jiný.

### DNS u registrátora domény
| Typ | Název | Hodnota |
|---|---|---|
| A | `@` | 185.199.108.153 |
| A | `@` | 185.199.109.153 |
| A | `@` | 185.199.110.153 |
| A | `@` | 185.199.111.153 |
| AAAA (volitelné) | `@` | 2606:50c0:8000::153 |
| AAAA (volitelné) | `@` | 2606:50c0:8001::153 |
| AAAA (volitelné) | `@` | 2606:50c0:8002::153 |
| AAAA (volitelné) | `@` | 2606:50c0:8003::153 |
| CNAME | `www` | `<uzivatel>.github.io` |

Původní A/AAAA záznamy pro `@` (např. parkovací stránku registrátora) smažte.
Propagace DNS může trvat **24–48 hodin**. Ověření: `nslookup jdelectro.cz`.

---

## Analytika bez cookies (volitelné)

Web teď nic neměří, takže nepotřebuje cookie lištu. Pokud budete chtít vidět návštěvnost:
- **Cloudflare Web Analytics** (zdarma, bez cookies): https://dash.cloudflare.com → *Analytics & Logs →
  Web Analytics → Add a site* → zadat `jdelectro.cz` → zkopírovat `<script … beacon.min.js …>` a vložit
  ho před `</body>` do všech HTML stránek.
- Alternativy: Plausible, Umami (placené / vlastní hosting), také bez cookies.

Do zásad ochrany osobních údajů pak doplňte odstavec o měření návštěvnosti. Google Analytics
nepoužívejte bez cookie lišty se souhlasem.

---

## Po spuštění: checklist

- [ ] Doplnit všechny TODO (viz seznam níže) a nahradit zástupné fotky
- [ ] **Firma na Googlu** (Google Business Profile): stejný název, adresa a telefon jako na webu, odkaz na web
- [ ] **Firmy.cz** (Seznam): v ČR důležité kvůli vyhledávání na Seznamu a Mapy.com
- [ ] **Google Search Console**: ověřit doménu, odeslat `https://jdelectro.cz/sitemap.xml`
- [ ] **Seznam Webmaster** (https://webmaster.seznam.cz): přidat web, odeslat sitemap
- [ ] Odkaz na web do **Instagram bio**
- [ ] Požádat první zákazníky o **recenzi na Googlu** (odkaz „Napsat recenzi“ z Firmy na Googlu)
- [ ] Doplnit odkazy do `sameAs` v JSON-LD (Instagram, Google, Firmy.cz)
- [ ] Otestovat strukturovaná data: https://search.google.com/test/rich-results
- [ ] Ověřit odeslání formuláře z telefonu

Názvy, adresa a telefon (NAP) musí být **všude stejné**: web, Google, Firmy.cz, Instagram.

---

## Kompletní seznam TODO

**Údaje o firmě**
- Telefon (+ zda je i na WhatsApp)
- E-mail (ideálně na doméně jdelectro.cz)
- IČO, sídlo (ulice, PSČ, obec)
- Hlavní město a seznam obcí působnosti, případně dojezdová vzdálenost v km
- Otevírací doba / kdy je k zastižení
- Rok založení / počet let praxe
- Odborná způsobilost dle NV 194/2022 Sb. (který paragraf)
- Pojištění odpovědnosti (ano/ne, případně výše)
- Plátce DPH ano/ne
- Cenová hladina pro JSON-LD `priceRange`
- URL: Instagram, Firma na Googlu (recenze + odkaz „Napsat recenzi“), Firmy.cz, Mapy.com

**Obsah**
- Potvrdit seznam služeb (hlavně revize, hromosvody, nabíječky pro elektromobily)
- Potvrdit výhody v hero (rychlá reakce, cena předem, úklid) a dobu odpovědi „do 24 hodin“
- Potvrdit, že volá zpět zmeškané hovory (text v sekci Kontakt)
- Osobní text „O mně“ (3–5 vět)
- Odpovědi na 6 otázek ve FAQ (+ zkopírovat do JSON-LD)
- 3 skutečné recenze
- Popisky realizací (co, kde) a popis před/po
- Doba uchování poptávek a datum účinnosti v zásadách ochrany osobních údajů

**Grafika**
- Fotka Jaroslava při práci (hero), portrét (O mně)
- 6+ fotek realizací, 1 dvojice před/po
- Obrázek mapy působnosti
- (volitelně) OG obrázek s fotkou místo současného s logem

**Technické**
- URL Apps Scriptu do `form.js` a `action` formuláře
- `CONFIG` v `apps-script/Code.gs` (e-mail, ID tabulky, telefon)
