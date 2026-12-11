# Changelog

All notable changes to small-business-sites are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-11

### Changed

- The mobile number code is now arabic-kit v0.1.2 `js/phone.js` and `js/text.js`, copied unchanged into `src/vendor/arabic-kit/`, with a test of their sha256 hashes. `src/phone.mjs` only adapts the names.

### Added

- `bin/build.mjs` accepts `--out=<folder>` as well as `--out <folder>`, prints the version with `--version`, and says what is wrong in a usage error.
- The README Quick start shows the `git clone` command.

### Fixed

- A phone or WhatsApp number copied with hidden direction marks around it is now accepted.
- In `business.about`, a line with only spaces on it now separates two paragraphs.
- The WhatsApp row of the contact list is named in Arabic on Arabic pages.
- `npm run build` prints the output folders as relative paths, as shown in the README.

## [0.1.0] - 2026-12-11

### Added

- Four templates built from one data file: landing page, restaurant menu, product catalogue and a four-page site.
- Arabic (right to left) and English, light and dark, print styles.
- QR code for the menu, generated locally, with a printable table card.
- WhatsApp order message for the catalogue.
- Data checks with errors that name the field.
