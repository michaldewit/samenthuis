# SamenThuis
Private ontwikkelversie voor twee personen. Zie [bouwplan](docs/SamenThuis-architectuur.md) en [acceptatie](docs/voortgang.md). Alleen synthetische gegevens. Geen productie-installatie. Laat RELEASE_ENABLED uit. Het oude ops/update.sh weigert stateful images.

Voor besluiten, werkvolgorde en Git-context zie [de documentatiekaart](docs/documentatie.md).

## Eerste lokale installatie

Voor een lege lokale database kun je de twee bewonersaccounts in de browser instellen. Bouw eerst de server en start hem alleen op de lokale computer met `ST_SETUP=on`:

```powershell
npm --prefix web ci
npm --prefix web run build
go build -o samenthuis.exe .\cmd\samenthuis
$env:ST_DB = "$PWD\home.db"
$env:ST_SETUP = "on"
.\samenthuis.exe serve
```

Open daarna http://127.0.0.1:8080 en kies **Bewonersaccounts aanmaken**. Kies twee verschillende namen en twee eigen wachtwoorden van minimaal 14 tekens. De eerste instelling werkt alleen wanneer de database nog geen accounts heeft, `ST_SETUP=on` staat en de aanvraag van deze computer komt. Na het aanmaken sluit de instelling automatisch. Verwijder `ST_SETUP` en herstart de server voordat je hem aan een proxy koppelt. Gebruik voor een bestaande database de lokale beheeropdracht `add`; stel nooit echte wachtwoorden in een openbare proefomgeving in.

Een beheerder kan een vergeten wachtwoord lokaal herstellen zonder het in de opdrachtregel of shellgeschiedenis te zetten:

```powershell
$env:ST_DB = "$PWD\home.db"
.\samenthuis.exe password Ada
```

Voer het nieuwe wachtwoord tweemaal in bij de verborgen terminalprompt. Alle bestaande sessies van die bewoner worden ingetrokken; die moet daarna op elk toestel opnieuw aanmelden. Dit is bewust lokaal beheerherstel, geen e-mail-reset.

## Lokale proef met Go 1.27 en Node 24
Gebruik een lege tijdelijke map voor de database en draai in de repository.

```bash
npm --prefix web ci && npm --prefix web run build
python3 tests/controle.py && bash tests/update-proef.sh
go vet ./... && go test -race ./...
go build -o samenthuis ./cmd/samenthuis
export ST_DB="$(mktemp -d)/home.db"
for name in Ada Bo; do printf 'synthetisch-%s!\n' "$name" | ./samenthuis add "$name"; done
./samenthuis serve
```

Open http://127.0.0.1:8080 of voer in een tweede terminal op de verse proefdatabase eenmalig `python3 tests/shared.py` uit. Stop met Ctrl+C. Gebruik buiten de lokale proef uitsluitend een private HTTPS-proxy en zet ST_ORIGIN op het exacte HTTPS-adres zonder eindslash. De opdracht add leest één regel van stdin, gebruik geen echte wachtwoorden in de shellgeschiedenis.
Voer na de webbuild `bash tests/server.sh` en daarna `CHROMIUM=/usr/bin/chromium bash tests/server.sh browser` uit. Beide gebruiken een verse database en poort 18080. De tweede proef vereist Chromium.
Zie [beheerproef](docs/beheer.md) voor de opdrachten backup en restore, meldingen en terugzetten.
Gebruik `CHROMIUM=/usr/bin/chromium bash tests/server.sh acceptance` voor roosterbeheer, wascorrecties, tabbladconflicten en opslagweigering.

## Telefoonemulatie in de PR-controle

Na de webbuild kun je vanuit de projectmap per project een tijdelijke server starten.

```bash
web/node_modules/.bin/playwright install --with-deps chromium webkit
bash tests/server.sh android
bash tests/server.sh iphone
```

Elke proef gebruikt een eigen lege database met Ada en Bo. Draai lokale proeven na elkaar op poort 18080. GitHub gebruikt twee afzonderlijke runners met de vastgelegde Playwright-versie, één worker per project en geen automatische retries.

- Android gebruikt het Pixel 7-profiel in Chromium.
- iPhone 15 gebruikt WebKit op Linux voor Safari-achtige emulatie.

Beide projecten bedienen de interface met aanrakingen, controleren de breedte, meten gedeelde wijzigingen via SSE en versturen gelijktijdige afrondingen met herhaling. Tijdens een geforceerde netwerkstoring moet de gezondheidscontrole onbereikbaar zijn en moet herladen twee wachtende acties behouden. De proef controleert ook een hoeveelheidconflict, opnieuw toevoegen, uitloggen en offline opnieuw openen als de tweede persoon. Daarna controleert Python de SQLite-boekingen en het aantal werkelijk geslaagde tests.

Alleen bij fouten uploadt GitHub beschikbare rapporten, traces en schermafbeeldingen voor drie dagen. Deze kunnen tijdelijke proefcookies bevatten. Gebruik uitsluitend synthetische accounts. De bestaande gezamenlijke PR-controle vereist CI, Trivy, beide browserprojecten en beide OS-proeven. Dit geldt ook voor beveiligingsupdates van Renovate. Bevestig de verplichte status in de repositoryregels voordat je op automatisch samenvoegen vertrouwt.

De [handmatige telefoonproef](docs/voortgang.md) blijft nodig voor installatie, OS-rechten, Web Push, batterijbeheer, procesbeëindiging en opslagverlies. Zie de Playwright-documentatie over [apparaatprofielen](https://playwright.dev/docs/emulation) en [CI](https://playwright.dev/docs/ci).
Zie [telefoonproeven](docs/emulatie.md) voor het verschil tussen OS-tests, browserinstallatie en gesimuleerde meldingen, de tijdslimieten en de lokale opdrachten.

### Wat kan ik nu doen?

Kies op Vandaag een tijd per taak en eventueel een maximum voor fysieke inspanning. Je ziet beschikbare eigen of vrije beurten die nu aan de beurt zijn. Open kattenzorg blijft apart zichtbaar. Zonder bekende fysieke inspanning verschijnt een taak alleen bij Alles. Stel de inspanning voor toekomstige beurten in via Beheer → Taaksjablonen. Mentale belasting blijft afzonderlijk.

[Besloten proefinstallatie en telefoontest](docs/proefinstallatie.md)

[Privé-uitrol op Proxmox](docs/uitrol.md) · Bouw en lokale goedkeuring zijn gescheiden. Publicatie en timer staan standaard uit.

Zie [afhankelijkheden](docs/afhankelijkheden.md) voor de inventaris en onderhoudsproef.
