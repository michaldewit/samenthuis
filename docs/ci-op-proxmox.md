# SamenThuis-controles in een aparte VM

Gebruik de bestaande GitHub-hosted configuratie voor de samenvoegcontrole. Een goedkope lokale proef draait dezelfde Linux-scripts in een tijdelijke Ubuntu 24.04-VM op Proxmox, buiten het productienetwerk. Zo zijn Chromium, Linux WebKit en Android met werkende geneste KVM te controleren zonder GitHub-minuten. De iOS Simulator blijft op macOS. De Linux-proef kan die job niet vervangen.

## Wegwerp-VM

1. Maak op een apart VLAN een wegwerp-VM met Ubuntu 24.04. Gebruik een onprivileged testaccount zonder sudo, Docker-socket, hostmounts, gedeelde mappen, SSH-sleutels, Tailscale of productiedata. KVM vraagt om een VM met CPU-type host en geneste virtualisatie op de fysieke host. Geef alleen toegang tot `/dev/kvm`. Controleer met `test -r /dev/kvm && test -w /dev/kvm`.
2. Blokkeer inkomende toegang. Blokkeer uitgaand verkeer naar LAN, alle private adressen, link-local, gatewaybeheer en Proxmox. Laat uitsluitend DNS via de aangewezen resolver en HTTPS via een gefilterde uitgaande verbinding toe voor GitHub Actions, bron- en pakketregistries en noodzakelijke browser-, Go- en Android-downloads. Gebruik een aparte VM voor containertests met eigen daemon. Geef nooit een host- of productie-Docker-socket door.
3. Bouw de schone VM vooraf met Go en Node volgens de huidige workflows, Playwright-systeemlibs en de gepinde Android SDK-componenten uit `tests/device/start-android.sh`. Breng voor een lokale test de precieze PR-revisie via een gecontroleerd bronarchief binnen. Bewaar de SHA en de uitvoer buiten de VM. Herstel het schone VM-image na één testronde.
4. Installeer de gepinde Playwright-browsers uit de lockfile met `npm --prefix web ci` en `web/node_modules/.bin/playwright install chromium webkit`. Installeer de systeemlibs tijdens de VM-voorbereiding. Zorg ook voor Cosign, Trivy, OpenSSL, Python, curl, een C-compiler en systemd-analyze. Stel `ANDROID_HOME` in voor de SDK.

## Eén lokaal commando

Voer in de checkout van de te toetsen kandidaat uit:

```bash
set -o pipefail
bash tests/local-ci.sh "$(git rev-parse HEAD)" | tee controle.tsv
```

Het commando test een tijdelijk Git-archief van de opgegeven SHA. Het schrijft SHA, controle, status en eventuele toelichting als TSV naar stdout, met testlogs op stderr. Ontbrekende vereisten, mislukte browserstarts en falende tests geven een foutcode. Chromium en WebKit gebruiken de geïnstalleerde Playwright-browsers. macOS/iOS en de containerimagecontrole staan apart als `NOT_RUN` en vereisen aanvullend bewijs. De Linux-samenvatting is beperkt tot de uitgevoerde Linux-controles.

## Optionele GitHub-registratie

Registreer pas na controle van de netwerkisolatie en het te testen commit. Download het Linux-runnerarchief uit de repositoryinstellingen, controleer de gepubliceerde SHA256, pak het uit in de VM en start `bash ops/runner-once.sh /pad/naar/runner` als gewone gebruiker. Voer het kortlevende registratietoken in op de prompt van GitHub. Gebruik alleen het repositoriespecifieke label `samenthuis-isolated-linux`. De runner is eenmalig en draait als voorgrondproces. Verwijder de registratie en reimage ook na afbreken. Voeg geen automatische PR-routering toe zolang ongetoetste PR's de repositoryrunner kunnen aanspreken. Een ephemeral runner voorkomt hergebruik, maar beschermt de actieve VM tijdens zijn ene taak niet.

Voor latere handmatige routering kan een apart, vertrouwd workflowbestand een gecontroleerde SHA op het VM-label testen. Houd de verplichte resultaten en iOS/macOS-job actief. Een vlag of label kan geen bewijs van een geslaagde job leveren. Controleer daarbij ook branch- en runnerrechten. GitHub-hosted uitvoering is de standaard.

## Huidige lokale beschikbaarheid

De officiële Playwright 1.66.1-container en de officiële WebKit-CDN leveren vanuit deze Cloud-omgeving HTTP 403. Voor de Android-proef ontbreken de SDK en KVM. Google vermeldt 1.762.061.559 bytes voor alleen het gecomprimeerde API 35 Play Store-image. Dat past vóór uitpakken al niet in de beschikbare schijfruimte. Een softwarestart van dat image is hier niet uitgevoerd.

## iOS op Linux

vphone-linux vraagt een recente QEMU-omgeving, GPU met Vulkan voor de beoogde configuratie, ruim RAM en opslag en heeft nog geen gevalideerde SamenThuis-netwerk- en Safari-test. De huidige Cloud-VM heeft circa 10 GiB RAM, geen `/dev/kvm` of `/dev/dri` en onvoldoende schrijfbare ruimte. Er is geen emulator geïnstalleerd of uitgevoerd. Deze route geldt niet als vervanging voor het bestaande iOS Simulator-bewijs. De kosteloze route blijft Linux-tests lokaal en de bestaande macOS-job binnen het GitHub-tegoed.

- [GitHub over eenmalige runners](https://docs.github.com/en/actions/reference/runners/self-hosted-runners#ephemeral-runners-for-autoscaling)
- [vphone-linux over vereisten en beperkingen](https://github.com/YahiaAngelo/vphone-linux#requirements)
- [Android over emulatorversnelling](https://developer.android.com/studio/run/emulator-acceleration)
