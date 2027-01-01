# Nederlands diorama

## Beeldcontract

De schilderstijl gebruikt fijn inktwerk met matte gouache en aquarel. Houd één verhoogd driekwartaanzicht, licht van linksboven op 35–45 graden, een rechthoekige bouwvoet en zachte contactschaduw. Gebruik kleinere natuurlijke metsel- en pannenschalen. De hoofdvorm wordt niet uitgerekt bij een andere kamerindeling. Omliggende gevels hebben een eigen silhouet. Buitenranden blijven scherp en vrij, ook aan de bovenkant van het beeld.

| Materiaal | Kleur |
|---|---|
| Perkament | #F5EFE2 |
| Terracotta | #C96E4B |
| Verweerde baksteen | #9E5B47 |
| Salie | #8DA382 |
| Donker visgraat-PVC en beslag | #232325, #2B2A29 |

Blauw blijft de bedieningskleur. Ringen en focus staan in DOM boven de kunst. Een rustige ruimte heeft nooit een strafkleur. Gebruik een enkel helder navigatiedoel per niveau en een volledige kamerlijst naast de ruimtelijke bediening.

## Voorbeeld en lagen

Het compacte jaren-dertig-rijtjeshuis met twee lagen gebruikt één gesloten en één open aanzicht met dezelfde buitenmaat en daklijn. Het open casco bevat twee echte woonlagen en geen inventaris. Het model legt kamernummers op de getekende vakken. Een echte kamer buiten de uitsnede blijft bereikbaar in de lijst. Eén afbeelding bevat geen bedieningspunten. De woonkamer heeft een afzonderlijk casco met een zwarte glazen deur. De moderne afwerking legt PVC, lichte wand, lattenwand, televisiepaneel en schakelaars als onafhankelijke lagen op hetzelfde casco. De houten vloer blijft in het oorspronkelijke interieur zichtbaar. Voorwerpen, inventaris, kat en taakstatus blijven afgeleid van de bestaande records.

| Onderdeel | Bron in de app | Resolutie of functie |
|---|---|---|
| Gesloten en open casco | `web/public/scenes/proefwoning-{gesloten,open}-*.webp` | 480/880, dezelfde originele beeldplaat |
| Lege woonkamer | `web/public/scenes/woonkamer-casco-*.webp` | 400/800 |
| Afwerking en losse meubels | `web/cutaway.tsx`, `web/paintedRoom.css` | Schaalbare patronen, materialen, licht |
| Actieve kamerankers | `web/houseProjection.ts`, `web/roomScene.tsx` | Fysieke ID, toestand, bezetting, focus |
| Weer en kat | `web/sceneWeather.tsx`, `web/tabby.tsx` | Lokaal, korte beweging alleen waar ingesteld |

De inspiratie bestaat uit de privé-referenties van Michal voor de drie open bouwlagen, het terracottadak, de hedendaagse woning, het eclectische interieur en de hout/halfblauwe mid-century-uitwerking, en de tekst van `@dutch_storybook_diorama`. Bewaar die originelen in de Library. De lokale beeldplaat is nieuw getekend. Bij deze uitvoering kon de Library de bestanden identificeren, maar de download van de beeldbytes gaf HTTP 403. De vergelijking gebruikt de aangeleverde omschrijvingen.

Vóór verbreding heeft elk nieuw casco een uitgelijnd gesloten en open aanzicht nodig, bekende woonlagen en neutrale vakken, rustige handgetekende materialen en een echte mobiele proef vanuit Vandaag. Toon hetzelfde casco met minimaal twee afwerkingen. Controleer de koude route, focus, afgewezen illustratieladen, offline taak en verplaatsing. Verwijder de oude wereld pas wanneer de positie-, planteigendom-, winkel- en hoofdstukacties aantoonbaar gelijkwaardig terugkomen.

## Privé-bronverwijzingen

1. Vlak dak en open woonlagen · `libfile_5c5531df1a088191af7de2ca2446e74b`
2. Terracotta zadeldak · `libfile_5b8159086b4481918fef8d815e51ea07`
3. Hedendaags interieur in hetzelfde aanzicht · `libfile_c439dae0126c8191b03b93ed99722c06`
4. Eclectische afwerking · `libfile_b86b123d4404819183e0c33bbaf496b0`
5. Mid-century afwerking · `libfile_4f8d2cfec19c81919f4edfce283635de`

```mermaid
flowchart LR
  W[Woningindeling en echte kamer-ID] --> P[Gevelprojectie]
  P --> C[Gesloten casco en doorsnede]
  A[Afwerking, inventaris, weer] --> C
  C --> K[Kamer en voorwerp]
  V[Vandaag] --> T[Taakdetail en wachtrij]
  K --> T
```

### Verbrede cascoproef

`web/house-shells.json` geeft de exacte combinaties en ankers. Naast het compacte jaren-dertighuis gebruikt het moderne gezinsrijtjeshuis met drie lagen een oorspronkelijke gevel met plat dak, diepe zijmuur en doorlopende vloerranden per laag. De uitsnede toont per laag maximaal twee kamervakken. Ook een derde of buitenkamer blijft als echte kamer bereikbaar in de lijst. Renummeren of anders schilderen kan geen kamer-ID wijzigen. Dezelfde interieurcatalogus kleurt beide doorsneden en laat het vloertype in natte ruimtes ongemoeid.

De landelijke bungalow voegt een derde origineel casco toe. Het schilddak, de zijgevel en het maatritme blijven herkenbaar wanneer de gevel als doorsnede opent. De ene woonlaag heeft drie mogelijke kamerankers. De bestaande indeling bepaalt welke zichtbaar en bedienbaar zijn. Meubels, afwerking, ramen, planten en kat worden in afzonderlijke lagen opgebouwd.

## Cameracontract voor keuken, woonkamer en woningdoorsnede

Het hoofdbeeld legt de meetruimte vast, met x naar rechts en y naar beneden. De bovenzijde van voorgevel en balken legt de breedte-as vast. De teruglopende zijmuur en vloerplanken leggen de diepte-as vast. Een verdieping neemt zijn verticale afstand over van de volgende doorlopende vloerbalk. Dit zijn beeldcoördinaten. De echte kamer-ID, taak-ID en plaats-ID blijven gezaghebbend.

- Een kamerdetail met dezelfde kijkrichting gebruikt een rechthoekige uitsnede van de volle beeldplaat, met dezelfde verhouding op elk scherm. Objectankers gebruiken `(x − links) / breedte` en `(y − boven) / hoogte`. Verplaatsing, schaling van beeld en DOM-aanraakdoel volgen dezelfde transformatie.
- Bank, keukenblok, interieurdeuren en trap gebruiken het grondvlak van die beeldplaat. Richtmaten voor nieuw werk zijn 2–2,4 m voor een bank, 90 cm voor een werkblad, 60 cm voor de vaatwasser en 2–2,2 m voor een deur. Schaduw en materiaal volgen hetzelfde licht linksboven. Vaste basismeubels zijn omgevingskunst. Echte geplaatste objecten blijven afzonderlijk op hun anker.
- Modulaire afwerking mag alleen vloer- en wandvlakken kleuren. Gebruik de vloerhoek ook voor het patroon van de afwerking. Taakmateriaal gebruikt het exacte objectvlak en wordt pas getoond nadat de server de beurt heeft bevestigd.
- Controleer het casco dicht en open, originele afwerking en Modern 2020, en beide kameruitsneden naast elkaar. Gebruik 360, 400 en een breed scherm. Loop het pad van Vandaag naar echte beurt, terug en opnieuw naar kamer. Controleer ongebruikte vakken, offline taak en plant in overzicht en detail.

De beeldgenerator in deze omgeving biedt geen expliciete modelkeuze. Gebruik voor perspectiefgevoelige hoofdplaten de beschikbare beeldgeneratie met één gezamenlijk ontwerp. Eenvoudige materiaalcorrecties en ankers blijven lokaal herbruikbaar. Neem geen door de maker onbevestigde modelnaam op.

Voor het gedeelde camerabeeld hebben de blauwe keramiekpot, kleipot en gieter een transparant geschilderd object met zichtbare bovenkant en een eigen contactschaduw. De canvasvoet ligt op het fysieke anker. Beide renderers gebruiken hetzelfde bestand, en de winkel zet de voorvertoning op het gekozen kameranker. De beelden veranderen eigendom en aankoopregels niet. De bestaande illustratie blijft beschikbaar bij een ontbrekend bestand.

### Geprojecteerde meetpunten voor het brede proefcasco

Meet op de vierkante open beeldplaat van 0 tot 100. De voorste balk loopt bij benadering van (7, 61) naar (84, 61). De zijkant loopt vanaf de voorste rechterhoek rond (84, 94) naar (97, 69). De statische bank, kast, trap en werkbladen zijn in diezelfde plaat getekend, met zichtbare bovenoppervlakken en eigen contactschaduw. `web/proefwoning-camera.json` bewaart de uitsneden, glasopening, zichtbare vloercontouren en de bruikbare objectpunten. De donkere vloer wordt afgekapt om bed en kleed heen. Een geprojecteerde overlap wordt niet opgelost door een bedieningspunt op een willekeurige andere plek te tekenen. Het voorwerp blijft dan in de volledige lijst bereikbaar.

### Begane grond op eigen bronresolutie

De begane grond heeft één oorspronkelijk geschilderde bron van 2022 × 778 px. De hele laag wordt uniform teruggebracht naar 678 × 261 px op (68, 565) in het overzicht van 880 px. Het bestaande tuingroen ligt vóór die laag. De woonkamer en keuken gebruiken respectievelijk de bronuitsneden `1082x707+54+47` en `790x707+1187+47`. De 480px-varianten gebruiken dezelfde uitsneden. De bank, lamp, kast, keukenkastjes en vloer blijven daardoor bij inzoomen op hun plek. Voor positie, materiaal en glas zet de camera dezelfde bronpunten om naar overzichtscoördinaten. De kat deelt één vloeranker.

De app vraagt een scherpe uitsnede aan bij het openen van de kamer of de gerichte winkelvoorvertoning. Als dat bestand faalt, gebruikt de kamer de overeenkomstige uitsnede uit het overzicht. Bij een onbereikbaar overzicht blijft de taak- en plaatsingslijst bruikbaar. De bronplaat zelf is geen onderdeel van het app-pakket. Slaapkamer en hal houden hun bestaande uitsneden.

## Vaste axonometrische proef voor het jaren-dertighuis

De warm geschilderde begane grond gebruikt een orthografische camera op 30° zijwaartse draaiing en 32° elevatie. Wereldmaten zijn meters, x loopt langs de gevel, y loopt naar achteren en z omhoog. Op het vierkante tekenvlak van 1000 eenheden geldt:

```text
beelden = (86, 703) + 89 × [ 0,866025  0,500000  0,000000 ] × (x, y, z)
                          [ 0,264960 -0,458924 -0,848048 ]
```

Parallelle wereldlijnen blijven parallel. De twee rijen zijn eenheidsvectoren en staan loodrecht op elkaar. Daardoor zijn vloerdelen in beide kamers onder dezelfde hoek geprojecteerd en blijven deur, werkblad en verticale contactpunten verticaal. Het decor staat op één vloer van z = 0. De overloop ligt op z = 2,68, de daknok op 6,87. De ramen, drempel, plinten, balken, dak, vloercontouren en alle dynamische ankers worden vanaf dezelfde wereldmaten getekend. De lamp, bank, tafel en keuken zijn geauteurd op diezelfde ondergrond; de scene bevat geen losse meubelfoto's. De lichtkant is linksboven. Contactschaduw valt naar achter/rechts, met een zachte rand.

`art/projectie.mjs` bevat de gemeten punten. `art/warme-woning.mjs` maakt de geometrische bron en de kamermaskers reproduceerbaar. De originele verfplaten zijn gebaseerd op die bron. De gesloten verfplaat kreeg een uniforme registratie van 14 px rechts en 27 px omlaag, zonder rek of rotatie. `art/exporteer-warme-woning.mjs` exporteert een aangepast transparant voorblad en de normale WebP-varianten. Dit is gereedschap voor beeldbewerking buiten runtime. Alle kamerbeelden worden rechtstreeks uit de open verfplaat van 1254 × 1254 geknipt, zonder kunstmatige vergroting. De woonkamer en keuken krijgen beide 652 horizontale bronpixels. Dat is voldoende voor circa 326 CSS-pixels bij DPR 2 en beperkt de scherpte bij grotere dichtheid. De vorige proef had scherpere cameradetails en een frontalere compositie.

Met de testen wordt de gemeten rasterplaat gecontroleerd op een basismaat van 660 px. De grens voor deze proef is 14 px, ook bij dak, plint en overloop. Het schermraster bestaat alleen in de Playwright-proef. Het tekent exact dezelfde vloer, voorwerpen, plant en kat in het volledige beeld en in de ingezoomde kamer. De berekende uitsnede en fysieke maskers voorkomen dat de bank naast de keuken als los tweede voorwerp in de keukenweergave blijft staan. Optionele interieurafwerking volgt dezelfde vloercontouren. De woonlaag boven deze proef behoudt de bestaande kamerillustraties en taken. Voor de andere woonvormen blijft de bestaande weergave beschikbaar.

De lokale beeldgenerator bood geen expliciete modelnaam of modelkeuze. Gebruik de hoogst passende beschikbare kwaliteit voor de geometrisch gecontroleerde hoofdplaat, en deterministische lokale export voor de eenvoudige beeldlagen. De oorspronkelijke gebruikersreferenties blijven privé.

### Bovenlaag op hetzelfde raster

De slaapkamer en overloop gebruiken dezelfde projectiematrix op z = 2,69. Het zichtbare stuk van hun vloer loopt van y = 2,36 tot y = 4,26. De gemeten positie van bed, kastje, loper en balustrade komt uit `art/projectie.mjs`. De bovenste verflaag wordt alleen per gekozen fysieke kamer over de bestaande neutrale doorsnede getekend. Uitsneden van de slaapkamer en hal gebruiken dezelfde rasterplaat en dezelfde geprojecteerde kamercontour. De vierde optionele invoer van `art/exporteer-warme-woning.mjs` is de geschilderde bovenlaag. De andere echte kamers blijven in de lijst en houden hun ID, taken en bestaande weergave.

### Gezinsrijhuis met drie woonlagen

Het gezinsrijhuis met passende moderne gevel en een echte keuken en woonkamer op de begane grond gebruikt een tweede geschilderd casco. Het heeft een plat dak en dezelfde camera-assen. De compositie past uniform op het doek met schaal 0,88 en oorsprong (25, 80). De woonlagen liggen op 0, 2,55 en 5,10 meter. De app gebruikt de huis- en kamer-ID's uit de bestaande woningindeling. Zonder het vereiste paar blijft de eerdere moderne afbeelding beschikbaar.

De deuren en ramen zijn uit de projectie afgeleid. De kameruitsneden van de begane grond komen uit de bijbehorende verfplaat. Een echte slaapkamer of hal op een van de hogere lagen kan de passende bestaande bovenlaag gebruiken. De exporter verplaatst die verflaag uitsluitend langs de z-as op dezelfde uniforme schaal. De verflaag tekent alleen het passende kamergebied. Andere kamers blijven in de echte kamerlijst en behouden hun taken. De woning kan de oorspronkelijke afwerking houden, ongeacht de gevelkeuze.

### Volledige kamerschillen met afzonderlijke afdekking

De woonkamer en keuken van de jaren-dertigproef worden op hetzelfde raster als volledige vertrekken opgebouwd. De linkerwand, achterwand, vloerrand en de meubels ontstaan uit dezelfde bouwmaten. In de doorsnede dekt de bestaande begrenzing de delen af die bij het gebouw ernaast of erboven horen. In het kamerdetail haalt de app die afdekking weg. De oorspronkelijke geprojecteerde taak-, raam-, plant- en kataanraakpunten veranderen daarbij niet.

De brede atelierplaat heeft 1796 × 876 px. `art/warme-woning.mjs` levert hiervoor twee passende geometrische panelen en hun positie op het wereldgrid. `art/exporteer-kamerschillen.mjs` legt de geschilderde atlas terug op dat exacte grid. De woonkamer heeft 910 × 876 bronpixels, de keuken 886 × 867. De doorsnede kiest lichte versies van 256 px van dezelfde platen. Het kamerdetail en de winkel openen hun beeld pas wanneer nodig en kunnen bij beeldfouten terugvallen op de bestaande doorsnede en de volledige takenlijst.

### Hele woonlaag en tweede camera

De proef voor het compacte jaren-dertighuis en het drie lagen tellende gezinsrijtjeshuis opent op de begane grond. De selector **Woonlaag** toont één hele plaat met de werkelijke kamers op die laag. **Hele huis** opent de bestaande doorsnede met dak en gevel. De volledige kamerlijst blijft beschikbaar bij beide standen en bij uitval van een laagasset. Woonlaagkeuze is lokaal, zonder wijzigingen aan kamer-ID's, taakgegevens, eigendom of plaatsing.

De auteursexport gebruikt een rechthoekig model van ongeveer 8,2 × 4,3 meter, wandhoogte 2,62 meter en vaste vloer- en meubelcoördinaten. Voor de geïsoleerde bovenlaag gebruikt hij de bestaande bovenkamergeometrie op één lokaal vloerpeil. De trapopening, treden, overloop en afdeklagen staan in datzelfde grid. Gesloten gevels behouden hun bestaande fysieke hoogten. Op de gezinswoning schaalt het overzicht de woning als geheel. De afzonderlijke woonlaag legt de volle vloer bloot; de bovenliggende vloer en het dak staan daar buiten beeld.

Beide orthografische camera’s kijken onder 30° zijwaarts. De doorsnede en woonlaag gebruiken 32° elevatie. De kamer vanaf de geselecteerde laag stijgt naar 43°. Objecten, taakankers, planten, vloerafwerking en bevestigde materiaalvlakken worden afzonderlijk op die camera geprojecteerd. Gelijktijdig schalen van x en y houdt de verhoudingen vast. De vrijstaande kamerplaat wordt geëxporteerd op 480 en 960 pixels, de verdiepingslagen op 840. Bij een ontbrekend detailbeeld opent het bestaande kamerkader met bijbehorende oude ankers.

De meetpunten in `art/projectie.mjs` leggen de aansluiting tussen vloer en wand, raamhoek, bankvoet, keukenbladrand en vaatwasserfront vast. `tests/diorama-projectie.mjs` vergelijkt beide projecties en kan meetpunten op het geopende kamerscherm leggen. `node art/exporteer-verdiepingen.mjs <werkmap>` exporteert het model met Inkscape en ImageMagick. De app gebruikt alleen lokale WebP-lagen en DOM-knoppen.

De plaat toont per woonlaag de gekalibreerde ruimtes van het proefcasco. Een andere echte kamer blijft beschikbaar in de lijst. Verdere woningvormen en uitgebreidere schilderlagen volgen pas na beoordeling van de huidige ruimtelijke proef.

### Gezinsrijtjeshuis met geregistreerde verflaag

De proef blijft bij het gezinsrijtjeshuis met drie woonlagen. In het volledige overzicht blijven het dak, de rechter buitengevel en de bouwkundige vloerranden zichtbaar. De geschilderde kamerschillen verschijnen alleen bij gekoppelde fysieke kamers. Een ongebruikt vak heeft geen verzonnen meubels of bediening. De laagkeuze toont de hele vloer en, als de hal op die woonlaag ligt, de trapopening en overloop. De volledige kamerlijst blijft bereikbaar.

Het metrische model blijft 8,15 × 4,30 m met vloerpeilen 0, 2,55 en 5,10 m. Overzicht en losse woonlaag gebruiken 30° draaiing en 32° elevatie. Het ruimere kamerkader gebruikt 43° elevatie met dezelfde kijkrichting en meubelcoördinaten. De overzichtslaag verschuift verticaal op het geprojecteerde vloerpeil en krijgt één uniforme schaal. De vloer, bankvoet, raamhoek en het keukenblok zijn aan beide camera’s gekoppeld. De echte taakankers, kat en geplaatste voorwerpen worden afzonderlijk getekend.

ImageGen schilderde de woonkamer en keuken over de geometrische gids heen. De bron bleef 1713 × 918 px. De kamerplaten zijn uitsluitend uitgesneden en verkleind. De atelierexport projecteert daarnaast een afzonderlijk geschilderde materiaalatlas op vloer-, wand- en meubelvlakken in de woonlagen en doorsnede. Een modelnaam was niet selecteerbaar. De aangeleverde Library-referenties konden hier niet worden gelezen. De eigen geometriegids en de beschreven warme Nederlandse beeldrichting zijn gebruikt.

Op tien handgemeten bronlandmarks is de hoogste afstand tussen de 43°-projectie en de verfplaat 6,16 px in de woonkamer en 5,49 px in de keuken. De acceptatiegrens in de atelier- en browserproef is 9 bronpixels. De twee grote detailbeelden meten 856 × 902 en 857 × 917 px en 129.640 en 126.168 bytes. De kleine detailbeelden zijn elk circa 42 kB. Het grote huisoverzicht is circa 36 kB. De scènevarianten worden op aanvraag geladen. Bij fout in de schilderlaag blijft het bestaande beeld beschikbaar.

`node art/exporteer-gezinswoning-beeldproef.mjs <werkmap>` exporteert de lokale WebP’s en kalibratiedata. Beide verfplaten en de handgemeten punten staan naast de exporter in `art/`.

### Casco-voorstudie met zadeldak

Het gezinsrijtjeshuis krijgt in deze voorstudie een doorlopende rechterzijgevel over de volle diepte van 4,30 m, een zichtbare achterste dakhelling en een deel van de voorste helling. De dakvoet ligt op 7,68 m en de nok op 9,16 m. De bestaande vloerpeilen 0, 2,55 en 5,10 m blijven het aanlegpunt voor balken en steunen. De vloerbalken volgen de snijlijn van 1,72 m. Het beeld past op de bestaande orthografische overzichtscamera. De kamers, hun snijmaskers en de interieurcamera behouden hun bestaande projectie.

`art/gezinswoning-casco.mjs` biedt de maatvoering, de rasterpunten van het dak en de zijgevel en een gesloten en open bouwkundige tekening. De bestaande atelierexport maakt de open achtergrond en voorgrond afzonderlijk. De gesloten bouwtekening blijft in de uitvoermap als gids voor de volgende verflaag. De referentiebestanden konden hier niet worden geopend. Hun aangeleverde beschrijving vormt de inspiratie voor de volwaardige gevel, dakdoorsnede en vloerverbindingen.

De verfexport registreert de voorgevel, rechterzijgevel en dakhelling elk met drie bronpunten op de metrische gids. De open en gesloten stand delen de geregistreerde zijgevel en dakhelling. De twee vloerbalken gebruiken de aparte transparante verfbron. Het geprojecteerde masker bepaalt de snijrand. De transparante miniatuur komt uit dezelfde gesloten export. De bestaande kamers en taakankers behouden hun onderlinge registratie.

## Beeldinname en runtimebudget

Houd originele archieven en alternatieven in de geautoriseerde bronbibliotheek. Leg per invoer hash, herkomst, gebruiksrecht, stabiele asset-ID, projectie, registratie, state en oordeel vast. Gebruik bytehashes voor exacte duplicaten en beoordeel bijna-gelijke beelden visueel. Houd geaccepteerd actief, optioneel pakket, reserve voor bewerking, duplicaat en afgewezen gescheiden. Bewaar de bron en de reden. Werk bij bestaand beeld eerst met passende lagen en maskers. Controleer echte alpha, scherpte, grondcontact en pivots na trimmen. Importeer eerst één geteste reeks of scène.

Houd een manifest met gebruikte logische ID’s, varianten, pakketten en inhoudshashes. Exporteer deterministisch, bewaar alleen gebruikte runtimebestanden en rapporteer ongebruikte exports. Kies strak uitgesneden RGBA WebP voor props, met lossless of lossy op basis van randkwaliteit en bytes. Voor ondoorzichtige achtergronden verdient AVIF pas een plaats na browser- en decodemetingen. Stem intrinsieke afmetingen en `srcset` af op gebruik. Meet voordat je een atlas, extra formaat of grotere afbeelding toevoegt. Een batch van 180 × 1024² RGBA zou tegelijk gedecodeerd circa 720 MiB kosten.

De huidige installatie scheidt optionele beelden van de kern. Voor uitbreiding moeten inhoudshash-URLs, cachebehoud tussen updates en begrensde uitruiming van uitsluitend optioneel beeld afzonderlijk worden beproefd. Houd kern en takenoffline onafhankelijk. Laad en decodeer eerst de zichtbare scène en laat inactieve varianten ongehaald. Begrens eventuele prefetch en het optionele offline pakket. Verifieer opslagquota, uitruiming, hergebruik na update en terugval bij ontbrekende beelden zonder taak- of IndexedDB-gegevens te verwijderen.

Meet per pakket ruwe bytes en browsertransfer, decode/geheugen, tijd tot eerste beeld en wisseltijd op 360/400 px in Chromium en WebKit, koud en warm, ook met traag netwerk en offline. Richtwaarden om te kalibreren zijn circa 500 kB eerste huis, 750 kB extra per actieve kamer, 10–80 kB per klein voorwerp en 40–80 MB optionele cache. Leg afwijkingen en effect op beeldkwaliteit vast. Borg bewezen grenzen in CI en test de bestaande Go-app vóór uitbreiding naar honderden assets.

## Referentieproef voor de compacte woning

De eerdere secties beschrijven eerdere ontwerpstappen. Het compacte jaren-dertighuis toont in de basisinrichting de aangeleverde gesloten gevel #164 en doorsnede #5258. De gevel blijft afkomstig uit de private werkafgeleide `9412aadbe066`. Het nieuwe doorsnedebestand van 2048 × 2048 komt uit `abfda555d1ee`, blob `5506344b9e21`. De losse platen #5252 en #5251 blijven kandidaatbeelden in de private handoff. De runtime gebruikt ze niet meer. De raamposities, sofa, bedrichting, keukenopstelling en trap komen daardoor bij zoomen steeds uit dezelfde schildering.

De meeteenheid in [de beeldregistratie](../web/reference-scenes.json) is één pixel op een genormaliseerde controleplaat van 800 × 800. Alle open aanzichten projecteren hun uitsnedekader en kamer-, object- en plantankers vanuit datzelfde vlak. De open master toont de voorste vloerrand ongeveer van (36,583) tot (575,750), de rechter retour tot (753,581) en de raamstrook links. De vaatwasser zit op (495,518), het bed op (273,304) en de kat staat rond (206,484) op de vloer. Binnen dezelfde scène volgt de grootte van kat en inventaris de verhouding tussen bron en uitsnede. De export verkleint gelijkmatig, zonder rotatie of nieuwe schilderlaag.

De woonlaagselector toont uitsneden van de zichtbare doorsnede. Het overzicht en de woonlagen tonen alleen geregistreerde ankers op de gekozen woonlaag. De geschilderde trap en beperkte stukjes buurkamer kunnen zichtbaar blijven als ruimtelijke context. Bedekte oppervlakken, zoals delen van de trap achter de scheidingswand en onzichtbare hoeken, hebben geen nieuw beeld gekregen. Taken en plaatsingen zonder zichtbaar anker blijven bereikbaar via de bestaande volledige lijsten. Voor een los getoonde complete verdieping is een bijpassende, ongeoccludeerde bronplaat van exact dezelfde indeling nodig.

De gevelminiatuur van Vandaag komt bij dezelfde passende woning uit #164 en gebruikt een transparant silhouet rond het houtwerk, metselwerk en de bouwvoet. De straat, de toegang via het huis en het bestaande alternatief bij een laadfout blijven beschikbaar. De grote platen laden op aanvraag. De koude-taakproef van een huishouden zonder deze configuratie vraagt vóór het openen van verkenning geen scène op. Een passende woning vraagt één kleine gevelillustratie voor de banner.

De proef vereist precies één woonkamer en keuken beneden en één slaapkamer en hal boven. De getekende ruimtes zijn aan bestaande kamer-ID’s gekoppeld. Extra ruimtes blijven in de lijst. Andere stijlen en indelingen behouden hun oorspronkelijke scènes. Een mislukte of vertraagde plaat blijft beperkt tot die beeldoptie. `node art/exporteer-referentiewoning.mjs <map-met-werkbeelden>` hermaakt de gereduceerde exports.

| Bronconcept | Registratie en inzet |
|---|---|
| Compact #5258 | Geïntegreerde doorsnede, woonlagen en kamers uit één bron. Gesloten #164 uit dezelfde beeldfamilie. |
| Gezin #5262 | Gefurnieerde doorsnede met afwijkende kijkrichting. Eigen geometrie en kamerregistratie nodig. |
| Stadsgracht #5270 | Historisch gevelprofiel met souterrain. Verdiepingen eerst registreren. |
| Boerderij #5269 | Rietkap en brede plattegrond. Eigen kap, gevelaanzicht en fysieke maatvoering nodig. |
| Woonboot #5271 | Dek en groen dak vragen eigen ankerruimte. Alleen bronconcept. |
| Molen #5272 | Taps, eigen vloercontouren en mechaniek. Alleen bronconcept. |

De gesloten plaat behoudt de rechter zijgevel, linker vensterstrook, dakrichting, schoorsteen en bouwvoet van de doorsnede. De voorzijde krijgt een ingang en voortuin. De rechter nok en de dakgoot zijn licht anders getekend. De gesloten plaat heeft eigen gemeten lichtankers. Alternatieve open platen #165 en #166 tonen een andere indeling en blijven buiten de proef. Volledige vrije, losstaande kamers vragen extra passende bronkunst, evenals volumetrische voorwerpen met nieuwe kijkrichtingen of precieze occlusie.

De 17 afgeleiden nemen samen 1395774 bytes in. Vandaag vraagt 18114 bytes voor de miniatuur. De open overzichtsplaat gebruikt 39508/149702 bytes en de keuken 59742/149934. Dit zijn bestandsbytes. Netwerktiming, decodergeheugen en optionele cache-uitruiming zijn niet gemeten.

## Aangeleverde gezinswoning en woonboerderij

De optionele **Getekende doorsnede** gebruikt één intacte schildering per passende indeling. De gezinswoning gebruikt #5262 met wonen/koken beneden, slaapkamer/kinderkamer/badkamer op de eerste verdieping en een zolder. De woonboerderij gebruikt #5269 met woonkamer/keuken/hal beneden en slaapkamer/kinderkamer boven. Een passende keuze vereist per getekend type één actieve kamer op de betreffende woonlaag. Andere echte kamers blijven in de volledige lijst. Een gevelkeuze blijft zichtbaar in de gewone woningroute.

De [registratie](../web/reference-illustrations.json) gebruikt dezelfde rastercoördinaten voor overzicht, woonlagen en voorwerpankers. De uitsneden tonen soms een deel van een aangrenzende kamer. Een taak zonder herkenbaar voorwerp staat in de lijst. De gezinskeuken heeft geen verzonnen vaatwasserpositie.

| Werkbeeld | Besluit |
|---|---|
| #5262 gezinswoning | Opgenomen als afzonderlijke illustratie met de links zichtbare zijgevel, beide trappen en zolder. |
| #5269 woonboerderij | Opgenomen als afzonderlijke illustratie met rietkap, voorste hal, twee bovenkamers en erf. |
| #5266 woonkamer, #5267 keuken | Gereserveerd. De meubels staan op fysiek afwijkende detailplaten. |
| Lege gezinsdoorsnede #156, zolder #157, badlaag #162 | Gereserveerd. De trap, snijranden of gevelbreedte wijken af van #5262, of de afwerking ontbreekt. |
| Gesloten gevel #158 | Gereserveerd. De nok, zijmuur en voorgevel sluiten niet aan op #5262 of #5269. |
| #5270 grachtenhuis | Gereserveerd. Souterrain, twee volle lagen en kap vragen een passende vierdelige structuur. |
| #5271 woonboot, #5272 molen | Gereserveerd. Die bouwvormen ontbreken in het bestaande woningmodel. |

Een passende gesloten gezinsplaat heeft dezelfde linkergevel, getrapte rechteruitbouw, zonnepanelen, schoorsteen en drempel nodig. De boerderij vraagt dezelfde rieten kap, voorste entree, groene schuurdeur en erfcontour. Voor scherpere details zijn werkafgeleiden met hogere resolutie nodig van 1000035262.jpg en 1000035269.jpg. De huidige 1200 px bronnen worden niet opgeschaald.

`node art/exporteer-woningillustraties.mjs <werkmap>` exporteert de twee masters in 480 en 1120 px. De gezinsplaat vraagt 37.028 of 177.820 bestandsbytes. De boerderij vraagt 38.854 of 200.212 bytes. Woonlaag en kamer gebruiken dezelfde cachebare master. Zoomen kan de grotere variant aanvragen. De gewone taakroute laadt deze woningplaten niet vooraf. Netwerksnelheid en decodergeheugen zijn niet gemeten.
