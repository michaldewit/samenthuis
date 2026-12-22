# SamenThuis

Een private GitHub-repository voor een Nederlandstalige huishoudapp op een eigen mini-pc. Zie [het bouwplan](docs/SamenThuis-architectuur.md) voor de 52 sjablonen, planning, offline synchronisatie, accounts en het draaiboek.

**Huidige fase ST-01.** De Go-proefserver toont alleen een statuspagina en de routes /healthz en /readyz. De SQLite-proef werkt los van die server. De huishoudschermen, accounts en PWA komen in latere stappen. Gebruik geen echte huishoudgegevens bij de proef.

## Eenmalige GitHub-start vanuit het ZIP-bestand

Gebruik een computer met Bash, Python 3.11+, Git en [GitHub CLI](https://cli.github.com/), bijvoorbeeld WSL op Windows. Meld lokaal aan als michaldewit met toegang om een private repository en workflows te schrijven. Voer dit uit vanuit de uitgepakte hoofdmap. Deel geen tokens in de chat.

```bash
gh auth login --hostname github.com --web --git-protocol https --scopes workflow
bash ops/start-github.sh
```

De tweede opdracht test het model en controleert het bestandsmanifest. Vervolgens maakt het script michaldewit/samenthuis privé aan en pusht de startcommit. Bij een al bestaande private repository met uitsluitend README.md op main maakt het een branch met pull request. Bij andere bestaande inhoud, publieke zichtbaarheid of afwijkende bestanden stopt het script. Het overschrijft geen bestaande branch met een geforceerde push. Het manifest hoort bij de eerste ZIP-import en wordt niet als projectbestand gepusht.

## Lokale controle

```bash
python3 tests/controle.py
bash tests/update-proef.sh
go vet ./...
go test -race ./...
go run ./cmd/samenthuis serve
```

De eerste proef heeft SQLite met JSON-ondersteuning en de tijdzone Europe/Amsterdam nodig. De tweede gebruikt gesimuleerde programma’s in een tijdelijke map. Gebruik Go 1.27 met C-compiler voor de racetest. Controleer de proefserver op [localhost](http://127.0.0.1:8080/readyz). Sluit af met Ctrl+C.

## Na de eerste push

1. Controleer de CI-run op main. Start Security handmatig of open een pull request. CI gebruikt een tijdelijke database. Gebruik geen productiegeheimen in testjobs.
2. Activeer één Renovate-bot volgens [hoofdstuk 13](docs/SamenThuis-architectuur.md#automatische-beveiligingsupdates). Alleen beveiligingsupdates gaan na geslaagde tests en scans automatisch naar main. Gewone updates komen op maandag ter beoordeling.
3. Volg hoofdstuk 13 om de eigen ondertekeningssleutel en private registry te configureren. Laat RELEASE_ENABLED uit tot deze controles klaar zijn. Maak daarna een vaste versietag op een geteste commit van main.
4. Gebruik hoofdstuk 11 voor de eerste thuisinstallatie met de goedgekeurde image.txt. De mini-pc krijgt alleen leesrechten. Het updatescript is uitsluitend voor de stateless proefserver.

| Pad | Functie |
|---|---|
| .github/workflows | CI, Security, Renovate en ondertekende GHCR-release |
| cmd/samenthuis en Dockerfile | Statusserver voor Linux AMD64 en ARM64 |
| data/taken.nl.json | 52 sjablonen, waarvan 12 voorgesteld voor de proefweek |
| db/001_core.sql | Basismigratie voor een nieuwe SQLite-database |
| api | Actieschema en voorbeeld voor het latere synchronisatieprotocol |
| ops | Eerste import, Compose-voorbeeld en lokale update |
| tests | Modelproef en uitrolsimulatie |
