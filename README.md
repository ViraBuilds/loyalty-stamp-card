# Loyalty Stamp Card

Free, browser-only loyalty stamp card maker and counter ledger for small cafes, salons, and barbershops. No signup, no backend, no branding -- autosaved in `localStorage`.

- **Live Demo:** https://virabuilds.github.io/loyalty-stamp-card/
- **Repository:** https://github.com/ViraBuilds/loyalty-stamp-card

Replaces paid tools like Loopy Loyalty $25/mo, Stamp Me $49/mo, and Square Loyalty $49/location/mo.

## Screenshots

![Desktop screenshot of Loyalty Stamp Card](https://api.microlink.io?url=https%3A%2F%2Fvirabuilds.github.io%2Floyalty-stamp-card%2F&screenshot=true&meta=false&embed=screenshot.url)
![Mobile screenshot of Loyalty Stamp Card](https://api.microlink.io?url=https%3A%2F%2Fvirabuilds.github.io%2Floyalty-stamp-card%2F&screenshot=true&meta=false&embed=screenshot.url&viewport.width=390)

## Features & How to Use

1. **Configure Settings:** Set your business name, reward text, stamps needed (5-12, default 8), accent colour/theme, and optional terms. Changes autosave locally.
2. **Clear Sample Data:** First load includes labelled sample cafe cards; click **Clear Sample & Start Fresh** when ready.
3. **Issue Cards:** Add a customer (name optional) to generate a unique human-readable code (collision-checked) and printable card with QR code (automatic code-text fallback if offline).
4. **Print A4 Sheets & Counter Poster:** Click **Print Cards** for a 2-column A4 card layout (editor/ledger hidden) or **Print Poster** for a separate one-page A4 counter sign.
5. **Counter Ledger:** Search by name or code, stamp by code (unknown codes show an error), and redeem full cards with confirmation (resets cycle, increments redeemed count, and blocks double-redeems).
6. **Export & Backup:** Export CSV or download/import validated JSON backups (failed imports never wipe existing data).

## Run Locally

No build step or dependencies required. Clone the repo and open `index.html` in a browser, or run a static server:

```bash
git clone https://github.com/ViraBuilds/loyalty-stamp-card.git
cd loyalty-stamp-card
python3 -m http.server 8000
```

## CDN Disclosure

Uses `qrcode-generator@1.4.4` from jsDelivr (`https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js`) to render inline SVG QR codes. If offline or blocked, cards automatically fall back to displaying the code text box.

## Honest Limits

- **Paper & QR cards can be copied:** Staff must verify the customer's unique code in this ledger before stamping or redeeming.
- **No Wallet passes or push alerts:** No Apple Wallet, Google Wallet, or push notifications.
- **One browser & device only:** Data is stored locally in this browser; use **Backup JSON** to move to another device.
- **Browser data clearing:** Clearing site/browser data erases the ledger unless backed up.

## Donate

TON: UQAdlJHWw-2wkhmYEQDVb-bfsNdwKEFfF5T4MtuBSw5GJrdD
EVM: 0xf38cAF0757B611fD625cA2c392b24D79025D62c9

## License

MIT -- see `LICENSE`.
