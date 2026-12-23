---
name: vrijgave
description: Controleer tests en beveiliging voor een release.
---

Voer README-controles uit. Inspecteer pr.yml en beide afhankelijke runs. Controleer herstel in een lege map en de oude epoch. Laat RELEASE_ENABLED uit zonder aparte toestemming.

Voer op een wegwerphost bash tests/pilot.sh met de lokale image als argument uit volgens docs/proefinstallatie.md. Houd het onderscheid tussen Compose-proef, ondertekende update en fysieke telefoontest expliciet.

Volg docs/uitrol.md. Test lokaal met python3 tests/deployment.py, bash tests/proxmox.sh en bash tests/stateful.sh. Verifieer iedere nieuwe release met de volledige workflow. Geen Proxmox-toegang vanuit Actions.

Controleer na npm ci en de webbouw met python3 tests/dependencies.py. Werk docs/afhankelijkheden.md bij na wijzigingen in directe afhankelijkheden.
