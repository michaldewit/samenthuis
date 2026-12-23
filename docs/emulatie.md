# Telefoonproeven

Elke pull request gebruikt twee tijdelijke browserprofielen en twee virtuele telefoons. De gezamenlijke controle vereist zes geslaagde jobs, inclusief CI en Trivy. De Chromium-job heeft maximaal tien minuten, WebKit vijftien, de Android-emulator tien en de iOS-simulator zes. De jobs werken parallel zonder automatische testreruns. GitHub kan runnergebruik voor een privérepository in rekening brengen. De proeven gebruiken geen externe apparaatdienst, productiesleutels of echte huishoudgegevens.

| Omgeving | Wat de controle aantoont |
|---|---|
| Pixel 7 in Chromium en iPhone 15 in Linux-WebKit | Aanraakbediening, twee accounts, SSE, gelijktijdige afrondingen, offline herladen en herstel, boodschappenconflict, uitloggen en opnieuw openen. SQLite controleert aantallen. Ook filters, overname, uitstel, overslaan, herstel, roosterbeheer, afwezigheid, wascorrecties, twee tabbladen en gesimuleerde opslagweigering draaien in beide engines. |
| Android Emulator op Ubuntu met KVM | Android 35. Verplaats de browser naar de achtergrond, simuleer een losgekoppelde accu, dwing Doze af, controleer IDLE, stop de browser en start hem opnieuw. |
| iOS Simulator op macOS | Kies een geïnstalleerde iPhone-runtime, open de URL in Safari, beëindig Safari en open de URL opnieuw. Het gekozen model en de versie staan in de joblog. |
| Volledig Chromium op Linux | Installeer met het DevTools-protocol, controleer standalone-weergave, sluit de browser, herstart dezelfde profielmap offline en controleer synchronisatie. Verwijder vervolgens IndexedDB en lokale opslag met een tweede niet-verzonden actie en controleer dat die geen tweede afronding oplevert. |

## Bewijs en grenzen

Android opent eerst gewone HTML in Chrome met standaardinstellingen. Na inloggen krijgt alleen het profiel 35 seconden vóór de offline tik. De proef logt de tijd van tik tot lokale bevestiging. Zodra de runner die bevestiging ziet (pollinterval één seconde), stopt hij Chrome geforceerd en controleert de wachtrij offline. Daarna volgt een tweede stop na Home en Doze. Bewaak ook het actieve profiel. Een ontbrekend profiel bemoeilijkt herstel, maar bewijst op zichzelf geen verloren IndexedDB-record.


Voorheen kon een tabblad de lokale opslag laten wachten op het synchronisatieslot. Een onzichtbaar WebKit-tabblad kon ook achterlopen bij het tonen van twee wijzigingen. De acceptatieproef houdt dat slot nu bewust bezet tijdens lokaal opslaan, brengt elk tabblad naar voren en vereist de juiste telling en het conflictresultaat in beide fasen. Hij breekt ook een echte schrijftransactie af. Deze scenario’s testen de kwetsbare volgorde. De oude logs bewijzen geen unieke oorzaak.

Tijdens opslaan kan de tik nog verloren gaan. Pas na de IndexedDB-transactie verschijnt een wachtende actie. Strikte duurzaamheid is een verzoek aan de browser. Ook daarna kan het apparaat opslag verwijderen. Alleen het serverresultaat bevestigt synchronisatie.

De OS-proeven starten de gewone Go-binary met een lege database en synthetische accounts. Een tijdelijke proxy op de loopback-interface voegt tests aan de geleverde JavaScript-bundel toe. De tests bedienen de echte formulieren via het DOM. Tijdens de storing sluit de proxy de gegevensverbinding en weigert ook de appbestanden. Alleen het proefkanaal blijft bereikbaar. Een mislukte snapshot, één wachtende actie na de processtop, een actieve service worker en precies één boeking van acht minuten na herstel zijn verplicht. Dit meet geen radiosignaal of batterijverbruik.

De mobiele acceptatieproef vervangt de permissiedialoog, PushManager en de abonnementsaanvraag door lokale testobjecten. Een aparte proef wijzigt in Chromium de echte browserpermissie, injecteert een push-event en leest de generieke melding terug via getNotifications. Controleer de daadwerkelijke OS-weergave, externe bezorging, APNs en FCM apart. Geen proef verstuurt een externe push.

De simulatorlog toont de beschikbare browser-API’s en standalone-status. simctl openurl opent Safari. simctl push adresseert een appbundel en bewijst geen Web Push naar een geïnstalleerde website. [WebKit beschrijft het beginscherm en de gebruikershandeling voor Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). De Linux-installatieproef gebruikt [Chromiums PWA-protocol](https://chromedevtools.github.io/devtools-protocol/tot/PWA/). De OS-proeven automatiseren geen aan versie of taal gebonden deelmenu’s. Installatie via het iOS- of Android-beginscherm is daarmee onbevestigd.

[Android documenteert het afdwingen van Doze met ADB](https://developer.android.com/training/monitoring-device-state/doze-standby). Een gedwongen processtop en het expliciet verwijderen van browseropslag dekken herstel onder deze omstandigheden. De keuzes van het OS bij echte geheugendruk, batterijbesparing en automatische opslagverwijdering blijven apparaatafhankelijk.

## Herhalen

Draai eerst de webbuild uit README. Start elke proef apart op een lege lokale testomgeving met poorten 18080 en 18081 vrij. Gebruik alleen een tijdelijke runner zonder aangesloten privételefoons.

```bash
PROJECT=android bash tests/server.sh acceptance
PROJECT=iphone bash tests/server.sh acceptance
bash tests/server.sh standalone
```

De OS-jobs gebruiken tests/device/start-android.sh en tests/device/start-ios.sh. Zie .github/workflows/device.yml voor de runnerkeuze. De scripts vereisen respectievelijk de Android SDK met KVM of Xcode met een iPhone-runtime. De Android-job past alleen op de tijdelijke CI-runner de toegang tot KVM aan.

Bij een koude Android-start kan het beginscherm nog voor Chrome verschijnen. Wacht op de actieve launcher en geef de eerste configuratie voldoende schermtijd. Wacht ook na Home en na Doze op de launcher. Een succesvolle Android-intent kan eindigen in ChromeLauncherActivity zonder een tabblad te openen. Controleer de werkelijke voorgrondactiviteit. Alleen bij aantoonbaar achtergebleven launcher én ontbrekend fasesignaal mag dezelfde URL één keer opnieuw naar hetzelfde levende proces worden gestuurd. Een proceswissel of ontbrekend signaal faalt. De proef herhaalt geen formulieractie, processtop of synchronisatiescenario.

De tabbladproef controleert vóór invoer dat de snapshot in beide tabbladen faalt en de offline melding zichtbaar is. Zo verplaatst de melding de verzendknop niet tijdens de tik. Beide onafhankelijke producten moeten slagen. Per product controleert de proef de formulierverzending, twee opgeslagen hoeveelheden in IndexedDB, de tellers in beide tabbladen, één conflict en een lege wachtrij na afhandeling.
