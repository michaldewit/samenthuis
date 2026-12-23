# Samen Groeien

De [oorspronkelijke specificatie](samen-groeien-specificatie.md) bevat alle zes fasen. De gebruiker heeft alle fasen aangevraagd. De startbasis is main op 9e8b1f8.

## Fase 1 · Onze vensterbank

Schema 5 voegt bevestigde groeibronnen, tegoeden, planten en afzonderlijke stekjes/potten toe. Ontvangstbewijs, afvinken en groei delen de SQLite-transactie. Uitstel, boodschappen, checklist en Balans schrijven geen groeipunten. Gewone en mentale taken gebruiken dezelfde geplande minuten. Expliciet gedeelde inspanning verdeelt één bedrag. Alleen extra, zelfstandige beurten van hetzelfde sjabloon op dezelfde dag tellen na de eerste minder zwaar. Afwezigheid telt per Amsterdamse kalenderdag. Oude afrondingen krijgen geen beloning. Een eenmaal verdiend stekje blijft, ook na correctie, en een volgende cyclus begint bij de volgende vaste grens.

De vensterbank volgt het bestaande straatbeeld en gebruikt de instellingen van de actieve bewoner. De eerste versie houdt het bij directe feedback en groei. Referentie voor dit mechanisme is [Nipto](https://nipto.app/nl).

Herstel van schema 3, 4 en 5 gebruikt de bestaande kopieprocedure. Een downgrade vereist de volledige eerdere datamap en image. Bewaar de versie vóór de migratie.

De Go-tests dekken replay, gedeelde inspanning, afwezigheid, undo, overloop, stekjes, oude databases en backup/herstel. De mobiele checks oefenen afvinken, groei via twee sessies, wachten op bevestiging, naamgeving en individueel verbergen.

## Volgend controlepunt

Voer de mobiele proef en volledige PR-poort uit voor fase 1 en leg de schermen vast. Bouw vervolgens de wasbonus, bloemen en weekoverzichten op de bevestigde bronnen. Gebruik daarvoor schema 6 en een nieuwe PR boven fase 1.

## Fase 2 · Samen Groeien

Schema 6 voegt de bloemenhistorie en weekstekjes toe. De bonus voor een geldige wasketen is 10 gedeelde groei-eenheden. De projectie wordt na bevestiging en correctie opnieuw bepaald. Een weekstekje ontstaat op zijn vroegst zondag 18.00 uur. Alle werkelijk aangemaakte en toegewezen, niet afgezegde beurten in de week moeten klaar zijn. Dagen met afwezigheid van beide bewoners tellen buiten de voorwaarde. De recaps volgen de laatste twaalf weken. Tijd en namen komen van de server. Bloemen kosten geen saldo. Een bevestigde taak of overname biedt een bedankje en de vensterbank biedt een losse bloem.

Go-proeven gebruiken een echte wasketen, één of twee uitvoerders, undo en herbevestiging, bloemenreplay en een week over de jaargrens. Fase 2 moet de eigen volledige PR-controle nog afronden.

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

Zie [gegevensmodel en herstel](samen-groeien-architectuur.md). De volgende stap is verificatie van de actuele zes PR-hoofden en de schermvoorbeelden. Geen migratie wordt toegepast buiten een synthetische database.
