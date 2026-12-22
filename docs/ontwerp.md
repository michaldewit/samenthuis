# Een rustige werkdag voor twee

De [officiële schermen van OpenTodo Family](https://github.com/OpenTodoApp/OpenTodoFamily/blob/main/docs/images/phones-light.webp) tonen een datum, compacte witte lijsten op een zachte achtergrond, ronde afvinkknoppen en vaste navigatie. De [familie-app](https://open-todo.app/get/family/) organiseert een breed huishouden rond persoonlijke en vrije klussen, privé- en gedeelde lijsten, winkelgangen, recepten, kamers en een keukenweergave. De demo gaf HTTP 403 in de ontwikkelomgeving. De vergelijking berust op de gepubliceerde beelden en beschrijving.

SamenThuis ondersteunt twee mensen. Beiden mogen helpen. De dag toont ook open zorg en uitgesteld werk. Een filter mag zorg nooit verbergen. De gedeelde boodschappenlijst ondersteunt herhalen. Planning beheert herhaling, volgorde en tijdelijke vervanging. Samen toont per persoon de drie soorten tijd zonder rang of oordeel. De historie bewaart herstel en correcties. Een tablet krijgt dezelfde bediening met een zijbalk. Maaltijden, privélijsten en kamermodellen zouden nieuwe gegevens en toegangsregels vragen en vallen buiten deze aanpassing.

## Keuze

Beide apps gebruiken React, Go en SQLite. Een tweede dienst zou sessies en synchronisatie verdubbelen. De referentie heeft een AGPL-3.0-licentie. Alle componenten, pictogrammen en stijlen hier zijn zelfstandig gemaakt. Een volledige componentbibliotheek zoals Material UI voegt een eigen thema en bundel toe. Een headless bibliotheek is vooral nuttig bij complexe interacties zoals comboboxen. Hier voldoen native knoppen, details en formulieren. De bestaande React- en TypeScript-build blijft offline werken zonder externe fonts of extra pakketten.

## Patronen

- Gebruik Dock en Heading uit web/ui.tsx. Eén actieve bestemming met aria-current en focus op de kop. Houd formulierinvoer vast bij wisselen. Laat wachtrij, opslagfouten en sessiestatus boven de schermen beschikbaar.
- Gebruik de variabelen van web/style.css. Paper en card scheiden groepen, ink en soft geven teksthiërarchie, green en mint markeren acties, peach geeft het huis kleur. Basisafstand 8 px, groepsradius 18 px, bedieningshoogte 46 px. Vanaf 760 px staat de navigatie links. Geen beweging of extern thema nodig.
- Geef de ronde knop een naam met de taak of het product. Zet uitzonderingen onder Opties. Gebruik WeekPreview voor de lokale datums en tijden. Houd bevestigde gegevens en wachtende acties uit elkaar. Vermijd schuldtaal, scores en kleur als enige aanwijzing.
- Controleer met PROJECT=android bash tests/server.sh acceptance en PROJECT=iphone bash tests/server.sh acceptance na de webbuild en browserinstallatie. Test Enter, zichtbare focus, 360/400/900 px, lange titels en de laatste knop boven de navigatie. Controleer het werkelijke gedrag van hulptechnologie op het doelapparaat afzonderlijk.
