# CyberHUB password tools

Password strength checker and password generator for CyberHUB trainings, live at https://pw.cyberhub.am.
Plain HTML, CSS and JS with no build step; Cloudflare Pages deploys every push to `main`.

| Page | Armenian | English |
|------|----------|---------|
| Strength checker | `index.html` | `index-en.html` |
| Generator | `generator.html` | `generator-en.html` |

- Strength scoring uses [zxcvbn](https://github.com/dropbox/zxcvbn) 4.4.2, vendored in `vendor/zxcvbn/` (MIT).
- The generator uses `crypto.getRandomValues`, so its output is cryptographically random.
- Everything runs in the browser; no password is ever sent anywhere.
- Page language comes from `<html lang>` (`hy` or `en`); messages live in `script.js` and `generator.js`.

Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000.
