# pepagent-webpage

Statische Produktwebseite für PepAgent, ausgeliefert über GitHub Pages.

- Kein Build-Schritt: `index.html`, `404.html`, `assets/` (CSS, JS, Bilder).
- Deployment: `.github/workflows/pages.yml` veröffentlicht bei jedem Push auf `main`.
  Einmalig in GitHub unter *Settings → Pages → Build and deployment* die Quelle **GitHub Actions** wählen.
- Eigene Domain: Datei `CNAME` mit dem Domainnamen anlegen, sie wird mit ausgeliefert.
- Lokal ansehen: `python3 -m http.server 8080` und <http://localhost:8080> öffnen.
- Screenshots stammen aus den Demodaten der Online-Hilfe (`docs-site/src/assets/screenshots/de/` im PepAgent-Repo).
