# Samen Groeien · gegevens en beloningen

SamenThuis blijft één Go-proces met SQLite, de ingebedde React-app en een bestaande offline wachtrij. De server gebruikt de bestaande bevestigde taak, niet het tijdstip van een schermafbeelding of een clientteller. Alle schrijfwijzigingen behalve foto's lopen via het bestaande epoch-, versie- en ontvangstbewijscontract. Foto's gebruiken hetzelfde sessie- en CSRF-beleid plus de versie van de plant. Iedere wijziging verhoogt het huishoudelijke revisienummer.

```mermaid
erDiagram
    MEMBER ||--o{ COMPLETION : uitvoerder
    OCCURRENCE ||--o{ COMPLETION : geschiedenis
    COMPLETION ||--o{ EFFORT : verdeling
    COMPLETION ||--o| GROWTH_SOURCE : schatting_en_dag
    PLANT ||--o{ GROWTH_CREDIT : begunstigde
    PLANT ||--o{ CUTTING : vaste_cyclus
    CUTTING ||--o| PLACEMENT : pot
    PLANT ||--o{ SPECIMEN : kweker
    PLANT ||--o{ SPECIES_UNLOCK : mijlpaal
    PLANT ||--o{ REDEMPTION : portemonnee
    REDEMPTION ||--o{ REDEMPTION_EVENT : historie
    GARDEN_PROJECT ||--|{ PROJECT_OCCURRENCE : bestaande_beurten
    OCCURRENCE ||--o| PROJECT_OCCURRENCE : bron
    MEMBER ||--o{ FLOWER : stuurde
```

```mermaid
flowchart LR
    Tap["Taak afvinken"] --> Queue["Lokale wachtrij"]
    Queue --> Commit["Server bevestigt en schrijft de groeibron"]
    Commit --> Drop["Persoonlijke druppels"]
    Commit --> Team["Gedeelde zon of wasblad"]
    Drop --> Cutting["Stekje per 100"]
    Team --> Cutting
    Drop --> Seed["Persoonlijke zaden per 20"]
    Team --> Shared["Zonnedagen en succesvolle weken"]
    Seed --> Decor["Decoratie en persoonlijke beloning"]
    Shared --> Joint["Gedeelde beloning na akkoord"]
    Decor --> House["Plaatsing in huis en tuin"]
    Commit --> Project["Project met bestaande taken"]
    Project --> House
    Commit --> Recap["Week, jaar en herinneringen"]
```

## Bewaren en herstellen

Schema 5 t/m 10 zijn opvolgende additieve migraties. De kopie- en herstelprocedure accepteert schema 3 t/m 10. Herstel ververst de epoch en verwijdert sessies en pushabonnementen. De release controleert het bronbereik en gebruikt een getekend manifest. De updater bewaart een volledige datamap en de vorige digest. Bij terugkeer moet die combinatie intact zijn. Een oude binary weigert de nieuwere database via readiness. Foto's staan in SQLite zodat één integriteitsgecontroleerde kopie ook foto's bevat. Na verwijderen kunnen oudere fysieke kopieën de foto nog bevatten.

Afvinken, correctie en projecttoekenning committen samen met het bestaande ontvangstbewijs. Plaatsingen gebruiken één gezamenlijke versie en elke bestemming bevat hoogstens één item. Een correctie herstelt actief groeitegoed. Reeds verdiende kunst, stekjes, projectdecor en uitgevoerde beloningen blijven in de historie. Bij een tekort vult toekomstig tegoed eerst het verschil aan. Balans leest alleen de bestaande domeingegevens.

## Aannames en grenzen

- De week beoordeelt daadwerkelijk aangemaakte, toegewezen beurten die meetellen na afwezigheid en goedgekeurde wijzigingen. Het venster toont de afgelopen twaalf weekrecaps. Oudere jaren hebben eigen jaartotalen en een tijdlijn.
- De jubileumdatum komt van het vroegste duurzaam bekende groeimoment of de collectiemigratie in een leeg huishouden. Een begin op 29 februari viert in een niet-schrikkeljaar op 1 maart.
- Persoonlijk verbergen geldt voor de actieve sessie. Het uiterlijk per seizoen is een gedeelde huisinstelling. Actuele beelden en geauthenticeerde foto's gebruiken de bestaande privéverbinding.
- Het plantenboek en de winkel hebben lokale bedragen en voorbeelden. Historie bewaart de oorspronkelijke prijs. Het gedrag bij betaald reserveren blijft online.
- De geautomatiseerde apparaatproeven gebruiken Chromium, WebKit, Android Emulator en iOS Simulator. Fysieke OS-meldingen, werkelijk geheugengebruik bij druk op mobiele apparaten en Proxmox vereisen afzonderlijke praktijkproeven.

Schema 11 voegt alleen voorkeuren voor plantconditie en de kat toe. Conditie wordt afgeleid uit dezelfde bevestigde beurten en afrondingen. De kat leest bestaande gebeurtenissen. Er is geen apart tegoed, geen nieuw achtergrondproces en geen afsterftransactie. Zie [het 2.0-controlepunt](samen-groeien.md#samen-groeien-20).
