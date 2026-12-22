# Besluiten en acceptatie
Het bouwplan §13 bepaalt de volgorde. Eén proces beheert SQLite en levert dezelfde
webversie aan beide telefoons. Bewaar afgeleide bestanden buiten Git.
- ST-01 aanwezig. Werkwijzen toegevoegd en bestaande modelproef en uitrolsimulatie lokaal uitgevoerd.
- 0.1 ST-02–04 lokaal getest met twee HTTP-sessies, SSE, replay, gelijktijdige afronding en rollback. SQLite via ncruces/go-sqlite3 wegens onbereikbare modernc-download. Go blijft zonder CGO bouwen. Het interne actieformaat in internal/home/actions.go wijkt af van het ontwerp in api. Apparaatproef open.
- 0.2 ST-05 kalenderregels, klokwissels, herhaalde planner, tijdelijke overdracht en herstel getest. Vaste tijdvakken 08/18 uur. Geen instelbare klok of vooruitblik. Afwezigheid volgt bij 0.4.
- 0.3 ST-06–07 Chromium 360px met afgesloten tab, offline heropening, replay en uitloggen geslaagd. Go-test weigert oude aankoop en afwijkende hoeveelheid. Echte telefoons, opslagweigering en meer tabbladen nog te toetsen.
- 0.4 ST-08–09 dubbele import, twee ketens, 40/70 minuten en offline Chromium opnieuw getest. Titel, tijd, inspanning en activatie zijn bewerkbaar. Nog geen roostereditor, correcties na vervolgbeurt of volledige afwezigheidskalender.
- 0.5 ST-10–11 gesimuleerde Push, herstel in lege map, oude epoch en gesimuleerde uitrol getest. Zie beheer.md. Configuratie en 16 uitkomsten van de PR-controle getest. Geen live Renovate-schrijfactie, echte push, hostwijziging of publicatie.
- ST-12 open voor beide telefoons en de proefweek. Houd RELEASE_ENABLED uit.
- Nacontrole 0.5 met tijdelijke server. De HTTP-proef test SSE en de beheer-CLI. De Chromium-proef heropent twee offline acties, koopt een product, voegt het opnieuw toe en wisselt van account. Go-tests controleren cookie, Origin, CSRF, afwezigheid en gemiste zorg.
- Vervolg ST-05. Roosterwijzigingen vanaf morgen met maximaal vier tijden, één geplande wijziging per taak en zeven dagen indicatieve vooruitblik. TestDatedCare en TestSlotClock bewaken open zorg en beide klokwissels.
- ST-05 afwezigheid. Beide personen zien de kalender, met wijzigen of intrekken voor de eigenaar. TestCalendarChanges controleert overlap, gelijktijdige afwezigheid en verouderde wijzigingen.
- ST-09. Historie toont bij een vervolgbeurt de eerdere boekingen en laat alleen de minuten vervangen. TestChainCorrection toetst herhaling, versieconflicten en behoud van alle stappen.
- ST-04. Het ingebedde actieschema vervangt het eerdere ontwerp. De HTTP-proef verstuurt api/voorbeeld.json, weigert drie ongeldige varianten en vergelijkt herhaalde ontvangstbewijzen.
