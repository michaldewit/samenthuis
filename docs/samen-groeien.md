# Samen Groeien

Gebruik de [documentatiekaart](documentatie.md) en GCC voor de mijlpalen. De fasen hieronder bewaren hun eigen testbewijs en vervolgstappen van destijds. Het [actuele vervolg](voortgang.md#actueel-vervolg) staat in de projectvoortgang.

De [oorspronkelijke specificatie](samen-groeien-specificatie.md) bevat alle zes fasen. De gebruiker heeft alle fasen aangevraagd. De startbasis is main op 9e8b1f8.

## Fase 1 · Onze vensterbank

Schema 5 voegt bevestigde groeibronnen, tegoeden, planten en afzonderlijke stekjes/potten toe. Ontvangstbewijs, afvinken en groei delen de SQLite-transactie. Uitstel, boodschappen, checklist en Balans schrijven geen groeipunten. Gewone en mentale taken gebruiken dezelfde geplande minuten. Expliciet gedeelde inspanning verdeelt één bedrag. Alleen extra, zelfstandige beurten van hetzelfde sjabloon op dezelfde dag tellen na de eerste minder zwaar. Afwezigheid telt per Amsterdamse kalenderdag. Oude afrondingen krijgen geen beloning. Een eenmaal verdiend stekje blijft, ook na correctie, en een volgende cyclus begint bij de volgende vaste grens.

De vensterbank volgt het bestaande straatbeeld en gebruikt de instellingen van de actieve bewoner. De eerste versie houdt het bij directe feedback en groei. Referentie voor dit mechanisme is [Nipto](https://nipto.app/nl).

Herstel van schema 3, 4 en 5 gebruikt de bestaande kopieprocedure. Een downgrade vereist de volledige eerdere datamap en image. Bewaar de versie vóór de migratie.

De Go-tests dekken replay, gedeelde inspanning, afwezigheid, undo, overloop, stekjes, oude databases en backup/herstel. De mobiele checks oefenen afvinken, groei via twee sessies, wachten op bevestiging, naamgeving en individueel verbergen.

## Volgend controlepunt

Voer de mobiele proef en volledige PR-poort uit voor fase 1 en leg de schermen vast. Bouw vervolgens de wasbonus, bloemen en weekoverzichten op de bevestigde bronnen. Gebruik daarvoor schema 6 en een nieuwe PR boven fase 1.

## Fase 2 · Samen Groeien

Schema 6 voegt de bloemenhistorie en weekstekjes toe. De bonus voor een geldige wasketen is 10 gedeelde groei-eenheden. De projectie wordt na bevestiging en correctie opnieuw bepaald. Een weekstekje ontstaat op zijn vroegst zondag 18.00 uur. Alle werkelijk aangemaakte en toegewezen, niet afgezegde beurten in de week moeten klaar zijn. Dagen met afwezigheid van beide bewoners tellen buiten de voorwaarde. De twaalf recente weken staan direct klaar. De eindfase opent oudere recaps via een datumkeuze. Tijd en namen komen van de server. Bloemen kosten geen saldo. Een bevestigde taak of overname biedt een bedankje en de vensterbank biedt een losse bloem.

Go-proeven gebruiken een echte wasketen, één of twee uitvoerders, undo en herbevestiging, bloemenreplay en een week over de jaargrens. Fase 2 heeft zeven groene controles.

De beloning voor lang open werk hoort bij fase 4, wanneer zaden beschikbaar zijn. Projectdecoratie hoort bij fase 6, wanneer bestaande beurten tot een project kunnen worden gegroepeerd.

## Fase 3 · Plantenboek

Schema 7 bewaart een lokale catalogus met tien soorten, vaste namen, zeldzaamheid, groeiers, herkomst en plaatskeuze. De starters houden hun bestaande naam en identiteit. Vrijspelen, één stekje gebruiken en tonen op de vensterbank zijn afzonderlijke wijzigingen. Voor al opgebouwde huishoudens gebruikt de jubileumklok de eerste bevestigde groeibron als oudste aantoonbare datum. Voor een leeg huishouden gebruikt hij de migratiedatum. Go-tests controleren ontgrendelen, eigendom, herhaling, een schrikkeljaar en herstel.

Het volgende fasewerk is fase 4. Voeg een aparte zaadportemonnee met transacties toe en bewaar foto's authentiek achter de sessie, buiten snapshots.

## Fase 4 · Tuincentrum

Schema 8 bewaart winkelkeuzes, aanvragen, akkoord, terugbetaling en geschiedenis. Aanvragen houden de aangeboden prijs vast en reserveren zaden. Bij een correctie wordt actueel tegoed opnieuw gecontroleerd vóór akkoord. Verdiende decoratie en historie blijven bewaard. Foto’s gebruiken kwaliteits-JPEG zonder bronmetadata, maximaal 2 MB en 2048 px per zijde, achter sessie en CSRF bij schrijven. Oude back-ups kunnen een eerder verwijderde foto bevatten. Maak en vervang die kopieën volgens het bewaarbeleid van het huishouden.

Met echte sjablonen als scenario levert een rustige week (T01/T02/T03/T22) ongeveer één persoonlijk zaad en twee gedeelde zaden. Een gemiddelde week met tweemaal dezelfde groep plus de wasketen levert per persoon enkele zaden en 13 gedeelde zaden bij vier zonnedagen en een succesvolle week. Zeven zonnedagen en een succesvolle week leveren 19 gedeelde zaden. Een film van 10 zaden vraagt meerdere normale weken. Samen uit eten kost gemiddeld vier weken. Het weekendje blijft een langetermijnvoorbeeld en is lokaal te wijzigen. Alle scenario’s zijn rekenvoorbeelden, zonder minimumwerk of deadline.

Tests controleren gelijktijdig aanvragen, prijsbehoud, onvoldoende fondsen, correctie, annulering, archief en herstel van foto's. Fase 5 koppelt de gekochte items aan plaatsen in huis.

## Fase 5 · Ons huis

Schema 9 migreert de vensterbank naar één indeling met unieke plekken. Elke wijziging gebruikt de actuele indelingsversie. Een bezette plek wisselt terug naar de oude plek, of gaat naar opslag als het gekozen item daar stond. De laatst bevestigde verplaatsing kan door de uitvoerder ongedaan worden gemaakt. De ramen op Vandaag volgen dezelfde indeling. De vijf kamers hebben vaste vrije plaatsen vanaf 1, 3, 5 of 10 volwassen planten of weekstekjes. Het dagelijks uiterlijk is als huishouden instelbaar. Het huisvenster wordt afzonderlijk geladen en staat na de serviceworkerinstallatie ook in de offline cache.

De productiebuild in deze fase bevat 94,67 kB gzip start-JavaScript en 2,30 kB gzip voor de losse huisbundel. De test beweegt, wisselt, bewaart in opslag en controleert versie en undo. De mobiele proef controleert een wijziging in twee sessies.

## Fase 6 · Onze tuin

Schema 10 voegt projecten met bestaande, nog open beurten toe. Afvinken verandert geen projectplanning. Een voltooid project levert eenmalig een gedeeld tuinitem op. Seizoenscatalogi keren terug op de lokale kalender en eigendom blijft bewaard. Tuin en daktuin gebruiken dezelfde plaatsingen als het huis. Herinneringen en jaartotalen komen van echte bevestigde gebeurtenissen; een leeg jaar krijgt een rustige staat. De Go-proef gebruikt winter over de jaargrens, alle seizoenen, 29 februari, een herhaald aanbod, projectcorrectie en herstel.

Zie [gegevensmodel en herstel](samen-groeien-architectuur.md). Favorieten zijn per bewoner en oudere weekrecaps zijn via een datum op te halen. Een recente week blijft beschikbaar in de laatst bewaarde momentopname. Voor oudere weken is verbinding nodig. Projectdecor bewaart de gekozen projectnaam.

## Review en bewijs

| Fase | PR | CI |
|---|---|---|
| 1 | [#15](https://github.com/michaldewit/samenthuis/pull/15) | [51344947125](https://github.com/michaldewit/samenthuis/actions/runs/51344947125) |
| 2 | [#16](https://github.com/michaldewit/samenthuis/pull/16) | [51347197608](https://github.com/michaldewit/samenthuis/actions/runs/51347197608) |
| 3 | [#17](https://github.com/michaldewit/samenthuis/pull/17) | [51349911348](https://github.com/michaldewit/samenthuis/actions/runs/51349911348) |
| 4 | [#18](https://github.com/michaldewit/samenthuis/pull/18) | [51346533931](https://github.com/michaldewit/samenthuis/actions/runs/51346533931) |
| 5 | [#19](https://github.com/michaldewit/samenthuis/pull/19) | [51348538459](https://github.com/michaldewit/samenthuis/actions/runs/51348538459) |
| 6 | [#20](https://github.com/michaldewit/samenthuis/pull/20) | [51348856328 eerste volledige reis](https://github.com/michaldewit/samenthuis/actions/runs/51348856328) |

[Privéschermen en voor/na](https://github.com/michaldewit/samenthuis/tree/preview/groei/groei). De end-to-end proef gebruikt lokaal `CHROMIUM=/usr/bin/chromium bash tests/server.sh growth`. In beide mobiele CI-profielen controleert hij de echte app van offline tik tot jaaroverzicht. De OS-proeven meten afzonderlijk procesherstel. De laatste CI-run en iPhone-opnames staan in de eind-PR. Het controlepunt voor hervatting is de status van #17 en de laatste commit van #20, plus eventuele herstelmeldingen vóór review. Main blijft op 9e8b1f8.

## Samen Groeien 2.0

De oorspronkelijke zes fasen staan op main vanaf f15cce9. Gebruik de [2.0-specificatie](samen-groeien-2.0.md) voor het vervolg. PR 21 bevat de vitaliteits- en kattenregels, de vensterbank en de uitbreiding van het huis. De bestaande winkel gebruikt dezelfde zaden, transacties en eigendomsregels.

Schema 11 voegt voorkeuren toe. Zonder voorkeur blijven conditie en kattencommentaren uit. Persoonlijke en gezamenlijke conditie zijn los instelbaar. De gezamenlijke plant krijgt pas een conditie als beide bewoners deelnemen, vanaf de laatste opt-in. Opt-out werkt meteen. Een nieuwe deelname begint bij 100 zonder oude beurten mee te tellen.

Conditie is een projectie over bevestigde gegevens. Een toegewezen geplande beurt krijgt 36 uur respijt. De aftrek is maximaal 12 per Amsterdamse dag en herstel maximaal 22 per dag. Afwezigheid, overname, handmatig uitstel en losse extra beurten vallen buiten de beoordeling. Zonder nieuwe gemiste beurten ontstaat geen nieuwe aftrek. De projectie gebruikt het bevestigde voltooiingstijdstip. Latere synchronisatie en undo kunnen een eerder berekende toestand herstellen. Groei, stekjes, zaden en eigendom blijven vrij van deze projectie.

Afsterven staat uit. De server kent de wachtrij van niet-verbonden en oudere clients onvoldoende. Een latere versie vereist een duurzaam toestelregister met een bevestigingsperiode waarin elk geregistreerd toestel zijn lege wachtrij en conflictvrije toestand bewijst. Voor de gedeelde plant zijn daarna twee expliciete toestemmingen nodig. Een kritieke plant heeft een afzonderlijk tijdstip voor een herstelvenster van ten minste 48 uur. Voor afsterven moet een expliciet getoonde waarschuwing ook aantoonbaar zijn. De visuele status Afgestorven is gereserveerd voor het herbarium.

De kattenregels staan in data/kat.json. Aan elke situatie hangen prioriteit, vervaltijd, minimumperiode tussen tekstwissels en twee tonen. Refresh en herhaalberichten produceren binnen dezelfde periode dezelfde keuze. De kat krijgt geen saldo of eigen taken.

### Vensterbank en kat · [concept-PR 21](https://github.com/michaldewit/samenthuis/pull/21)

De scène opent via Vandaag → Onze vensterbank. Dezelfde straat staat achter witte kozijnen, gordijnen en een eiken vensterbank. De drie raamposities gebruiken de bestaande plaatsingen. In `web/botany.tsx` bepaalt de groeifase het aantal stelen. Conditie verandert buiging, bladstand, nerven en kleur. `web/windowArt.tsx` combineert de lichaamshouding, staart en gezichtsuitdrukking van de kat. De statische scène werkt ook bij verminderde beweging. De bundel groeide van 96,00 naar 98,29 kB gzip zonder extra afhankelijkheden.

[Beeldproef en vergelijking met de eerdere versie](https://github.com/michaldewit/samenthuis/tree/3d3dbfa434844bc0d0c8998de232c9cc98a8961a/groei/2.0-raam). De startweergave gebruikt een nieuw proefhuishouden. De overige schermen gebruiken vaste snapshotgegevens om de zes conditietekeningen en zeven poses afzonderlijk te controleren. Afgestorven is uitsluitend een tekenproef.

Na de webbuild draaien `bash tests/server.sh scene`, `bash tests/server.sh android` en `bash tests/server.sh growth` lokaal met Chromium. Gecontroleerd op 360, 400, 900 en 1280 px, inclusief aanraakdoelen, twee accounts, offline herstel en back-up. De scèneproef controleert SVG-verschillen en afmetingen. De beelden zijn handmatig beoordeeld. De seriële jaarproef draait sinds e741a8a als aparte verplichte CI-stap omdat SQLite onder de race-detector de tienminutengrens overschreed. De gelijktijdigheidstests blijven onder de race-detector.

### Toestellen, hoofdstukken en herbarium

Schema 12 registreert per browser en bewoner de laatst gemelde wachtrijtoestand achter dezelfde sessie- en CSRF-controles als mutaties. Oude revisies en epochs worden geweigerd. Herstel wisselt de epoch en verwijdert sessiekoppelingen. Een opgeslagen melding kan verouderd zijn zodra een tab afsluit of lokaal schrijft. Oudere clients en opgeschoonde browseropslag kunnen onbekende acties bevatten. Schema 13 gebruikt deze meldingen uitsluitend voor een herstelbaar plantarchief.

Het handmatige herbarium bewaart en herstelt eigen, ongeplaatste stekjes uit opslag. Het verandert groei, potten, eigendom en verdiende soorten niet. De twee extra soorten zijn krulvaren en bergpalm. Seizoenscollecties keren jaarlijks terug. Voorwerpen behouden ook in een ander seizoen hun naam, afbeelding en plek.

Soorten, winkelvoorraad en seizoenen staan in `data/planten-en-decor.json`. De versieerbare catalogus `data/wereld.json` bevat zeven hoofdstukken, nieuwe plaatsingsankers en poses. Bestaande kamerposities blijven apart bereikbaar vanuit dezelfde Huis-weergave. Levenslange drempels tellen een bevestigde beurt eenmaal, ook na undo en redo, naast eerder verdiende stekjes. De productiesimulatie over drie jaren van elk 365 dagen gaf de volgende eerste ontgrendeldagen.

| Patroon | Bevestigd | Vensterbank | Plantenhoek | Woonkamer | Keuken | Balkon | Tuin | Daktuin |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Regelmatig | 834 | 1 | 7 | 20 | 40 | 79 | 136 | 324 |
| Inhalen | 180 | 1 | 36 | 90 | 180 | 360 | | |
| Afwezig | 0 | 1 | | | | | | |

Het [CI-plan voor een wegwerp-VM](ci-op-proxmox.md) beschrijft Linux-verificatie met optionele eenmalige runnerregistratie. De samenvoegcontrole en iOS-job behouden de bestaande hosted routing.

### Herstelbaar archief voor de actieve plant

Beide archiefinstellingen staan standaard uit. Na de expliciete waarschuwing loopt per bewoner een herstelperiode van 48 echte uren. De server herberekent de conditie en controleert afwezigheid, voorkeuren, waarschuwing en revisie bij elke bevestiging. Voor een gedeelde plant bevestigen beide bewoners zelfstandig. De eerste bevestiging geldt vijf minuten op één revisie. Een nieuw besluit, een onbekende sessie, een gemelde wachtrij of conflict maakt de doorgang ongeldig.

Alle geregistreerde browsers moeten een lege wachtrij op de huidige revisie en epoch hebben gemeld in de afgelopen 45 seconden. Iedere browser moet een geldige gekoppelde sessie hebben. Een ongekoppelde oude sessie blokkeert ook na uitloggen of terugzetten. Een browser die net wegvalt of schrijfacties buiten het bereik van de server kan bewaren, is daarmee technisch niet wereldwijd uit te sluiten. Daarom is de uitkomst uitsluitend een omkeerbare weergave en logboekregel. Groei, bezit, plaatsingen, stekjes en zaden krijgen geen aparte transactie. De bewoner kan kosteloos herstellen vanaf de vensterbank of het herbarium. Bij een bevestigde late taak of correctie kan de server herstel direct afleiden, inclusief verbeteringen die op de eerdere archiefdatum hadden gegolden.

### Hervatting en samenvoegen

Draai de verplichte PR-controles opnieuw zodra de GitHub-minuten terugkeren. Gebruik `gh run rerun RUN_ID` voor de laatste Pull request-run van PR 21 en controleer dat alle zeven jobs op dezelfde kandidaat groen staan. De lokale proef `bash tests/server.sh archive` oefent de instellingen, waarschuwing, archief en herstel door de interface. De Go-proeven oefenen twee toestemmingen, replay, stale revisies, afwezigheid, conflicten, oude sessies en late bevestiging. Chromium emuleert de mobiele weergave. Linux WebKit, Android Emulator en iOS Simulator vereisen aanvullend bewijs.

Draai in de wegwerp-VM `bash tests/local-ci.sh "$(git rev-parse HEAD)"` voor een rapport per Linux-controle. De hosted samenvoegcontrole blijft vereist. Zie [de CI-instructies](ci-op-proxmox.md).

### Bediening vanuit de kamer · d9e9fe6

Visuele audit van 138 unieke PNG’s uit de vijf previewbranches. De oude vensterbank herhaalde de planten onder de illustratie. Het eerste hoofdstuk toonde een leeg meubel doordat het geen eigen plaatsingsvakken had. De winkel gebruikte hetzelfde kiemplantje voor verschillende potten. [Vergelijk de eerdere en nieuwe opnamen](https://github.com/michaldewit/samenthuis/tree/95d684bfc226bf968ed775b066a9bae543a981cd/groei/2.0-bediening).

- Vandaag → Onze vensterbank. Kies de plant of het label. Eén paneel volgt de selectie en toont alleen toegestane acties. Een actieve plant buiten het raam blijft bereikbaar. Conditie en groeicyclus blijven afzonderlijke gegevens.
- Ons huis gebruikt dezelfde drie raamposities. Kies een kamer of hoofdstuk, tik op een voorwerp of plus en controleer de bestemming. Een stekje en een groeiplant met dezelfde naam zijn herkenbaar in opslag. Plantenboek, herbarium, echte foto’s en de zaden in het tuincentrum blijven gescheiden.
- Lokale productiebuild met TypeScript en Vite geslaagd. Met CHROMIUM=/usr/bin/chromium slaagden de zes varianten van tests/server.sh (android, growth, scene, archive, acceptance, browser), inclusief CLI-back-up en herstel. Pixel-profiel met twee sessies, drie unieke afrondingen, drie tijdposten en twee conflicten. Visuele proef op 360/400/900/1280 px, toetsenbord, verminderde beweging en zes conditielagen. Donkere accenten volgen de systeemvoorkeur, de bestaande app houdt een lichte basis.
- Geen nieuwe afhankelijkheden, schema- of serverwijzigingen. Nog open voor deze kandidaat zijn de zeven hosted controles inclusief WebKit en de OS-emulators. Geen fysieke toestellen getest. Volg Hervatting en samenvoegen hierboven met de actuele PR-kop.

### Kamers en winkel · a9f44d2 en 8518d60

[Voor en na per hoofdstuk](https://github.com/michaldewit/samenthuis/tree/40d2cc5a29610c421a912633e11e3c417243be81/groei/2.0-kamers). De kamerillustraties delen raam, straat, meubels, planten en kat. De plaatsingspunten volgen de bestaande catalogus. Selecteer een plek in het beeld of met het toetsenbord. Eén paneel toont wie het voorwerp bezit en wat je kunt doen. Opslag, tuin, uiterlijk en beschikbaar herstel staan in een compacte rij. De winkel opent de prijs en het voorbeeld bij de gekozen rij. In het plantenboek brengt de pijl je van plantdetail naar het overzicht met herbarium en foto's.

Na de webbouw draait `ST_GROWTH_IMAGES=/tmp/kamers bash tests/server.sh rooms` de Chromium-schermproef. Alleen in de browser staan alle hoofdstukken open. Zeven hoofdstukken plus slaap- en badkamer zijn gecontroleerd op 360, 400, 900 en 1280 px, inclusief Enter, minimaal 44 px, één detailpaneel en verminderde beweging. Donkere systeemvoorkeur op 400 px dimt de scène binnen de lichte basis.

Lokaal geslaagd op a9f44d2 met Chromium en synthetische gegevens: rooms, growth, android (Pixel-profiel met twee sessies), scene, archive en acceptance, telkens met CLI-back-up en herstel. Ook TestHouseSwapUndoAndGate en TestWorldUnlockPlacementAndCorrection slaagden. Na de laatste CSS-correctie voor het starticoon op Vandaag zijn de TypeScript/Vite-bouw en scene inclusief afmetingscontrole opnieuw geslaagd. Geen server-, schema-, workflow- of afhankelijkheidswijzigingen. De zeven hosted controles op de uiteindelijke PR-kop staan nog open.

### Eén plantenbak en herkenbare groeiplanten

[Schermen op 360 en 400 px](https://github.com/michaldewit/samenthuis/tree/565512254bfc9a59d7d9173aad6b017f30d6859c/groei/2.0-plantenbak). Drie groeiplanten delen visueel één bak. Bij een vrije plek, decoratie of sierplant krijgt elk voorwerp weer zijn eigen plek. De afzonderlijke pot in het detail is een illustratie. Plaatsingen, stekjes en eigendom veranderen niet. Bij een wachtende actie blijft de laatst bevestigde conditie zichtbaar. De kamerproef verplaatst in de testweergave de persoonlijke plant naar het keukenraam en controleert groeifase, bladstand en status na selectie.

### Druppels op de takenlijst

Met Samen Groeien zichtbaar tonen Vandaag en Planning het maximum per beurt volgens dezelfde serverfunctie die de basisbeloning bepaalt. De server deelt de werkelijke druppels bij gezamenlijk werk en verlaagt ze bij extra herhalingen. Na bevestiging toont de app het eigen toegekende aantal met een snelkoppeling naar de plant. Zonlicht en bonusgroei voor het huishouden zijn afzonderlijk. Bij verborgen Samen Groeien staan minuten op de takenlijst. Bij tijdsfilter, taakdetails, administratie en Balans blijft tijd beschikbaar.

[Mobiele screenshots op 360 en 400 px en na bevestiging](https://github.com/michaldewit/samenthuis/tree/7b62077de3f55cbd605ca11abca4e52c8d7bbad8/groei/2.0-druppels).

Lokale controles op 2c7e793. De TypeScript/Vite-bouw, Go vet en race, jaarsimulatie, Chromium Pixel, groeireis, kamers, scène, archief, acceptatie, browserherstel, standalone en de gedeelde serverproef zijn uitgevoerd. De bestaande beveiligings- en releasecontroles, synthetische Proxmox- en updateproeven, handtekeningen, afhankelijkheden en Compose-back-up, herstel en rollback zijn geslaagd. Trivy vond geen hoge of kritieke bevindingen in de bron of het gebouwde lokale scratch-image. De officiële multistage-build kwam lokaal ruimte tekort. De containerproef gebruikte dezelfde gebouwde applicatie en UID in een compact scratch-image.

Niet uitgevoerd zijn WebKit, Android KVM en iOS Simulator. De systemd-validator kon niet starten door rechten op de tijdelijke systeemmap. De officiële Renovate-validator kwam binnen de gekozen tijd niet door de installatie. De eigen gateproef voor security-only automerge slaagde voor alle 4096 uitkomsten. GitHub Actions kon door de facturatieblokkade niet starten. De volledige hosted controle blijft het vervolg zodra de minuten terugkeren.

Bij de afronding van PR #21 slaagden ook de systemd-validatie in gebruikersmodus met een tijdelijke runtime-map en de officiële Renovate-validator 45.48.4 met `--no-global --strict`. De officiële containerbuild is wegens beschikbare schijfruimte niet opnieuw geprobeerd. Het eerder geteste lokale scratch-image en de Trivy-resultaten blijven het containerbewijs. De [hosted run op 22f6932](https://github.com/michaldewit/samenthuis/actions/runs/51495678665) kon door facturatie geen jobs starten. GitHub meldde geen verplichte checks. Michal heeft de normale PR-merge na lokale verificatie geautoriseerd.

### Virtuele wolken en inhalen

Een lokale cyclus van acht Amsterdamse kalenderdagen kiest vier wolken met twee rustige dagen. Stapelwolken geven ×1,15 bij geplande taken tot tien minuten, regenwolken ×1,20 bij Schoonmaak en Was, stormwolken ×1,25 vanaf 31 minuten en sluierwolken ×1,20 bij Organisatie. Dierenzorg, losse extra beurten en volgstappen krijgen geen bonus. De wolk volgt de oorspronkelijke datum. Vandaag toont het virtuele weer en de taaklabels tonen de relevante vermenigvuldiger. Planning toont een voorlopige verwachting. Via Samen Groeien verbergen verdwijnen alle speltekens voor die bewoner.

Bij dagelijks, wekelijks of maandelijks werk kan een inhaalbonus volgen als de volgende geldige terugkeerdatum al 3, 5 of 7 kalenderdagen verstreken is. De percentages zijn dan 10, 15 en 20. Afwezigheid in het betrokken tijdvak, een gewijzigd tijdstip en dierenzorg sluiten deze bonus uit. De sterkste bonus geldt. De server rondt naar de dichtstbijzijnde hele druppel af met een harde bovengrens van 25%. Daardoor kunnen kleine bedragen per druppel afwijken van het nominale percentage. Tijdig twee beurten bevestigen levert meer op dan één vertraagde beurt. Individueel blijft een kleine inhaalprikkel mogelijk wanneer iemand een achterstand toch al laat liggen.

Schema 14 voegt twee velden toe aan de bestaande groeibron. Eerder bevestigde bronnen krijgen nul bonus. Bij herhalen of corrigeren blijft de vastgelegde bonus behouden. Verdeling, verlof, werkminuten, balans en basisbeloning behouden hun bestaande regels. Extra druppels tellen mee voor persoonlijke zaden tegen de bestaande koers. Bij migratie blijft de vereiste minimale schemawaarde 3. Een rollback over schema 14 gebruikt versie en databack-up van vóór de update.

De 365-dagenproef gebruikt de taakcatalogus en productieregels. Bij deelname elke, elke tweede en elke vierde dag stegen de druppels van 45.415 naar 46.849, 22.755 naar 23.322 en 11.870 naar 12.450. Dat is 2,5–4,9% extra. Dit vergelijkt de wolkbonus bij tijdige beurten. De inhaalcurve wordt afzonderlijk op respijt, cap, afwezigheid en gewijzigde tijd getest.

De applicatiecommits tot en met 05bc4e7 zijn lokaal gecontroleerd met TypeScript/Vite, Go-race en vet, de aparte inhaal- en herstelproeven en Chromium op 360/400 px. De groeireis, Pixel-proef met twee bewoners, scène, acceptatie en archief slaagden in dezelfde ontwikkelronde. De CLI valideerde ook back-up en herstel. De implementatie veranderde daarna alleen in de positie van het wolkenbeeld en de inmiddels apart bewezen toepassing van het inhaalpercentage. De afzonderlijke browserproef bevestigde een echte bonus, toetsenbordbediening en verbergen. [Bekijk de vier wolken en badges](https://github.com/michaldewit/samenthuis/tree/9589c90881b1c161b0b81c762001bdbee6b3a62f/groei/2.0-wolken). WebKit, Android KVM, iOS Simulator en de gehoste beveiligingscontrole zijn voor dit voorstel niet uitgevoerd. [Concept-PR #22](https://github.com/michaldewit/samenthuis/pull/22).

### Vier luchten op Vandaag

In f10d0718dd6f115424164b68f1a4d6284ebfd0c0 ligt de lucht achter de oorspronkelijke huizen. Regen en storm verbergen de zon. Tik op de wolknaam voor de speluitleg. Vandaag en Planning groeperen de factor met de druppels. De taakdetails verklaren de oorspronkelijke plandatum. Server, schema en beloningen zijn ongewijzigd.

[Voor](https://github.com/michaldewit/samenthuis/tree/9589c90881b1c161b0b81c762001bdbee6b3a62f/groei/2.0-wolken) · [Na, inclusief uitleg en taakregels](https://github.com/michaldewit/samenthuis/tree/9bbf4be9aff1e1f0ef342dda721212c907fa6906/groei/2.0-luchten). De Chromium-proef gebruikt een synthetisch huishouden en wisselt alleen de wolk boven de straat in de snapshot voor de vier schermvarianten. De taakbedragen en bevestiging komen uit Go/SQLite.

Lokaal geslaagd op deze applicatiecommit: TypeScript/Vite en `bash tests/server.sh` met achtereenvolgens `clouds`, `acceptance` en `growth`, inclusief CLI-herstel. Alle vier luchten op 360/400/900/1280 px, verminderde beweging, uitleg met Enter/Escape en focusterugkeer, Planning en verbergen zijn gecontroleerd. WebKit, OS-emulators, fysieke telefoons en volledige CI zijn in deze visuele ronde niet uitgevoerd. Volgende stap is de eindcontrole van de PR.

### Lokale eindcontrole van PR #22

Applicatiebron f10d071 en herstelproef 310a73b. Go-race en vet slaagden, inclusief de tests voor wolken, de daggrens, herhaling en de jaarsimulatie. De browserproef en CLI bevestigden dat de geboekte stapelwolkbonus met factor 115 na herstel exact overeenkomt met het origineel. Afhankelijkheden, releasebeslissingen, synthetische uitrol en rollback, de Compose-configuratie en alle 4096 Renovate-uitkomsten zijn gecontroleerd. De officiële Renovate-validator en systemd-validatie zijn niet herhaald voor de ongewijzigde configuratie.

De gehoste [PR-run](https://github.com/michaldewit/samenthuis/actions/runs/51522415656) startte geen jobs door facturatie. WebKit, Android KVM, iOS Simulator en de volledige gehoste gate blijven onbevestigd.

Trivy vond geen hoge of kritieke bevindingen in de bron van 310a73b en in het Go-programma in een lokaal scratch-image. Het officiële multistage-image is niet gebouwd wegens beperkte schijfruimte.

### Zon en compacte straat · PR #23

Vanaf de Amsterdamse plandatum 24 december 2026 geeft positie 3 (vanaf nul) in de achtdaagse cyclus zon ×1,15. Dit geldt voor geplande taken die volgens hun rooster door beiden mogen worden opgepakt (`anyone`). Tijdelijk overnemen verandert de roosterkeuze niet. Positie 0 blijft rustig. Dierenzorg, losse taken en vervolgstappen blijven uitgezonderd. De sterkste bonus geldt met maximaal 25% extra. De proef over 365 dagen in 2027 gaf bij ritmes van één, twee en vier dagen respectievelijk 45.455 → 47.441, 22.795 → 24.201 en 11.910 → 12.769 druppels.

Schema 15 verruimt de toegestane waarden van het bonusveld en kopieert alle geboekte waarden. De CLI kan ook losse kopieën van schema 13 en 14 migreren. Voor rollback horen het vorige programma en de back-up van vóór de upgrade bij elkaar.

[Voor](https://github.com/michaldewit/samenthuis/tree/9bbf4be9aff1e1f0ef342dda721212c907fa6906/groei/2.0-luchten) · [Na](https://github.com/michaldewit/samenthuis/tree/91740cf152e121dd73125e2992c50cc8b2a570ab/groei/zon). In Chromium wordt de lucht per opname gekozen in de snapshot. De bedragen en bevestigingen komen uit de testserver. De rustige lucht laat dezelfde synthetische taken zien. De bonus van een taak hoort bij haar eigen plandatum.

Op abb81cd en de gecorrigeerde testopstelling 1a9b6ad slaagden de bouw, de vijf weerbeelden op 360/400/900/1280, toetsenbord en verbergen, groeireis, offline acceptatie, oude boekingen bij herstel, verdeling na opnieuw afronden en manifestcontrole. Trivy vond geen hoge of kritieke bevindingen in bron en compact testimage van de applicatie. WebKit, Android KVM, iOS Simulator, de officiële multistage-build en de volledige gehoste controle blijven open.

De volledige Go-racetest en vet slaagden, evenals de Pixel 7-browserproef met twee bewoners, drie unieke afrondingen, twee conflicten en één open product.

## Ons huis · fase A · [PR 24](https://github.com/michaldewit/samenthuis/pull/24)

- [x] **1 · Eigen huisstijl** via Vandaag → Onze vensterbank → Ons huis → Uiterlijk. Vier gratis gevels, kleur, deur, gordijnen en bakken. Dezelfde lokale catalogus in Go en React. Het voorbeeld blijft lokaal tot opslaan. De gedeelde versie staat los van bezit, plaatsingen en verplaatsingsherstel. Een verouderde versie wordt geweigerd.
- [x] **4 · Levend straatbeeld** met Amsterdamse lichtmomenten om 06, 10, 17, 19 en 23 uur, verlichte ramen, kat en seizoensgroen. Dagelijks uiterlijk laat de seizoenslaag weg. Het kleine weersymbool blijft de virtuele bonus aangeven, ook bij maanlicht.
- [x] **2 · Functionele kamers** staat in fase B hieronder.
- [x] **3 · Interieurcollecties** staat in fase C hieronder.

Schema 16 voegt twee velden aan house_state toe. Eerdere huishoudens beginnen met het blauwe grachtenpand. Maak vooraf een export en bewaar de oude datamap met de oude image voor terugkeer. Geen wijziging van beloningen of afhankelijkheden.

Lokaal bij 701d0dc op basis f29ca78 geslaagd: TypeScript/Vite, Go race (incl. jaarproef), vet, modulecontrole, controle.py, gate.py, dependencies.py, deployment.py, update-proef, stateful, Proxmox-simulatie, tijdelijke Cosign-sleutel. Chromium via tests/server.sh met facade, shared, rooms, scene, clouds, growth, archive, browser, acceptance, android en standalone, inclusief CLI-herstel. De gevelproef gebruikt twee sessies, SSE, offline opslaan en hervatten, een conflicterend ontwerp en controle van de herstelde keuze en versie. Service workers staan in die proef uit voor de seizoensfixtures. De aparte offline- en PWA-proeven gebruiken ze wel. De laatste kleine aanpassingen aan raamlicht, dakgroen en maan zijn met de gevel- en weerproeven opnieuw bekeken.

[Voor](https://github.com/michaldewit/samenthuis/blob/91740cf152e121dd73125e2992c50cc8b2a570ab/groei/zon/zon-360.png) · [14 nieuwe schermen](https://github.com/michaldewit/samenthuis/tree/35ffb875b94fb959f6cff901bf9db7bcfb7a3afa/groei/gevels) uit Chromium op 360, 400, 900 en 1280 px. Synthetische bewoners, gecontroleerde klok en seizoensveld voor de vijf lichtbeelden.

Trivy bron en compacte scratch-image zonder HIGH/CRITICAL, Compose inclusief herstel geslaagd. systemd-analyze --user verify slaagde, systeemmodus kan hier niet naar /run/systemd schrijven. Geen officiële multistage-build wegens beperkte schijfruimte. Geen nieuwe Renovate-validatorrun (config ongewijzigd), WebKit, Android-emulator, iOS-simulator of volledige hosted gate. Herhaal de volledige CI zodra er minuten zijn. Geen uitrol.

### Fase B · Functionele kamers

Via **Vandaag → Onze vensterbank → Ons huis → Ruimte** toont **Taken** de open beurten uit de bestaande huishoudplanning. De compacte lijst opent het taakdetail van Vandaag, inclusief de normale afhandeling en ontvangstbevestiging. Terug, Escape en afronden brengen je naar dezelfde kamer. De kamer krijgt 90 seconden een statische glans na bevestiging, ook via SSE op het andere scherm. Terugdraaien verwijdert de glans als er geen andere recente afronding in die ruimte is.

De koppeling staat in web/roomTasks.tsx en gebruikt vaste sjabloon-ID’s. Balkon en tuin delen het werk voor de buitenruimte. Eigen sjablonen en taken zonder duidelijke kamer staan in de gewone taakoverzichten. De API geeft een bevestigingstijd uit SQLite mee. Een tijdcorrectie behoudt de oorspronkelijke bevestigingstijd voor het kamerbeeld. Er is geen nieuwe migratie, dependency of beloningsregel.

[Schermafbeeldingen op 360, 400, 900 en 1280 px](https://github.com/michaldewit/samenthuis/tree/3c58cbb08f0a150ea37089356002e092c3945eeb/groei/kamertaken) tonen zes ruimtes, hetzelfde taakdetail en de keuken vóór, tijdens en na offline synchronisatie. Alle gegevens zijn synthetisch.

Appcommit `1941c4d4e20b081cc476b14a6ca228236484433a`. De regressieproef voor overnemen, uitstellen en overslaan gebruikt sinds `891acca` het gedeelde taakdialoogvenster. Lokale build, Go-test/race/vet, release- en gateproeven en Trivy-bronscan geslaagd. WebKit, Android Emulator, iOS Simulator en de volledige hosted gate zijn voor deze fase niet uitgevoerd. Zie fase C voor de vier stijlen.

Chromium lokaal geslaagd met `room-tasks`, `rooms`, `scene`, `facade`, `growth`, `acceptance`, `browser`, `android` (1 Pixel 7-test) en `shared`. Alle draaiden met CLI-back-up en herstel.

### Fase C · Interieurcollecties

**Ons huis → Uiterlijk → Binnen** toont de vier gratis stijlen naast Origineel. Scandinavisch combineert licht eiken met blauwgrijs en ruiten. Botanisch heeft bladmotieven, hangend groen en donkere kasten. Retro gebruikt gebogen patronen, walnoot en roestoranje. Warm landelijk combineert balken, strepen en geruite stoffen. De preview gebruikt de keuken, slaap- of badkamer als je daar bent en anders een woonkamer. De keuze geldt voor het hele huis, inclusief vensterbank en een kleuraccent achter het raam op Vandaag.

De bestaande winkel biedt onder meer potten, een plank, gieter en tuinbankje om los te combineren. Een stijl wisselen kost geen zaden. De proef verplaatst een gekochte keramieken pot naar het aanrecht, kiest Retro, vergelijkt de inventaris en winkelgegevens en draait de verplaatsing terug.

Catalogus v2 in web/facades.json gebruikt een optioneel zesde veld in de bestaande gevelkeuze. Schema 16 blijft geldig. Vijf velden lezen als Origineel. De server behoudt de actuele interieurstijl bij oudere gevelacties en controleert de gedeelde versie. De vorige release vereist bij terugkeer de datamap van vóór de schema-16-upgrade.

Commits `a5c8e51` (catalogus en server), `24152a8` (keuze, materialen en regressieproeven), `836788c` (glans vrij van de labels). De broncontrole van Trivy op 24152a8 vond geen hoge of kritieke kwetsbaarheden.

Lokaal geslaagd: TypeScript/Vite, Go race en vet, gate.py, dependencies.py en Chromium met facade, room-tasks, rooms, scene, archive, clouds, acceptance, browser, android (Pixel 7) en growth inclusief CLI-herstel. De interieurproef doorloopt 360, 400, 900 en 1280 px, beide bewoners, toetsenbord, verminderde beweging, gelijktijdig bewerken, offline opslaan, opnieuw kiezen van Origineel en herstel. Fysieke telefoons, WebKit en OS-emulatie zijn voor deze fase niet getest. De gecombineerde eindcontrole en merge volgen na beeldreview.

[14 beelden van de vier interieurs, stijlkeuze en combinatie met een eigen pot](https://github.com/michaldewit/samenthuis/tree/1f7c784746ddc0bde4e04678072a9d38554f15f1/groei/interieur).

### Proef met een ruimtelijke woning

Open het huis op Vandaag of **Onze vensterbank → Bekijk het huis in 3D**. Tik op de woning en daarna op een kamer. In de doorsnede tonen vier knoppen de bevestigde afrondingen van vandaag en de open taken. De keuken, woonkamer, badkamer en slaapkamer gebruiken dezelfde planning als Vandaag. Zonder WebGL blijven de straat en de gewone kamerbediening beschikbaar.

- `aa3b5df` bouwt de gevelvarianten, dakpannen, tuin, meubels en potplanten met lokale, herbruikbare 3D-vormen. De modellen gebruiken de bestaande gevel, interieurkeuze, lichtperiode en een eerste reeks plaatsingsankers.
- `8c406ed` koppelt de camera, taaklijsten en aanraakbediening. De overgang duurt 500 ms en wisselt halverwege van buitenkant naar doorsnede. Wolken en regen bewegen tijdelijk via CSS. Verminderde beweging geeft een stil beeld. WebGL tekent op aanvraag met maximaal 1,65× pixeldichtheid. Het losse Three.js-pakket inclusief modellen is 563,84 kB (142,84 kB gzip), boven de Vite-waarschuwingsgrens. De hoofdmodule is 107,48 kB gzip. De service worker haalt ook de losse module op voor offline gebruik.
- Lokaal geslaagd op `8c406ed` met synthetische gegevens, TypeScript/Vite en `bash tests/server.sh miniature` en `growth`, inclusief CLI-back-up en herstel. Chromium SwiftShader testte WebGL 2, tikken op woning en kamer, toetsenbord, een gesimuleerde regen-snapshot, verminderde beweging, terugval zonder WebGL en 360/400/900/1280 px. Eerder in deze ronde slaagden ook `scene`, `rooms`, `room-tasks` en `facade` voor de bestaande schermen. WebKit, fysieke telefoons, OS-emulators en volledige hosted CI zijn nog niet gecontroleerd op deze versie.

[Zeven beelden van buiten, regen, doorsnede en kamers](https://github.com/michaldewit/samenthuis/tree/4475cc722a6fcd2b02d25a0e9b940465626ed42a/groei/diorama) · [eerste proef](https://github.com/michaldewit/samenthuis/tree/b330f628816fc2bdf604e888269cc643cab0e4db/groei/miniatuur).

#### Inrichten vanuit de 3D-kamer

Tik op een plant of voorwerp. Kies **Verplaatsen**, tik op **+** bij een vrije plek of op **⇄** bij een bezette plek en bevestig. Via **Alle kamers** of de bestemmingslijst kun je naar een andere ruimte. Via **Opslag** kun je een eerder weggezet voorwerp terugplaatsen. De toetsenbordbediening gebruikt dezelfde handelingen. Een wijziging van de huisversie tijdens een open verplaatsing vraagt om een nieuwe selectie. Offline verplaatsingen en herstelacties gebruiken de bestaande lokale wachtrij. De scène gebruikt de bevestigde plaatsing tot het antwoord van de server.

Het overzicht projecteert vier kamerknoppen op de doorsnede. Hun ringen gebruiken dezelfde bevestigde dagtaken en open beurten als de kamer. Balkon, tuin en beschikbare daktuin staan in de ruimtekeuze. De bestaande zeven hoofdstukken leveren hun plekken aan de bijbehorende ruimte zodra de server ze vrijgeeft. De hoofdstukken hebben geen afzonderlijke 3D-weergaven. Keuken, badkamer en slaapkamer kregen ieder één extra plek met hetzelfde bestaande groeimoment als hun andere plek. De stabiele IDs en bestaande plaatsingsacties blijven bruikbaar in 2D. Planten tonen groeifase en de beschikbare conditie. Veelgebruikte decoraties hebben eigen vormen. Een deel van de seizoensdecoratie deelt een model.

De Chromium-proef op `1bd44af` gebruikt echte tikken op de pot en bestemming, een offline wissel van twee planten, synchronisatie naar de tweede bewoner, eigendomsbediening, herstel, een afgeronde taak op de doorsnede en terugval zonder WebGL. De proef draait met 360/400/900/1280 px en voert de CLI-back-up en het herstel uit. De nieuwe Go-proef controleert verboden eigendom en concurrerende bewegingen op dezelfde huisversie. De hoofdmodule is 107,61 kB gzip. De losse 3D-module is 145,74 kB gzip. De eerste versie gebruikte het bestaande straatbeeld op Vandaag.

[Beelden van een wissel en de voortgang na een taak](https://github.com/michaldewit/samenthuis/tree/f60a96fc8fbe38eb42544703ed16e977e8d8be06/groei/3d-inrichten).

De lokale Chromium-proeven voor de groeireis, offline heropenen en acceptatie slaagden op `1bd44af`. De eerdere lokale ronde in dezelfde reeks controleerde vensterbank, kamers, kamertaken, gevel en weer. Voor de definitieve beoordeling staan WebKit, de telefoonemulators, fysieke toestellen en de volledige GitHub-controle open. De review blijft een concept.

#### Woning op volledig scherm

De gevel op Vandaag gebruikt een lichte SVG met de gekozen dakvorm, kleuren, bloembakken, ramen en gordijnen. De 3D-module wordt uitgevoerd bij het openen. De service worker kan de module vooraf downloaden voor offline gebruik. De camera tilt de buitenschil op en zoomt door naar een gekozen kamer. De bovenbalk en Escape brengen je een niveau terug. Bij verminderde beweging verschijnt de nieuwe stand direct.

De meubels, wandpanelen, vloeren en tuinen gebruiken lokale geometrie en een herbruikbare penseeltextuur. De zon, tuinkleuren en lampen volgen de bestaande tijd- en seizoensinstellingen. De neerslag is een tijdelijk visueel effect. Een tik buiten de precieze vorm van een kleine plant kan de dichtstbijzijnde bezette plek binnen 22 CSS-pixels selecteren. De bewoner bevestigt de verplaatsing afzonderlijk.

De hoofdmodule meet 109,03 kB gzip en het losse 3D-pakket 148,21 kB gzip. De ongecomprimeerde 3D-module van 577,45 kB geeft een Vite-waarschuwing. De mobiele proef telt WebGL-tekenopdrachten bij het openen en na stilstand. De stijlfoto’s gebruiken synthetische huishoudengegevens en geselecteerde gevelwaarden in de proefsnapshot.

Op `afba34ce1f479039f74092f7e13e6dc8e8adf4d2` slaagden de TypeScript/Vite-build en `ST_STYLE_IMAGES=1 ST_GROWTH_IMAGES=/tmp/world-art bash tests/server.sh miniature` met Chromium SwiftShader. De proef omvat de tik vanaf Vandaag, WebGL 2, toetsenbord en Escape, verminderde beweging, taken, offline wisselen, twee bewoners, terugdraaien, terugval, back-up en herstel. De teller voor instanced WebGL-tekenopdrachten stond op nul op Vandaag en bleef na de eerste rendering 350 ms gelijk. De controles voor de gevel en vijf spelweertypen slaagden eerder in deze ronde. De volledige gecombineerde controle, WebKit, OS-emulators en fysieke telefoons staan open. Het dak gebruikt de ontgrendeling van de bewoner en ontbreekt in de verse beeldproef.

[26 schermbeelden op de privétak](https://github.com/michaldewit/samenthuis/tree/d29756dcd99799d7c896a410793116d5f3f81d60/groei/woonwereld)

### Betrouwbaarheidscontrole na de 3D-woning

Zie [de appcontrole](controle-app.md) voor de bevindingen vanuit architectuur, bediening en speleconomie. De 3D-download is losgekoppeld van offline installatie. Een fout bij het laden opent via de bestaande 2D-bediening een alternatief. Afgerond werk geeft alleen in de eigen kamer feedback. De betrouwbaarheidscorrecties zijn samengevoegd via [PR #26](https://github.com/michaldewit/samenthuis/pull/26). De [auditafsluiting](voortgang.md#auditafsluiting-en-start-woningontwerp) verwijst naar de toetsing vóór de 2.5D-pilot.

## Proefwoning in het Nederlands diorama

De nieuwe huisroute toont een gesloten casco en een doorsnede met echte kamerkeuze. De donkere vloer en andere afwerking van Modern 2020 staan op hetzelfde casco. Kamer, winkelpreview, voorraad en taakfeedback gebruiken de bestaande gegevens. Spel uitzetten laat echte kamers en de snelle taakroute toegankelijk.

[Het diorama-atelier](diorama-atelier.md) legt het beeldcontract vast. [De voortgang](voortgang.md) houdt de proef, de duurzame grenzen en het eerstvolgende vergelijk bij. De aparte 3D-wereld blijft beschikbaar tot de relevante hoofdstukken en inrichting aantoonbaar gelijkwaardig werken.
