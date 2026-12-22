# GOESTA Antwerp — pure statice website

Volledige website in **alleen HTML, CSS en vanilla JavaScript**. Geen framework,
geen npm, geen build-stap. Klaar om naar een GitHub-repository te uploaden en
met **GitHub Pages** gratis online te zetten.

## 1. Uploaden naar GitHub

1. Maak op <https://github.com/new> een repository aan, bijvoorbeeld
   `goesta-website` (publiek).
2. Upload **de inhoud van deze map** (`index.html`, `menu.html`, `css/`, `js/`,
   `images/`, `videos/`, …) via **Add file → Upload files**, of met git:

   ```bash
   cd goesta-website
   git init
   git add .
   git commit -m "GOESTA Antwerp static site"
   git branch -M main
   git remote add origin https://github.com/JOUW-GITHUB-NAAM/goesta-website.git
   git push -u origin main
   ```

   Let erop dat `index.html` aan de **root van de repository** staat (dus niet
   in een extra bovenliggende map).

## 2. GitHub Pages aanzetten

GitHub → je repository → **Settings → Pages**:

- **Source:** `Deploy from a branch`
- **Branch:** `main` / `/ (root)` → **Save**

Na een minuut of twee staat de site op:

```
https://JOUW-GITHUB-NAAM.github.io/goesta-website/
```

Omdat alle paden **relatief** zijn (`css/style.css`, `images/…`, `menu.html`),
werkt de site ook in deze submap.

## 3. Foto's en video's

Alle 18 foto's staan in `images/` en de 6 video's in `videos/`. Voeg eigen
bestanden toe met dezelfde bestandsnaam, of pas de namen aan in `index.html`
en `js/menu-data.js`.

## 4. Formulieren laten werken (`FORM_ENDPOINT`)

GitHub Pages heeft **geen backend**. In `js/main.js` staat bovenaan:

```js
var FORM_ENDPOINT = ""; // plak hier je Formspree-/Getform-URL
```

- **Leeg (standaard):** bij “Drop jouw craving” en “Afhaling aanvragen” krijg
  je een nette melding met de knoppen **“Kopieer bericht”** en
  **“Stuur via Instagram DM”** (`https://www.instagram.com/goestaantwerp/`).
  De nieuwsbrief opent je e-mailprogramma.
- **Met Formspree (gratis):** maak een form aan op <https://formspree.io>,
  plak de endpoint (`https://formspree.io/f/xxxxxx`) bij `FORM_ENDPOINT`.
  Alle formulieren posten dan als JSON naar die endpoint.

## 5. Eigen domein `goestaantwerp.be`

1. GitHub → repo → **Settings → Pages → Custom domain**:
   `goestaantwerp.be` → **Save**. Vink **Enforce HTTPS** aan als het certificaat
   klaar is.
2. Stel bij je domeinregistrar (Combell, TransIP, …) in:
   - **A-records** voor het apex-domein naar de GitHub Pages-IP's:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - **CNAME** voor `www` → `JOUW-GITHUB-NAAM.github.io`
3. Het bestand `CNAME` wordt door GitHub automatisch aangemaakt; wil je het
   zelf toevoegen, maak dan een bestand `CNAME` met als enige inhoud
   `goestaantwerp.be`.
4. Vervang in `robots.txt` en `sitemap.xml` de placeholder
   `JOUW-GITHUB-NAAM.github.io/goesta-website` door je eigen domein.

## Bestandsstructuur

```
goesta-website/
├── index.html        # homepage (11 secties + Reels)
├── menu.html         # volledig menu met filters, zoek en aanvraaglijst
├── 404.html          # "Deze pagina is opgegeten"
├── css/style.css     # alle styling + CSS-variabelen
├── js/menu-data.js   # de 14 menu-items
├── js/main.js        # alle interactie (één bestand, geen modules)
├── images/           # 18 foto's
├── videos/           # 6 mp4's
├── favicon.svg
├── robots.txt
├── sitemap.xml
└── .nojekyll
```

Gemaakt voor GOESTA Antwerp — *Goesting kent geen guren.*
