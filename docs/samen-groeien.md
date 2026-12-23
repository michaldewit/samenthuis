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
