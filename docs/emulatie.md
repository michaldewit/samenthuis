# Telefoonproeven

Elke pull request gebruikt twee tijdelijke browserprofielen en twee virtuele telefoons. De gezamenlijke controle vereist zes geslaagde jobs, inclusief CI en Trivy. De twee browserjobs hebben elk maximaal tien minuten, de Android-emulator tien en de iOS-simulator zes. De jobs werken parallel zonder automatische testreruns. GitHub kan runnergebruik voor een privérepository in rekening brengen. De proeven gebruiken geen externe apparaatdienst, productiesleutels of echte huishoudgegevens.

| Omgeving | Wat de controle aantoont |
|---|---|
| Pixel 7 in Chromium en iPhone 15 in Linux-WebKit | Aanraakbediening, twee accounts, SSE, gelijktijdige afrondingen, offline herladen en herstel, boodschappenconflict, uitloggen en opnieuw openen. SQLite controleert aantallen. Ook filters, overname, uitstel, overslaan, herstel, roosterbeheer, afwezigheid, wascorrecties, twee tabbladen en gesimuleerde opslagweigering draaien in beide engines. |
| Android Emulator op Ubuntu met KVM | Android 35. Verplaats de browser naar de achtergrond, simuleer een losgekoppelde accu, dwing Doze af, controleer IDLE, stop de browser en start hem opnieuw. |
| iOS Simulator op macOS | Kies een geïnstalleerde iPhone-runtime, open de URL in Safari, beëindig Safari en open de URL opnieuw. Het gekozen model en de versie staan in de joblog. |
| Volledig Chromium op Linux | Installeer met het DevTools-protocol, controleer standalone-weergave, sluit de browser, herstart dezelfde profielmap offline en controleer synchronisatie. Verwijder vervolgens IndexedDB en lokale opslag met een tweede niet-verzonden actie en controleer dat die geen tweede afronding oplevert. |

## Bewijs en grenzen

Android opent eerst gewone HTML zonder SamenThuis in Chrome met standaardinstellingen. Alleen bij een native Chrome-crash in het Android-crashlog tijdens deze stap gebruikt de proef Android System WebView in een tijdelijke testapp. Die moet dezelfde HTML en alle herstelcontroles doorlopen. De jobsamenvatting vermeldt het pakket (com.android.chrome of nl.samenthuis.probe). WebView bewijst geen Chrome-ondersteuning. Na de start van SamenThuis is er geen terugval.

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
