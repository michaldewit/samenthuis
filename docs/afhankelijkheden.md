# ADR · Minder onderhoud zonder verlies van functies

Vergelijking met de versie na de uitrolpipeline. De aantallen komen uit go.mod en het npm-lockbestand zonder de webapp zelf. Optionele platformpakketten tellen mee in het lockbestand. Geïnstalleerde aantallen gelden voor de geteste Linux x64-omgeving.

| Onderdeel | Voor | Na |
|---|---:|---:|
| Go direct / indirect in go.mod | 4 / 5 | 4 / 5 |
| Go-modules in de serverbinary, exclusief eigen code | 9 | 9 |
| npm direct voor de interface / direct voor bouw en tests | 5 / 7 | 5 / 5 |
| npm voor de interface inclusief scheduler | 6 | 6 |
| npm voor bouw en tests inclusief indirect | 71 | 69 |
| npm lockbestand totaal / daarin optioneel | 77 / 50 | 75 / 50 |
| npm werkelijk geïnstalleerd op Linux x64 | 30 | 28 |
| Externe Docker-bouwimages / runtimebasis met pakketten | 2 / 0 | 2 / 0 |
| Unieke externe GitHub Actions | 8 | 8 |

## Besluit

- Bij Playwright 1.66.1 exporteerde @playwright/test de functies van playwright/test opnieuw. Beide CLI's starten hetzelfde programma. Gebruik de publieke testexport van het al vereiste playwright en één exacte versie. Behoud de browserinstallatie, fixtures, twee echte engines, traces bij fouten en alle assertions. Prettier had geen aanroep in scripts, CI of de bouw. Alleen de losse ontwikkeltool vervalt. Het aantal indirecte npm-vermeldingen blijft 65. Dit scheelt twee directe versiebronnen. Een besparing in het aantal toekomstige beveiligingsupdates is vooraf niet te voorspellen.
- React en React DOM verzorgen weergave en interactie, Lucide de herkenbare pictogrammen en DM Sans de lokaal geleverde typografie. idb-keyval bewaakt IndexedDB-transacties en de bestaande opslagindeling. Vervangen vraagt extra gedragstests en maatwerk. Vite bouwt de bundel, TypeScript en de twee React-typen bewaken de interface. De server levert uitsluitend de gebouwde bestanden. Geen Node-runtime op de VM.
- De Go-binary gebruikt webpush-go voor meldingen, go-sqlite3 voor SQLite, jsonschema voor het API-contract en x/crypto voor Argon2. De indirecte modules JWT, SQLite-Wasm, julianday, x/sys en x/text zitten ook in de binary. De bredere modulegrafiek bevat 28 externe modules bij deze meting. Dat getal telt ook module-eisen mee waarvan geen pakket in de binary zit. go mod tidy gaf geen verwijderingen. Geen eigen cryptografie, validatie of database-driver toevoegen om aantallen te verlagen.
- De twee vastgezette bouwimages bevatten Node en Go. De uiteindelijke scratch-image bevat de binary en CA-bundel. Blijf ook Go, CA-bundel en beide bouwimages actualiseren. Container-scans zien mogelijk geen afzonderlijke gebundelde npm-pakketten. Houd de bronscan en lockfilecontrole aan. Bewaar licenties van fonts, iconen en bibliotheken bij distributie.
- Acht externe Actions verzorgen checkout, Go, foutbijlagen, GitHub App-token, Trivy, Buildx, Cosign en Renovate. Herhaald gebruik van dezelfde Action is één onderhoudsbron. Gebruik de digestgroepen van Renovate en behoud de afzonderlijke beveiligingspoort. De Renovate-validator gebruikt dezelfde versie als de bot.
- Python-scripts gebruiken alleen de standaardbibliotheek. Bash, OpenSSL, curl, Git, SSH, Docker/Compose en Linux-hulpmiddelen zijn systeemvereisten. Alleen bij beheer zijn GH CLI, Proxmox-tools, Tailscale, systemd en Cosign nodig volgens [uitrol](uitrol.md). De OS-proeven gebruiken Android SDK/ADB en Xcode/simctl op tijdelijke runners. Ook deze versies en de VM-gast vereisen onderhoud buiten npm en Go.

## Herhalen

Voer vanuit de repository uit met de Go- en Node-versies uit de bouwconfiguratie.

```bash
npm --prefix web ci
npm --prefix web run build
python3 tests/dependencies.py
go mod tidy -diff
go list -m all
go build -o /tmp/samenthuis-audit ./cmd/samenthuis
go version -m /tmp/samenthuis-audit
web/node_modules/.bin/playwright test --config web/mobile/playwright.config.mjs --list
```

De lokale vergelijking op dezelfde machine gaf identieke SHA-256-hashes voor beide lettertypen, CSS en JavaScript. Bij toekomstige wijzigingen blijven de echte gebruikerspaden en controles in CI beslissend. De inventaris controleert ook de browserprojecten via de testjobs, de aanwezige assets, directe Go-imports en vaste referenties van Actions en bouwimages.
