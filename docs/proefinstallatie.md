# Besloten proef met twee testaccounts

## Wegwerpproef op een testmachine

Gebruik Linux met een lokale Docker Engine, Compose v2, Bash, curl, Python 3 en vrije poort 8787. Voer vanuit de repository uit.

```bash
docker build -t st-pilot:local .
bash tests/pilot.sh st-pilot:local
bash tests/stateful.sh
python3 tests/gate.py
```

De eerste proef gebruikt de echte Compose-configuratie op loopback, een eigen project en tijdelijke mappen. Hij maakt twee verzonnen accounts, controleert de startpagina, readiness, dubbele inzending en live updates, exporteert tijdens gebruik en herstelt naar een lege map. Na herstel en na terugzetten van de oorspronkelijke map verwacht hij één afronding van acht minuten. Bij afsluiten verwijdert hij de proefopstelling. De andere tests controleren het updatescript met simulaties en de gezamenlijke CI-voorwaarde. Dit is geen test van een ondertekende release of van de thuisserver.

## Later, uitsluitend na afzonderlijke toestemming

1. Gebruik een eigen kleine Linux-VM op de mini-pc in Proxmox. Installeer Docker Engine met Compose, Tailscale en cosign in de gast. Gebruik lokale opslag voor SQLite met WAL en harde koppelingen. Reserveer ruimte voor minstens drie kopieën. Gebruik geen netwerkshare en draai één instantie.
2. Geef uitsluitend de twee proefgebruikers toegang tot TCP 443 van de VM via Tailscale-beleid. Controleer ook bestaande brede regels. Geen router-forward, Funnel of openbare proxy. Gebruik een neutrale machinenaam. HTTPS-certificaatnamen kunnen openbaar worden via certificaatlogboeken. Controleer MagicDNS en HTTPS. Gebruik een eigen VM zonder andere Serve-configuratie.
3. Vereis een groen gezamenlijk CI-resultaat, goedgekeurde release, vertrouwde publieke sleutel via een afzonderlijk gecontroleerd kanaal en exacte stateful digest. Laat RELEASE_ENABLED uit tijdens de voorbereiding. Stop zonder deze voorwaarden. De handtekeningcontrole hieronder vertrouwt op de sleutel en bewijst geen opname in een transparantielog.
4. Voer pas daarna vanuit de gecontroleerde checkout in een beheerdersshell met rootful Docker onderstaande stappen uit. Gebruik een lege installatiemap. Pas bij user namespace remapping eerst de host-UID aan. De brede rechten binnen de tijdelijke testmap zijn ongeschikt voor de VM.

```bash
set -euo pipefail
umask 077
unset ST_IMAGE ST_ORIGIN
tailscale serve status
tailscale status --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))'
read -rp 'Exacte DNS-naam van de VM zonder eindpunt: ' host
read -rp 'Goedgekeurde GHCR-image met digest: ' image
[[ "$image" =~ ^ghcr\.io/michaldewit/samenthuis@sha256:[a-f0-9]{64}$ ]]
read -rp 'Pad naar vertrouwde publieke sleutel: ' pub
cosign verify --key "$pub" --insecure-ignore-tlog "$image"
docker pull "$image"
test "$(docker image inspect --format '{{index .Config.Labels "nl.samenthuis.stage"}}' "$image")" = stateful
mkdir -m 700 /srv/samenthuis
install -m 600 ops/compose.example.yaml /srv/samenthuis/compose.yaml
install -m 700 ops/stateful-update.sh /srv/samenthuis/
install -m 600 "$pub" /srv/samenthuis/cosign.pub
cd /srv/samenthuis
install -d -m 700 -o 10001 -g 10001 data exports
printf 'ST_IMAGE=%s\nST_ORIGIN=https://%s\n' "$image" "$host" >.env
docker compose config --quiet
for name in ProefA ProefB; do
  read -rsp "Uniek testwachtwoord voor $name: " pw
  echo
  printf '%s\n' "$pw" | docker compose run --pull never -T --rm --no-deps app add "$name"
  unset pw
done
docker compose up --pull never --wait --wait-timeout 75 -d
curl -fsS http://127.0.0.1:8787/readyz
tailscale serve --bg --https=443 http://127.0.0.1:8787
tailscale serve status
curl -fsS "https://$host/readyz"
```

Controleer vanaf beide toegestane telefoons de exacte HTTPS-URL en vanaf een uitgesloten apparaat dat toegang faalt. Controleer dat poort 8787 niet vanaf het LAN bereikbaar is. Stop bij twijfel met `tailscale serve --https=443 off`. Push blijft uit.

## Export, herstel en terugkeer

Wacht tot beide telefoons gesynchroniseerd zijn. Sluit Serve en houd andere schrijvers buiten. Gebruik vanuit /srv/samenthuis een unieke export. Versleutel kopieën vóór opslag buiten de VM en test ook die kopie. Bewaar oude bestanden en bijbehorende digest samen.

```bash
set -euo pipefail
cd /srv/samenthuis
unset ST_IMAGE ST_ORIGIN
tailscale serve --https=443 off
tailscale serve status
slot=$(mktemp -d proef.XXXXXXXX)
cp -p .env "$slot/previous"
docker compose run --pull never --rm --no-deps app backup "/exports/$slot.db"
docker compose stop app
mv data "$slot/data"
install -d -m 700 -o 10001 -g 10001 data
docker compose run --pull never --rm --no-deps app restore "/exports/$slot.db"
docker compose up --pull never --wait --wait-timeout 75 -d
curl -fsS http://127.0.0.1:8787/readyz
```

Herstel wisselt de epoch. Meld opnieuw aan en vergelijk op beide accounts de taken, laatste zorgmomenten, boodschappen en balans. Behandel oude wachtende wijzigingen handmatig. Gebruik voor een goedgekeurde versie-update in plaats van de herstelproef, met gesloten Serve en draaiende oude app, `ST_HOME="$PWD" ST_MAINTENANCE=closed ./stateful-update.sh "$nieuwe_digest"`. Dit bewaart een eigen checkpoint en probeert bij mislukte migratie de oude versie met haar hele datamap terug te zetten.

Voor handmatige terugkeer vóór nieuwe invoer kies je het bijbehorende proef- of checkpointpad. Gebruik nooit een oude binary op een gemigreerde database. Zijn er al nieuwe wijzigingen, exporteer en vergelijk die eerst. Een rollback verliest anders invoer.

```bash
read -rp 'Map van hetzelfde checkpoint: ' slot
test -s "$slot/previous" && test -s "$slot/data/home.db" || exit 1
test ! -e "$slot/rejected" || exit 1
docker compose stop app
mv data "$slot/rejected"
mv "$slot/data" data
cp -p "$slot/previous" .env
docker compose up --pull never --wait --wait-timeout 75 -d
curl -fsS http://127.0.0.1:8787/readyz
```

Heropen Serve alleen voor de afgeschermde controle met de eerder genoemde serve-opdracht. Sluit opnieuw bij afwijkingen. Bij een onvolledige terugkeer eerst de mappen en logs onderzoeken.

## Twee fysieke telefoons, alleen synthetische gegevens

- Installeer vanuit Chrome op Android en Safari op iPhone op het beginscherm. Start vanaf het icoon, controleer standalone, inloggen, toetsenbord, schermlezer en tijd/energie inclusief zichtbare kattenzorg.
- Rond dezelfde taak tegelijk af. Controleer op beide telefoons één boeking. Voeg offline verschillende hoeveelheden toe, hervat en beoordeel het conflict. Wissel van account en controleer afscherming.
- Schakel vliegtuigstand in. Sluit eerst direct na de tik en daarna in een aparte proef na lokale bevestiging. Noteer het verschil. Test heropenen zonder netwerk, schermvergrendeling, batterijbesparing, processtop en daarna herstel met netwerk. Controleer server en tweede telefoon op één boeking. Vóór lokale bevestiging kan de tik verloren gaan.
- Weiger opslag en verwijder sitegegevens alleen in een wegwerpprofiel. Lokale opslag kan verdwijnen vóór synchronisatie. Controleer wat werkelijk op de server staat.
- Controleer met push uit dat er geen externe melding vertrekt. Alleen in een later afzonderlijk goedgekeurde pushproef zijn echte toestemming, weigering, intrekking, generieke vergrendelschermmelding en bezorging via APNs/FCM toetsbaar. Noteer per telefoon OS, browser, uitslag en tekortkomingen. Zie [emulatie](emulatie.md).
