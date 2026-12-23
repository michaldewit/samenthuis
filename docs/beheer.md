# Beheerproef zonder productiegegevens

Werk met de binary en tijdelijke ST_DB uit README. Houd een database en bijbehorende WAL op dezelfde lokale schijf. Gebruik alleen een leeg doel. Bewaar exports privé en versleutel vóór een externe kopie.

```bash
export testdir="$(mktemp -d)"
./samenthuis backup "$testdir/proef.db"
ST_DB="$testdir/hersteld.db" ./samenthuis restore "$testdir/proef.db"
```

Backup maakt via VACUUM INTO een zelfstandige kopie. Beide opdrachten controleren schema, integriteit en verwijzingen vóór publicatie. Het doelbestandssysteem moet harde koppelingen ondersteunen. Herstel gebruikt een onveranderlijk exportbestand met schema 4 of het voorgaande schema 3 en vernieuwt de epoch. Meld opnieuw aan, vergelijk beide accounts, boodschappen, zorgmomenten en weekbalans. Controleer oude wachtrijen handmatig. Plan externe kopieën en test deze afzonderlijk.

## Updateproef

Gebruik lokaal bash tests/stateful.sh. Dit simuleert weigering van een handtekening, mislukte export, mislukte start en succes. ops/stateful-update.sh is een kandidaat voor een reeds werkende stateful installatie volgens ops/compose.example.yaml met .env, cosign.pub, compose.yaml, data en exports in ST_HOME. Gebruik de oude ops/update.sh uitsluitend voor ST-01.

Houd tijdens onderhoud de proxy en alle andere schrijvers dicht. Controleer eerst vrije ruimte voor twee extra kopieën en de herstelbaarheid van de vorige export. ST_MAINTENANCE=closed is een bevestiging van de beheerder. Het script verwacht één volledige digest, verifieert beide ondertekeningen en wisselt alleen na een export. Bij een mislukte start herstelt het de hele vorige datamap en image. Bij stroomuitval of een mislukte rollback blijft de toegang gesloten. Stop de app, bewaar de mislukte map apart, herstel checkpoint.*/previous als .env en de bijbehorende volledige checkpoint.*/data als data. Start de vorige digest en controleer opnieuw. Doe dit uitsluitend vóór heropening om nieuwe wijzigingen niet te verliezen.

## Web Push

Standaard uit. Voor een afzonderlijke HTTPS-proef zijn ST_PUSH=on, ST_VAPID_PUBLIC, ST_VAPID_PRIVATE en ST_VAPID_CONTACT nodig in de container. Lever ze via afgeschermde lokale configuratie. Gebruik voor contact een beheermailadres. Activeer vervolgens per telefoon. In de Amsterdamse periode 08.00–08.59 probeert de server eenmaal per abonnement een generieke melding te sturen. Controleer weigeren en intrekken op beide apparaten. Herstel verwijdert abonnementen. Geen sleutels of echte adressen in de repository.

[Compose-proef met herstel en rollback](proefinstallatie.md)
