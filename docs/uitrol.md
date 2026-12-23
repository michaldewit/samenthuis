# ADR · Van private release naar één Proxmox-VM

GitHub bouwt en ondertekent. De beheerder promoveert één manifest op de VM. Alleen de VM haalt de bijbehorende image op. Een GitHub-runner op het LAN zou code uit een PR toegang tot dat netwerk kunnen geven. Een hypervisor-token in Actions zou ook na het klonen bruikbaar blijven. Daarom draait de eenmalige kloon lokaal. De goedkeuring vereist geen betaalde GitHub Environment. Er is geen externe webhook of open routerpoort.

## 1. Eenmalig in GitHub, pas bij vrijgave

- Controleer private zichtbaarheid van repository en eventueel bestaand GHCR-package, de koppeling met deze repository en schrijfrecht voor de publicatiejob. Beperk schrijvers, wijzigingen aan workflows en aanmaak van tags. Vereis **Tests en beveiliging** via de beschikbare branchregels. Repositorygeheimen zijn kwetsbaar voor schrijvers die workflows mogen veranderen. Gebruik een eigen sleutel per app. Laat publicatie uit als dit vertrouwensmodel niet past.
- Maak op een vertrouwde beheercomputer met Cosign 3.1.5 een apart standaard P-256-sleutelpaar. Voer vanuit een veilige map met een aangemelde GitHub CLI uit. Bewaar sleutel en wachtwoord versleuteld buiten de checkout.

```bash
umask 077
cosign generate-key-pair
repo=michaldewit/samenthuis
gh secret set COSIGN_PRIVATE_KEY -R "$repo" <cosign.key
gh secret set COSIGN_PASSWORD -R "$repo"
gh variable set COSIGN_PUBLIC_KEY -R "$repo" <cosign.pub
sha256sum cosign.pub
```

Geef uitsluitend de publieke sleutel via een gecontroleerd kanaal aan de gast en vergelijk de hash. Gebruik na aparte vrijgave `gh variable set RELEASE_ENABLED -R "$repo" --body true`. Voor de eerste build kun je daarna `gh workflow run release.yml -R "$repo" --ref main` gebruiken. Uitschakelen kan met `gh variable set RELEASE_ENABLED -R "$repo" --body false`. Dit stopt geen reeds gestarte job.

Elke push op main, inclusief een dependency-merge, start na activering de volledige CI-, mobiele en beveiligingscontrole. Alleen bij succes en de actuele main-tip volgt publicatie. Kort opeenvolgende pushes kunnen in één laatste release uitkomen. De automatisch aangemaakte versie is v1.0.N met het workflowvolgnummer. Gaten zijn normaal. Ook een expliciete vX.Y.Z-tag op de main-tip blijft mogelijk. Kies daarbij geen hogere versiereeks zonder ook de automatische reeks te verhogen. Een bestaande versie wordt niet automatisch hergebruikt. Gebruik na een gedeeltelijke publicatie een nieuwe workflowrun.

De workflow bouwt amd64 en arm64 met vastgelegde basisdigests, dependency-locks, commit en bronkloktijd. Hij scant de twee concrete archieven, maakt twee SPDX-bestanden, ondertekent de multiarch-index en koppelt digest, commit, versie en schemabereik in release.json aan release.sig. Controleer de publicatiejob, releasebestanden en packagezichtbaarheid vóór promotie. De handtekeningen gebruiken de eigen sleutel zonder openbaar transparantielog. Bitidentieke herbouw en echte registry-publicatie zijn aparte controles.

Renovate blijft afzonderlijk ingericht volgens [architectuur](SamenThuis-architectuur.md#automatische-beveiligingsupdates). Alleen beveiligingsupdates komen voor automerge in aanmerking. Laat gewone updates handmatig beoordelen. De merge maakt na activering een releasekandidaat. Geen enkele merge is toestemming voor installatie.

## 2. VM maken op de lokale Proxmox-node

Gebruik een vertrouwd, volledig bijgewerkt 64-bit Ubuntu 24.04 cloud-init-template met alleen net0, lokale disk van minimaal 24 GiB, cloud-init-drive, SSH via sleutel, sudo voor cloud-init-gebruiker en zonder opgeslagen identiteiten, wachtwoorden of Tailscale-status. Controleer template, vrije ruimte, bridge/VLAN en firewall. Gebruik voor de gast een afzonderlijk beheernetwerk. Blokkeer inkomend LAN-verkeer behalve SSH vanaf de beheerplek. Geen forwards of UPnP-mapping op Ubiquiti. Houd beheertoegang via de Proxmox-console.

Kopieer alleen de beoordeelde ops/proxmox.sh naar de node. Voorbeeld als lokale beheerder met uitsluitend voorbeeldwaarden.

```bash
export TEMPLATE=9000 VMID=321 STORAGE=local-lvm BRIDGE=vmbr0
export SSH_PUB=/root/beheer.pub IPCONFIG=ip=dhcp
# Voor vast adres bijvoorbeeld IPCONFIG=ip=192.0.2.12/24,gw=192.0.2.1
bash ops/proxmox.sh
bash ops/proxmox.sh --apply "maak-$VMID"
```

De eerste opdracht plant. De tweede maakt een volledige kloon met twee cores en 2 GiB RAM. Elke bezette VMID stopt de procedure, ook na gedeeltelijk falen. Inspecteer dan lokaal de configuratie. Geen VM wordt overschreven of verwijderd.

## 3. Gast eenmalig voorbereiden

Meld aan als beheer, controleer de SSH-hostsleutel via de console en voer `cloud-init status --wait` uit. Gebruik de [officiële Docker-aptbron](https://docs.docker.com/engine/install/ubuntu/), [Tailscale-aptbron](https://tailscale.com/download/linux/ubuntu-2404) en [geverifieerde Cosign-installatie](https://docs.sigstore.dev/cosign/system_config/installation/). Gebruik een actuele rootful Docker Engine vanaf 28 zonder user namespace remapping, Compose-plugin en Cosign 3.1.5. Installeer na de bronconfiguratie als root op de VM.

```bash
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin tailscale openssl python3 curl util-linux
systemctl enable --now docker tailscaled
tailscale up
tailscale status
tailscale serve status
```

Sta in Tailscale uitsluitend de twee bewoners toe op gastpoort 443, controleer brede standaardregels en zet MagicDNS en HTTPS aan. Gebruik een neutrale machinenaam omdat certificaatnamen publiek zichtbaar kunnen zijn. Gebruik uitsluitend een VM zonder andere Serve- of Funnel-regels. Controleer de uitsluiting van een derde apparaat en dat LAN-poort 8787 dicht is.

Gebruik op de VM een apart GitHub-account met uitsluitend leestoegang tot het private package en een aflopende classic PAT met read:packages, zo nodig SSO-geautoriseerd. Geef geen repo-schrijfrecht. Gebruik een root-only Docker-config of geschikte credential helper. Voer in een root-shell vanuit een gecontroleerde kopie van de releasecheckout uit.

```bash
umask 077
docker login ghcr.io --username LEESACCOUNT
sha256sum /root/cosign.pub
bash ops/bootstrap.sh --install /root/cosign.pub
```

Plak het token alleen in de wachtwoordprompt. De bootstrap installeert de lokale hulpmiddelen en systemd-units. Herhaling vergelijkt de bestanden en weigert afwijkingen. Nieuwe beheerbestanden vereisen een aparte lokale beoordeling. De app kan deze bestanden en Docker-socket niet lezen.

## 4. Goedkeuren en installeren

Kies op de beheercomputer een geslaagde private release. Controleer commit, versie en digest tegen de beoordeelde release. Download alleen de twee metadata-bestanden en stuur die via SSH naar de VM.

```bash
version=v1.0.12  # vervang door de gekozen versie
mkdir -m 700 "$version"
gh release download "$version" -R michaldewit/samenthuis -D "$version" -p release.json -p release.sig
cat "$version/release.json"
scp -r "$version" beheer@GASTADRES:
```

Op de VM als root, eerst met twee fictieve accounts en unieke wachtwoorden van minimaal 14 bytes. Installeer in een lege omgeving. De proef en latere echte installatie vereisen gescheiden VM's of een afzonderlijk beoordeelde overgang.

```bash
version=v1.0.12
deploy() { python3 -EsB /opt/samenthuis/deploy.py "$@"; }
deploy approve "/home/beheer/$version" "$version"
deploy install ProefA ProefB
tailscale serve status
curl -fsS http://127.0.0.1:8787/readyz
```

De beheerder controleert beide accounts via de getoonde HTTPS-URL. Volg de [telefoonproef](proefinstallatie.md#twee-fysieke-telefoons-alleen-synthetische-gegevens). Push staat uit. Maak een externe versleutelde kopie en test herstel vóór ingebruikname.

## 5. Volgende versie, terugkeer en storingen

Synchroniseer beide telefoons. Download de nieuwe metadata zoals hierboven. Herhaal op de VM uitsluitend `deploy approve "/home/beheer/$version" "$version"` met de nieuwe versie. Kies daarna `deploy apply` of schakel expliciet `systemctl enable --now samenthuis.timer` in. De timer verwerkt alleen een lokaal goedgekeurd manifest op het eerstvolgende venster om 04.15 uur lokale VM-tijd. Controleer tijdzone en `systemctl list-timers samenthuis.timer`. Stop met `systemctl disable --now samenthuis.timer`. Een lopende update laat je afronden.

De updater gebruikt een exclusief slot, weigert gelijkblijvende of lagere versies en controleert opnieuw beide handtekeningen, revisielabel, schema 3–11, ruimte en draaiende digest. De VM haalt de digest zelf op. Een storing bij ophalen laat de draaiende app bereikbaar. Na afsluiting van Serve maakt de updater een gecontroleerde export en bewaart de oude map met WAL, configuratie en image. Alleen een gezonde kandidaat krijgt weer toegang. Reken op een korte onderbreking. Bewaak ruimte en verwijder nooit automatisch de laatste herstelpunten.

- Controleer `journalctl -u samenthuis.service`, /srv/samenthuis/deployment.log, `docker compose ps` en `docker compose logs app` vanuit /srv/samenthuis. Een marker maintenance blokkeert herhaling. Bij fouten na het stoppen probeert het script de oude map en digest terug te zetten. Houd Serve dicht bij twijfel, ook na een stroomonderbreking.
- Behoud de mislukte kandidaat en export. Vergelijk current/release.json met .env en de werkelijk draaiende digest. Herstel bij nood de volledige map met het bijbehorende checkpoint volgens [de terugkeerprocedure](proefinstallatie.md#export-herstel-en-terugkeer). Gebruik geen oudere binary op de nieuwe database. Zijn er nieuwe gegevens, exporteer en vergelijk eerst. Bij handmatige terugkeer hoort ook het overeenkomende previous-VERSIE-manifest terug op current. Archiveer het nieuwere current en eventueel approved afzonderlijk terwijl de timer uitstaat.
- Controleer de lokale readiness, oude digest en de juiste database. Verplaats pas daarna maintenance naar het gearchiveerde checkpoint en heropen met `tailscale serve --bg --https=443 http://127.0.0.1:8787`. Test beide accounts. Een onderbroken eerste installatie heeft geen voorgaande database. Bewaar die map voor controle en gebruik een nieuwe lege proef-VM.

## Bronnen

[Proxmox cloud-init](https://pve.proxmox.com/pve-docs/qm-cloud-init.html) · [GitHub runners](https://docs.github.com/en/actions/reference/security/secure-use) · [Environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) · [GHCR](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) · [Serve](https://tailscale.com/kb/1242/tailscale-serve)
