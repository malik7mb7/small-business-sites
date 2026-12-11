# small-business-sites

Free Arabic and English website templates for small businesses, built from one data file into static pages that you can put on any static web host.

![The English landing page of an invented repair workshop, with its name on a blue sign, a WhatsApp button, a map button and three highlight cards](docs/screenshots/landing-en.png)

You write your business details in a text file (JSON), run one command, and get a folder with the finished pages. A business owner with a little technical help can do this. Developers can also change the templates, which are plain JavaScript with no packages to install.

## Templates

| Template | What you get |
|---|---|
| `landing` | One page: name, tagline, about text, highlights, contact buttons and opening hours. |
| `menu` | Sections and priced items, a QR code of the menu address and a printable table card. |
| `catalogue` | Products in sections with quantity buttons and a total. The order opens in WhatsApp as a ready message. |
| `site` | Four pages from one data file: home, services, about us and contact. |

All four templates share these features:

- Arabic (right to left) and English (left to right) from the same data file, or one of the two only.
- Light and dark appearance that follows the visitor's device, and print styles.
- One self-contained HTML file per page. The pages load no web fonts, scripts, images or trackers from other servers.
- A theme colour that you choose. Text colours are adjusted from it to keep a contrast of at least 4.5 to 1.
- The data is checked before anything is written, and an error names the field to fix.
- A Content-Security-Policy in every page.

| Arabic menu | Arabic catalogue on a phone |
|---|---|
| ![An Arabic restaurant menu with section buttons and priced dishes in Jordanian dinars](docs/screenshots/menu-ar.png) | ![An Arabic product catalogue on a narrow screen, with quantity buttons and a bar showing the number of items and the total](docs/screenshots/catalogue-ar-phone.png) |

| Arabic site in dark appearance | Printable table card |
|---|---|
| ![The Arabic home page of a plant nursery in dark appearance, with page links, contact buttons and three services with prices](docs/screenshots/site-ar-dark.png) | ![A table card with the restaurant name, a scan instruction in Arabic and English, a QR code and the menu address](docs/screenshots/table-card.png) |

All businesses, numbers and addresses in the examples and screenshots are invented.

## Requirements

- Node.js 22 or newer.
- No packages. You do not need to run `npm install`.

## Quick start

Get the code, go into its folder and build the four examples:

```bash
git clone https://github.com/malik7mb7/small-business-sites.git
cd small-business-sites
npm run build
```

Without Git, download the ZIP file from the green **Code** button on GitHub, unpack it and open a terminal in its folder.

Output:

```text
> small-business-sites@0.1.1 build
> node scripts/build-examples.mjs

write  index.html
write  en/index.html

2 file(s) in dist/catalogue
write  index.html
write  en/index.html

2 file(s) in dist/landing
write  index.html
write  en/index.html
write  table-card.html
write  qr.svg

4 file(s) in dist/menu
write  index.html
write  services.html
write  about.html
write  contact.html
write  en/index.html
write  en/services.html
write  en/about.html
write  en/contact.html

8 file(s) in dist/site
```

Open `dist/menu/index.html` (or any other `index.html`) in a browser to see the result.

## Usage

```bash
node bin/build.mjs <data.json> --out <folder>
```

`--out=<folder>` works too. `node bin/build.mjs --help` prints the options, and `--version` prints the version. The exit code is 0 when the site was written, 1 for a problem with the data or the folder, and 2 for wrong usage.

The easiest way to start is to copy the file in [examples/](examples/) that is closest to your business, change the texts and build it.

| Example | Template |
|---|---|
| [examples/landing.json](examples/landing.json) | `landing` |
| [examples/menu.json](examples/menu.json) | `menu` |
| [examples/catalogue.json](examples/catalogue.json) | `catalogue` |
| [examples/site.json](examples/site.json) | `site` |

### A small complete data file

Save this as `my-menu.json` in the repository folder. Save it as UTF-8 so that the Arabic text stays readable.

```json
{
  "template": "menu",
  "demo": true,
  "url": "https://example.com/menu/",
  "currency": "JOD",
  "business": {
    "name": { "ar": "مقهى تجريبي", "en": "Example Cafe" },
    "tagline": { "ar": "قهوة وشاي", "en": "Coffee and tea" }
  },
  "sections": [
    {
      "title": { "ar": "المشروبات", "en": "Drinks" },
      "items": [
        { "name": { "ar": "قهوة عربية", "en": "Arabic coffee" }, "price": "0.750" },
        { "name": { "ar": "شاي بالنعنع", "en": "Mint tea" }, "price": "0.500" }
      ]
    }
  ],
  "contact": { "country": "JO", "whatsapp": "079 000 0000" }
}
```

Build it:

```bash
node bin/build.mjs my-menu.json --out dist/my-menu
```

```text
write  index.html
write  en/index.html
write  table-card.html
write  qr.svg

4 file(s) in dist/my-menu
```

The first language in `languages` is written to the root of the folder. The second one goes into a folder named after it, here `en/`.

### When something is wrong

Nothing is written when the data has a mistake. For example, with `"price": "0.5000"` for the second item, saved as `bad.json`:

```bash
node bin/build.mjs bad.json --out bad-site
```

```text
Problem in bad.json
  sections[0].items[1].price: must be a price such as 2.5, with at most 3 decimals for JOD
```

The tool also refuses to write into a folder that has other files in it:

```text
other is not empty and was not written by this tool. Choose an empty or new folder.
```

## The data file

A key that is not listed here for your template stops the build, so spelling mistakes do not pass unnoticed.

### Texts and languages

In the tables below, "text" means a text in every language of the site:

```json
{ "ar": "قهوة", "en": "Coffee" }
```

When the site has one language, you can write a plain text instead, such as `"Coffee"`.

A text must have at least one visible character. Spaces, tabs and line breaks at both ends are removed. Inside a text, tabs, control characters, Unicode line and paragraph separators and direction-override characters are refused. Line breaks are allowed only in `business.about`, where an empty line starts a new paragraph.

### Keys used by all templates

| Key | Required | What it is and its limits |
|---|---|---|
| `template` | Yes | `"landing"`, `"menu"`, `"catalogue"` or `"site"`. |
| `languages` | No | `["ar"]`, `["en"]`, `["ar","en"]` or `["en","ar"]`. Default `["ar","en"]`. |
| `demo` | No | `true` or `false`. Default `false`. See [Demo mode](#demo-mode). |
| `theme.color` | No | A colour written as `#` and six hexadecimal digits. Default `#1f6f5c`. |
| `business.name` | Yes | Text, up to 60 characters. |
| `business.tagline` | Yes | Text, up to 140 characters. |
| `business.about` | For `site` | Text, up to 2000 characters. Optional for the other templates. `menu` and `catalogue` show it above the section links. |
| `contact` | For `catalogue` | See [Contact](#contact). |
| `hours` | No | Up to 14 rows. See [Opening hours](#opening-hours). |

### Keys for each template

| Key | `landing` | `menu` | `catalogue` | `site` |
|---|---|---|---|---|
| `highlights` | Optional | Not allowed | Not allowed | Optional |
| `services` | Not allowed | Not allowed | Not allowed | Required |
| `sections` | Not allowed | Required | Required | Not allowed |
| `currency` | Not allowed | Required | Required | Required if a service has a price |
| `url` | Not allowed | Required | Not allowed | Not allowed |

#### highlights and services

Each is a list of up to 30 entries. `services` needs at least one. The home page of `site` shows the first three services and the first paragraph of `business.about`.

| Key in an entry | Required | Limits |
|---|---|---|
| `title` | Yes | Text, up to 80 characters. |
| `text` | Yes | Text, up to 400 characters. |
| `price` | No | `services` only. See [Prices](#prices). |

#### sections

A list of 1 to 30 sections.

| Key | Required | Limits |
|---|---|---|
| `sections[].title` | Yes | Text, up to 60 characters. |
| `sections[].items` | Yes | 1 to 100 items. |
| `sections[].items[].name` | Yes | Text, up to 80 characters. |
| `sections[].items[].price` | Yes | See [Prices](#prices). |
| `sections[].items[].description` | No | Text, up to 240 characters. |

#### url

The public address of the menu, which goes into the QR code. It must follow the [link rules](#links-and-email) and be at most 213 bytes after encoding. Arabic words may be written as they are. The pages and the table card show them as words, and the link and the QR code hold the percent-encoded form, in which each Arabic letter takes 6 of the 213 bytes (`%D9%82`). A longer address also makes a denser code. An Arabic domain name is shown and encoded in its `xn--` form.

### Prices

- Write a price as `"2.5"` or `2.5`. Zero is allowed.
- The largest price is 10,000,000,000 of the smallest unit: 10,000,000 for a currency with 3 decimals and 100,000,000 for one with 2. This keeps order totals exact.
- Use a dot for decimals. Thousands separators, negative numbers and currency symbols are refused.
- Arabic-Indic digits are accepted inside quotes (`"١.٢٥٠"`). The separator may be a dot or the Arabic decimal separator.
- At most nine digits before the dot.

| `currency` | Decimals |
|---|---|
| `JOD`, `KWD`, `BHD`, `OMR` | 3 |
| `SAR`, `AED`, `QAR`, `EGP`, `ILS`, `SYP`, `LBP`, `USD`, `EUR` | 2 |

Arabic pages show the Arabic name of the currency after the amount. English pages show the code before it.

### Contact

Every key is optional, except that `catalogue` needs `whatsapp`.

| Key | Rules |
|---|---|
| `contact.country` | `JO`, `PS`, `SY`, `LB`, `SA`, `AE`, `KW`, `QA`, `BH` or `OM`. Needed to read numbers written without a country code. |
| `contact.phone` | A mobile of those countries, or a full number starting with `+` or `00`, which covers landlines. |
| `contact.whatsapp` | A mobile number. See below. |
| `contact.email` | A plain address such as `hello@example.com`. |
| `contact.address` | Text, up to 200 characters. |
| `contact.mapUrl` | A link to your place on a map. |
| `contact.links` | Up to 10 entries, each with `label` (text, up to 40 characters) and `url`. |

Phone number rules:

- With a country code: `+962 79 000 0000` or `00962 79 000 0000`.
- Without one, with `contact.country` set to `JO`: `079 000 0000`.
- Spaces, dashes, dots, brackets and Arabic digits are accepted, and so are the hidden direction marks that phones add to a copied number. At most 30 characters.
- For the ten countries above, `whatsapp` must be a mobile number. A landline of these countries is refused.
- For other countries, write `+` or `00` and the full number.

The mobile number code is `js/phone.js` and `js/text.js` from the author's arabic-kit project, tag v0.1.2, copied unchanged into `src/vendor/arabic-kit/`. A test checks their sha256 hashes. Its patterns cover mobile ranges in use in 2026.

### Opening hours

Each row has `days` (text, up to 60 characters) and either `from` and `to`, or `closed`.

```json
"hours": [
  { "days": { "ar": "السبت إلى الخميس", "en": "Saturday to Thursday" }, "from": "09:00", "to": "21:00" },
  { "days": { "ar": "الجمعة", "en": "Friday" }, "closed": true }
]
```

Times use the 24-hour form with two digits for the hour, such as `09:00`.

### Links and email

- Links (`url`, `contact.mapUrl`, `contact.links[].url`) must be full `https://` addresses, up to 2000 characters.
- No user name or password, no spaces or backslashes, and the host name needs a dot.
- The email address takes no display name and no query such as `?subject=`.

## Demo mode

All four examples have `"demo": true`. **Remove it, or set it to `false`, for a real business.** In a demo:

- A note says that the business and its details are invented.
- Phone, WhatsApp and email are shown as plain text, not as links, and there is no call button.
- The WhatsApp button and the catalogue order open WhatsApp without a number.

The map link and the links in `contact.links` work in a demo too. The table card of a demo menu says that it is a demo.

## Put a real site online

1. Copy an example, replace every invented detail and remove `demo`.
2. For a menu, set `url` to the final public address of the menu. The QR code holds this address.
3. Build into a new folder, for example `--out dist/my-shop`.
4. Open `index.html` in a browser and check both languages, the numbers and the prices.
5. Copy everything in the output folder, including the language folder, to any static web host. The links between pages are relative, so the site can also live in a subfolder. The file `.small-business-sites` only marks the folder for the next build and does not need to be uploaded.
6. For a menu, open the address in `url` to confirm that it shows your menu. Then print `table-card.html` from the browser.
7. **Scan the printed code with a phone before you put the cards on the tables.**

`qr.svg` is the same code as a separate image for your own designs.

## Limits

- No photos or logos.
- No online payment. The catalogue prepares a WhatsApp message, and nothing is sent until the customer presses send in WhatsApp.
- The cart is not saved between visits.
- No contact form, no visual editor and no hosting.
- Each page has a title and a description for search engines, but no structured data (JSON-LD), no social preview tags and no `hreflang` links between the two languages.
- Arabic and English only. The interface texts, such as headings and button labels, are in [src/strings.mjs](src/strings.mjs).
- Without JavaScript, the catalogue cannot count quantities. It shows a link to message the business instead.
- A quantity is a whole number from 0 to 99. It can be typed in Western, Arabic-Indic or Persian digits.
- Very long orders may exceed what a `wa.me` link carries. This limit has not been measured.
- The QR encoder supports byte mode, versions 1 to 10.
- A build does not remove old files. If you drop a page or a language, delete the output folder and build again.
- Opening WhatsApp with the ready message, and scanning a printed code with a real phone, have not been tried on real devices. Try both before you rely on them.
- The pages have been viewed only in Microsoft Edge (Chromium).

## Development

```bash
npm test
npm run readme:check
```

CI runs both on Ubuntu and Windows with Node.js 22 and 24. macOS is not tested.

Two optional checks need Python. They are not needed to build a site.

```bash
pip install opencv-python-headless
python scripts/verify-qr.py
```

`verify-qr.py` decodes this project's QR codes with OpenCV, for versions 1 to 10 at all four error correction levels:

```text
decoded 40 of 40 codes
```

```bash
pip install qrcode
python scripts/make-qr-fixtures.py
```

`make-qr-fixtures.py` rewrites `tests/fixtures/qr.json` with the `qrcode` package, an independent encoder. Run it only when the test cases change.

```text
50 cases written
```

## Contributing

Bug reports and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start, and see [CHANGELOG.md](CHANGELOG.md) for what changed. For security problems, follow [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).

Made by [malik7mb7](https://malik7mb7.com/en/).
