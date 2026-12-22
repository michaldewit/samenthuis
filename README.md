# SamenThuis
Private ontwikkelversie voor twee personen. Zie [bouwplan](docs/SamenThuis-architectuur.md) en [acceptatie](docs/voortgang.md). Alleen synthetische gegevens. Geen productie-installatie. Laat RELEASE_ENABLED uit. Het oude ops/update.sh weigert stateful images.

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
Voor tests/offline.mjs gebruik een verse proef met ST_LISTEN=127.0.0.1:18080 en ST_ORIGIN=http://127.0.0.1:18080. Start daarna CHROMIUM=/usr/bin/chromium node tests/offline.mjs.
Zie [beheerproef](docs/beheer.md) voor de opdrachten backup en restore, meldingen en terugzetten.
