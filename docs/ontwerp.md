# SamenThuis op de telefoon

Het [eigen prototype](https://samenthuis-mobiel-ada-bo.effortlessscone18.chatgpt.site) is de visuele referentie. De directe URL gaf in de bouwomgeving HTTP 403. De gepubliceerde versie 1 (3817abb5) is daarom lokaal geopend. Het straatbeeld, huislogo, de kleurregels en de schermpatronen komen uit die versie. De eerdere OpenTodo-vergelijking is vervallen.

## Van voorbeeld naar echte gegevens

- Vandaag combineert het straatbeeld met de Amsterdamse datum, voortgang van de dag inclusief open werk, een persoonsfilter en snelle taken. De cirkel rondt af. De rij opent een paneel voor stappen, tijd, overnemen, morgen en overslaan. De checklist is een tijdelijke hulp binnen dat paneel. Bij twijfel blijft kattenzorg zichtbaar. De snapshot bevat de sjabloonsleutel om de juiste laatste bevestiging te tonen.
- Een wachtende actie telt pas na bevestiging. De korte herstelknop hoort bij de bevestigde versie van de eigen afronding. Gebruik Historie voor latere correcties of wanneer een volgende wasstap bestaat. Houd de wachtrij, fouten en opslagstatus zichtbaar.
- Planning toont zeven dagen vanaf de serverdatum. Toekomstige tijden komen uit het bestaande roostervoorbeeld. Voorlopige beurten krijgen geen fictieve eigenaar of afvinkknop. Open zorg blijft bij Vandaag. Beheer sjablonen en afwezigheid vanuit Planning of het profiel.
- Boodschappen groepeert productnamen lokaal op trefwoorden. Onbekende namen komen onder Overig. Houd hoeveelheid en product apart voor de bestaande conflictcontrole. Gekochte producten blijven snel opnieuw toe te voegen.
- Balans toont uitgevoerde, toegewezen en geplande minuten met per maat dezelfde schaal voor beide personen. De app berekent geen scores of verzonnen mentale belasting. Beheer gebruikt de ingelogde sessie. De proefknoppen voor wisselen en resetten ontbreken bewust. Wisselen vereist uitloggen en opnieuw aanmelden.

## Hergebruik

Bouw met React, TypeScript en de themaregels in web/style.css. Gebruik DM Sans, #2563ed als accent, #f6f8fc als achtergrond en witte panelen met een straal van 23 px. Gebruik Dock, Hero, Week, Avatar, Tile, Circle en Sheet uit web/ui.tsx. De avatar komt uit de huishoudgegevens. Gebruik native dialog met focusherstel en Escape voor secundaire acties. Houd aanraakdoelen minimaal 44 px en respecteer verminderde beweging.

De statische stijlen passen rechtstreeks in Vite. Tailwind en een extra dialoogpakket zijn daardoor overbodig. Alleen gebruikte Lucide-pictogrammen en twee lokale DM Sans-lettertypebestanden gaan mee. De productiebuild van deze versie levert circa 84 kB gecomprimeerd JavaScript en 55 kB WOFF2. Licenties staan in web/public/THIRD-PARTY.txt. De service worker bewaart de bestanden lokaal. Er zijn geen externe ontwerpverzoeken nodig.

## Controle

Draai na de webbuild PROJECT=android bash tests/server.sh acceptance en PROJECT=iphone bash tests/server.sh acceptance met geïnstalleerde browsers. Controleer op 360, 400 en 900 px de actieve bestemming, Enter, Escape, focusherstel, openen van tijd- en roosterformulieren, lange namen, laatste rij, herstel en offline status. Vergelijk met het prototype op dezelfde breedte. Test echte hulptechnologie en OS-rechten afzonderlijk.
