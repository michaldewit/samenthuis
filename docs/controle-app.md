# Controle van SamenThuis

Uitgangspunt is main op `72a89a2b9af6926417a9325459862d4d9d603997`, inclusief de 3D-woning uit PR 25. De controle gaat over het gedrag van de app. De illustraties blijven buiten deze fase.

| Prioriteit | Bevinding en bewijs | Afhandeling |
|---|---|---|
| Hoog | De service worker maakte installatie afhankelijk van ieder Vite-bestand. Een ontbrekend optioneel 3D-bestand blokkeerde daarmee de offline installatie van de taakapp. | De 3D-bestanden worden pas bij gebruik opgehaald. Een mislukte download biedt de 2D-woning aan. De proef opent eerst de app offline, probeert een nog ongeopende 3D-woning en bereikt de 2D-bediening. De Cache API bevat de appschil en geen endpoints voor huishoudgegevens. |
| Hoog | Taakrotatie gebruikte `date('now')` van SQLite om aflopende roosters te selecteren. De UTC-datum en de Amsterdamse dag kunnen uiteenlopen. | Gebruik de Amsterdamse datum van het ontvangstmoment. De backendproef draait rond lokale middernacht na ingang van de zomertijd, met een aflopend en een geldig rooster. |
| Hoog | Een offline snapshot en wachtrij werden na asynchrone IndexedDB-opvragingen getoond zonder de sessiegeneratie opnieuw te lezen. Ook elk opslagbericht forceerde een herlaadactie. | Controleer gebruiker en generatie na beide opvragingen. Alleen wijzigingen van de actieve sessie of het wissen van lokale opslag laten een ander tabblad herladen. Als de wachtrij onleesbaar is, kan de laatst bevestigde stand nog worden getoond. |
| Middel | De melding van een afgeronde keukentaak verscheen ook in de doorsnede en andere kamers. Het brede plaatsingsscherm reserveerde geen ruimte voor bevestiging. | Bind de melding aan de kamer van de taak. Houd bij het kiezen van een bestemming ruimte vrij voor de bediening op korte schermen. De 3D-proef controleert de echte afronding, afwezigheid van de melding buiten de kamer en de zichtbare bevestigknop. |
| Middel, open | Discretionaire herhalingen dalen tot minimaal twee druppels per afgeronde beurt. Een bewoner kan dus met extra instanties druppels blijven verdienen. Dit is zichtbaar in `growth.go`, ook bij stabiele sleutels per beurt. | Beoordeel een daglimiet voor nieuwe extra beurten met een simulatie voor herhaalwerk. Neem ook gewettigde herhaling, gedeelde zon, zaden en het behoud van oude toekenningen mee. |
| Middel, open | Het snapshot berekent tuin, taken, balans en overige gegevens samen. De readtransactie houdt één revisie aan. Veel openstaand werk kan extra kalenderberekening voor druppelbonussen veroorzaken. | Meet eerst bij een groot synthetisch huishouden over meerdere jaren, inclusief een SSE-piek. De huidige gegevens geven onvoldoende reden voor nieuwe API-delen of statebibliotheken. |
| Laag, open | De geïllustreerde toegang op Vandaag gebruikt een SVG-tikvlak. Met het toetsenbord is dezelfde woning bereikbaar via Onze vensterbank. | Neem een benoemde directe hero-knop mee in een gerichte toegankelijkheidsronde. Controleer plaatsing en labels met echte hulptechnologie. |

## Architectuur en controle

SQLite voert taakmutatie, groei, eventuele projectbeloning, revisie en ontvangstbewijs in één transactie uit. De tests lokken dubbel aanbieden en een fout tijdens het schrijven uit. Plaatsing gebruikt daarnaast eigendom en huisversie. De proef controleert concurrerende plaatsing, wissel, wachtrij en terugdraaien. Snapshot en SSE leveren de bevestigde serverstand. De lokale taak- en plaatsingswachtrij is per actor en epoch. De optionele privéstand houdt gegevens uit offline opslag. De server bewaakt sessie, origin en CSRF. Het serviceworkerpad kent alleen de gebouwde UI-bestanden.

Versiemigratie, herstel, foto-eigendom en schema-afwijking hebben bestaande Go-proeven. De integratieproeven voeren CLI-back-up en herstel uit met synthetische gegevens. De wijziging voegt geen schema of dependency toe. De gehoste Chromium-workflow bevat de echte 3D-proef. Native iOS, Android en WebKit vallen onder de bestaande afzonderlijke controles.

De browserproeven gaan via Vandaag, Planning, Boodschappen, Balans en Beheer. Ze omvatten toetsenbord, focus, aanmaak en wijziging, conflicterende aanpassingen, weigering van opslag, meldingskeuzes en herstel. De groeireis en kamertests bestrijken vensterbank, boek, winkel, beloningen, kamers en zichtbaarheid. De 3D-proef draait op 360, 400, 900 en 1280 px en toetst selectie, terugval, delen, lokale wachtrij en synchronisatie. Dit is functioneel browserbewijs. Een volledige handmatige formulier- en schermlezercontrole op fysieke telefoons blijft open.

## Speleconomie

Minuten blijven inzet voor planning en Balans. Druppels gebruiken de geplande schatting en een servertoekenning. Weer gebruikt de oorspronkelijke dag, inhaalwerk de kalender en uitstel sluit de toeslag uit. De grootste toepasselijke bonus geldt met een plafond van 25%. Correctie bewaart de bron en herberekent groei. Geheelde planten en verworven hoofdstukken hebben bestaande tests. Gedeelde zon gebruikt de bijdragen van aanwezige bewoners. Optionele vitaliteit verandert alleen na echte gemiste verplichtingen en geregistreerde afwezigheid telt mee. Zaden en besteding hebben aparte bestaande tests voor reservering, erkenning, correctie en terugbetaling.

De bestaande 365-dagenproef met drie echte sjablonen gaf regelmatig 834 bevestigingen en een minimumvitaliteit van 100. Bij inhalen waren dat 180 en 72. Bij geregistreerde afwezigheid waren dat nul en 100. In het regelmatige scenario kwam de daktuin op dag 324 vrij. Dit is een vergelijking van drie synthetische ritmes, zonder meting van normale spreiding of informatie over ervaren druk.

## Lokaal testbewijs

Functionele kandidaat `482f107d9f3c3838aa985d356a9c21fdfa66800c` op basis van `72a89a2`. De definitieve TypeScript/Vite-build en de uitgebreide Chromium-proef `miniature` slaagden, inclusief de zichtbare bevestiging op 400 en 1280 px bij 760 px hoogte. De overige wijziging sinds `1c66911` betreft alleen de hoogte van de 3D-scène, de bijbehorende test en deze documentatie. Op die kandidaat slaagden Go race en vet, de jaarsimulatie, de dependency- en releasegatecontrole, npm-audit, Chromium offline en acceptatie, en de compacte container met Compose, back-up, herstel en rollback. De eerdere regressieronde slaagde voor 3D, kamers, kamertaken, gevel, weer, groeireis en het Pixel 7-project. Trivy vond geen hoge of kritieke bevindingen in de bron en lockfiles.

GitHub Actions heeft geen geslaagde gehoste run voor deze kandidaat aangeleverd. WebKit, Android Emulator, iOS Simulator, fysieke toestellen, de officiële multistage-build en een afzonderlijke containerscan staan open. De eerstvolgende functionele taak is de spelproef voor extra herhalingen, gevolgd door de toegankelijkheids- en prestatiemetingen.

## Daglimiet voor extra beurten

De gerichte proef maakt acht extra beurten voor één sjabloon op dezelfde dag. Bij een basisschatting van vijf druppels leveren de eerste drie 5, 2 en 2 druppels op. Daarna blijft afronden mogelijk zonder extra druppels. De server bewaart deze uitkomst per beurt. Opnieuw afronden met een andere bewoner of op een volgende dag hergebruikt dezelfde oorspronkelijke toekenning. De teller houdt ook rekening met teruggedraaide beurten. Geplande beurten, dierenzorg en bestaande toekenningen behouden hun eerdere regels. De toekenning gebruikt de Amsterdamse datum van de geaccepteerde afronding. De taakvoorvertoning geeft nog steeds een bovengrens.

Lokaal geslaagd met `TestDiscretionaryDailyAllowance`, `TestSharedWater`, `TestCloudReplayAndCarry` en `TestShopApprovalsAndRefund`. De volledige gecombineerde controle, browserproeven en gehoste CI volgen vóór samenvoeging.
