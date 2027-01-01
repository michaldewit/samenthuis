# Compacte proefwoning – herbeoordeling

De nieuwe schermbeelden komen uit de Go-app met Chromium op broncommit `bd8218a3242244452283ddf377933e8c6471500a`. De eerdere beelden komen uit de afgewezen kandidaat `d57ba29` en zijn naast de nieuwe beelden beschikbaar op dezelfde viewportbreedte.

| Scène | Eerder | Nu |
| --- | --- | --- |
| Gesloten 360 px | [Beeld](../compact-casco-calibratie/casco-buiten-360.webp) | [360](casco-buiten-360.webp), [400](casco-buiten-400.webp), [900](casco-buiten-900.webp) |
| Open, traditioneel 360 px | [Beeld](../compact-casco-calibratie/casco-open-origineel-360.webp) | [360](casco-open-origineel-360.webp) |
| Open, modern 900 px | [Beeld](../compact-casco-calibratie/casco-open-modern-900.webp) | [400](casco-open-modern-400.webp), [900](casco-open-modern-900.webp) |
| Volledige doorsnede met bovenhal 400 px | [Beeld](../compact-casco-calibratie/casco-bovenlaag-actief-400.webp) | [360](casco-bovenlaag-actief-360.webp), [400](casco-bovenlaag-actief-400.webp), [900](casco-bovenlaag-actief-900.webp) |
| Bovenlaag met hal 400 px | [Beeld](../compact-casco-calibratie/hele-verdieping-hal-400.webp) | [360](hele-verdieping-1-360.webp), [400](hele-verdieping-hal-400.webp) |
| Begane grond | | [360](hele-begane-grond-360.webp), [900](hele-begane-grond-900.webp) |
| Hal 400 px | [Beeld](../compact-casco-calibratie/casco-hal-400.webp) | [400](casco-hal-400.webp) |
| Keuken 400 px | [Beeld](../compact-casco-calibratie/casco-keuken-modern-400.webp) | [400](casco-keuken-modern-400.webp), [900](casco-keuken-modern-900.webp) |
| Slaapkamer | | [360](casco-slaapkamer-360.webp) |

De oude afbeeldingen zijn beschikbaar voor de scènes in de middelste kolom. De andere breedtes zijn aanvullende nieuwe controlebeelden. De gesloten 480- en 880-pixelbron en beide camera-JSON-bestanden zijn bytegelijk aan de eerdere kandidaat.

## Beeldbeoordeling

De open plaat toont het keukenblok achter de lage borstwering. De eerste dakbaai en het kapspant geven de voorste helling een leesbare doorsnede. De verdiepingsrand toont de uiteinden van de vloerbalken. Bij een aanwezige bovenhal zijn beide trapvluchten en het bordes zichtbaar. De witte driehoek in de hal is weg en de slaapkamer toont de volledige wanden en vloer in haar eigen detailprojectie. De bovenkamers tonen hun houten vloer ook bij de moderne woonstijl, zodat de oude donkere overlay de kast en trap niet afdekt. De moderne vloer blijft op de gemaskeerde benedenplaten.

Op 900 px blijft het rechterdeel van de kap in deze kijkrichting sterk verkort. De brede, vlakke bovenwand en de sobere kamerafwerking geven nog minder diepte en woonkarakter dan de referentierichting. De volgende schilderlaag kan het bestaande 32°-raster gebruiken: maak afzonderlijke transparante verfplaten voor het behouden dakvak en kapspant, de gezaagde balkkoppen, de verre wand en de lage borstwering. Gebruik dezelfde materiaal- en lichtbehandeling in de twee 43°-kamerplaten. De vloer- en dakmaten, trapcontactpunten en echte ankers dienen als registratiepunten.

De originele Library-bestanden konden in deze ronde niet rechtstreeks worden vergeleken. De PR blijft concept tot onafhankelijke visuele beoordeling.
