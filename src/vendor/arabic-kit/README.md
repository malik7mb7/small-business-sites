# Vendored arabic-kit

`phone.js` and `text.js` are byte-for-byte copies of `js/phone.js` and `js/text.js` from [arabic-kit](https://github.com/malik7mb7/arabic-kit) tag `v0.1.2` (same author, MIT licence). `phone.js` imports `./text.js`, so both are here. `src/phone.mjs` adapts them to the names this project uses.

| File | sha256 |
|---|---|
| `phone.js` | `2ae338e613786d3fd1af80db1b1154a8fba4eb41af3bd1d26dbfb94906c8306e` |
| `text.js` | `2b15ee31426e1ddd2f585e987c426d65253710a714056f54512f56ab73200747` |

`tests/vendor.test.mjs` checks these hashes. To update the copies, take the files from a newer arabic-kit tag without changes, then update the tag name and the hashes here and in the test.
