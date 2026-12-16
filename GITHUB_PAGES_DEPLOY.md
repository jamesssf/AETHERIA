# GitHub Pages deployment

This repository is a static site; it needs no build step or backend.

1. Open this repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Ensure GitHub Actions is allowed to deploy Pages.
4. Push to `main` or run the **Deploy static site to GitHub Pages** workflow manually from the Actions tab.

The included workflow deploys the repository root. The expected project URL is:

`https://jamesssf.github.io/AETHERIA/`

## Save-game note

Autosave and the three named slots use browser `localStorage`. Use Save Game → Export to transfer progress between browsers/devices, then Import on the other device. There is no cloud sync in this static version.
