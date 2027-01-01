# Ons huis in 2.5D

Ontwerp voor SamenThuis op `242391f`. De woning wordt een tweede ingang tot dezelfde huishoudtaken. Een bevestigde beurt verandert de toestand van het gekozen object, voedt de bestaande groeilus en houdt planning, werkelijke inzet en Balans intact. De vier bestemmingen Vandaag, Planning, Boodschappen en Balans blijven de hoofdnavigatie.

Dit ontwerp legt de oorspronkelijke pilotgrenzen vast. Zie [actueel vervolg](voortgang.md#actueel-vervolg) voor de stand van de uitvoering en [de documentatiekaart](documentatie.md) voor bijbehorende besluiten.

## Huidige grenzen en besluit

| Eigenaar | Bestaand contract | Aanpassing |
|---|---|---|
| Huishouden en planning | `db/018_task_room.sql`, `data/ruimtes.json`, `internal/home/task_history.go`: per sjabloon een optioneel kamertype; de beurt bewaart de selectie als momentopname. | Registreer fysieke verdiepingen en kamerinstanties met eigen IDs. Voeg instantie/object toe aan nieuwe momenten en behoud de oude velden voor compatibiliteit. |
| Uitvoering en sync | `internal/home/actions.go`, `api/action.schema.json`, `web/queue.ts`: dezelfde ontvangstbewijzen, beurtrevisie, DB-epoch, per bewoner opslag, SSE-verversing en taakdetails vanuit #37/#38. | Voltooi vanuit beide routes met dezelfde actie. Een huisrevisie is nooit een voorwaarde voor het afronden van een reeds bekende beurt. |
| Groei en bezit | `growth_source`, credits en wachtend herstel schema 17/19; `internal/home/house.go` bewaakt eigendom, revisie, ruil en undo; `data/wereld.json` heeft zeven cosmetische hoofdstukken. | Houd echte ruimtes en cosmetische toegang los. Projecteer echte planten, groeistadium, vitaliteit en bezit op toegestane plekken. |
| Presentatie | `web/src.tsx` laadt `miniature` lui, `roomTasks.tsx` heeft al toegankelijke kamertaken, `miniatureLayout.ts` beschrijft renderankers. | Pilot met geëxporteerde illustratielagen en DOM-besturing. Houd bestaande 2D/Three-routes beschikbaar tot functiepariteit. |

Gestapelde lokale WebP-illustraties en SVG voor slanke lijnen of maskers passen bij de vaste camera. DOM-knoppen volgen de illustratie en behouden focus, semantiek en schaal. CSS transform en opacity volstaan voor de overgang. Canvas komt pas in aanmerking bij een gemeten knelpunt. De pilot voegt geen runtime-afhankelijkheden toe. Verwijder Three.js pas na de volledige vergelijkingsproef en controle op bestaande huiskamers, plaatsing, wisselen, opslag, undo, vensterbank, weer en cosmetische ruimtes.

## Gebruik en terugkeer

```mermaid
flowchart LR
    V[Vandaag] --> D[Taakdetail]
    V --> H[Ons huis]
    H --> R[Verdieping en actieve kamers]
    R --> O[Kamer en object]
    O --> D
    O --> P[Plant inspecteren of verplaatsen]
    D --> A[Dezelfde bestaande actie en ontvangst]
    A --> S[Bevestigde snapshot en SSE]
    S --> V
    S --> O
```

Eerste instelling na de bestaande accountstap, bereikbaar via Beheer → Woning. Kies woningtype, aantal woonlagen en aantallen per kamertype. Toon één ingericht voorstel met kamerbenamingen en bouwvorm. Sla in één bevestiging op, of kies het standaardvoorstel. Aanpassen kan later via Beheer. Geavanceerd behandelt namen, volgorde, verdieping, bewonersassociaties, buitenruimten, voorzieningen, stijl en kleur. Een bewonersassociatie is een navigatiehulp en wijzigt de eigenaar, taakrotatie en bevoegdheden niet. Nieuwe ruimtes activeren geen sjablonen automatisch.

Op Vandaag blijft de snelste handeling één tik op de bestaande afvinkcirkel. Via Ons huis kan de bewoner direct de onthouden kamer kiezen of buiten beginnen, vervolgens optioneel via de woonlaag naar een object. Het geselecteerde object toont één kort paneel met naam, ondersteunde taakacties en servervoorvertoning van druppels waar van toepassing. Een object kan meerdere beurten tonen, gegroepeerd op status. Een rustige plusindicator telt overige objecten met acties, met dezelfde volledige lijst als bedieningsalternatief. De scène geeft op mobiel maximaal vijf rustige aanraakringen voor de gekozen kamer en een toegang tot de complete objecten- en takenlijst. Open dierenzorg blijft ook op Vandaag beschikbaar. Bij veel of overlappende ringen krijgen zorg, huidige keuze en open acties voorrang; overige items blijven bereikbaar via de lijst. Ruimte zonder werk toont een neutrale toestand. Glans of warme lichtvlek volgt een bevestigde afronding in die ruimte. De illustratie doet geen bewering over schoonmaak in de echte woning.

Gebruik een expliciete UI-toestand `street → floor → room → object → task` met terugkeer naar de bron en stabiel objectanker. Onthoud kamer, scroll en focus bij taakdetail, correctie en terug. Esc sluit de huidige laag en gewone terug brengt de gebruiker naar het vorige relevante scherm. Als de vorige ruimte intussen is gearchiveerd, gaat terug naar de actieve kamerlijst, met Niet toegewezen voor open verweesde beurten. Dezelfde lijst werkt zonder art, in donker, met toetsenbord of wanneer Samen Groeien verborgen is. De optionele planten- en beloningsbediening volgt de bestaande instellingen. Minimaal 44×44 CSS px met zichtbare focus; DOM-volgorde volgt de functionele lijst. Gebruik DM Sans, Lucide en het bestaande blauw voor interactie. De straatillustratie is versiering, knoppen hebben gewone Nederlandse actienamen.

## Domein en eigenaarschap

```mermaid
erDiagram
    LAYOUT ||--o{ FLOOR : bevat
    FLOOR ||--o{ ROOM : draagt
    ROOM ||--o{ ROOM_OBJECT : bevat
    ROOM ||--o{ PHYSICAL_SLOT : bevat
    TEMPLATE ||--o| MAPPING : heeft
    ROOM ||--o{ MAPPING : ontvangt
    ROOM_OBJECT o|--o{ MAPPING : groepeert
    TEMPLATE ||--o{ OCCURRENCE : plant
    OCCURRENCE ||--o{ COMPLETION : bevestigt
    COMPLETION ||--o| GROWTH_SOURCE : herleidt
    PHYSICAL_SLOT o|--o| PLACEMENT : ontvangt
    INVENTORY_ITEM ||--o| PLACEMENT : heeft
    ROOM }o--|| SCENE_CATALOGUE : projecteert
```

| Entiteit | Sleutel en geldige overgangen |
|---|---|
| `HouseholdLayout` | Bestaand huishouden met layout-revisie, bouwvorm en gekozen uiterlijk. Voorstel → expliciet bevestigd → gereviseerd. Zelfde huishouden bij verhuizing. |
| `Floor` / `Room` | Niet-semantische, ondoorzichtige IDs server-side; type, naam en volgorde zijn gegevens. Actief → gearchiveerd → opnieuw actief. Verplaatsen naar andere woonlaag, hernoemen of reskin behoudt ID. Nooit hergebruik voor een andere fysieke ruimte. Uiterlijke verdieping/cel worden pas door de renderer gekozen. |
| `RoomObject` | Eén blijvend object ID in één fysieke kamer, met soort uit de [objectcatalogus](huis-objectcatalogus.md) of expliciet eigen label. Object staat los van sjabloon en koopvoorraad. De vorm of het kunstanker kan wisselen. |
| `TaskObjectMapping` | Op sjabloon één primaire bevestigde kamer en eventueel één object daarin; een neutrale kamer zonder object of een geheel ongebonden sjabloon is geldig. Een koppeling mag expliciet worden vervangen voor toekomstig geplande beurten. Suggesties zijn browserdata en veranderen het model pas bij bevestigen. |
| `Occurrence` | Bestaande ID. Bewaar geregistreerde kamer- en object-ID en labels op het planmoment naast oude data. Open loskoppelen of opnieuw koppelen is expliciet, met eigen revisie; oude voltooiingsfeiten blijven staan. |
| `PhysicalSlot` / `Placement` | Permanente plek-ID per kamer, compatibiliteit en bezetting via huidige plaatsingsregels. Slotsoort en objectanker zijn apart. Bestaande slot-IDs blijven geldige aliassen tijdens overgang. Bezet/verwisseld/opgeslagen/ongedaan via bestaande autorisatie en revisiecontrole. |
| `SceneCatalogue` / `SceneProjection` | Versioneerde lokale artdefinities, genormaliseerde projectie en ankers. Pure afleiding van bevestigde layout, zichtbare items, sessievoorkeuren, tijd en weer. De scène legt geen taak, groei, besteding of bezit vast. |

### API en gebeurtenissen

Voeg aan de bestaande snapshot een optioneel versieveld en compacte actieve kamertopologie toe. Lever de scene-manifestdata statisch met de app. Kamernaam en koppeling komen uit de bestaande SQLite-laag, met revisie en epoch bij de snapshot; referenties naar gearchiveerde ruimtes blijven oplosbaar voor geschiedenis. Stel eerst via de pilot vast of aparte paginering van grotere layoutgegevens nodig is.

Voor bewerken zijn getypeerde commandovormen voorzien voor voorstel bevestigen, kamer toevoegen/bewerken/verplaatsen/archiveren/reactiveren en sjabloon/losse open beurt koppelen. Gebruik dezelfde `POST /api/v1/actions` met specifieke JSON-schemavarianten en bewaakte layout-/entiteitversies, geen generieke velden met dubbele betekenis. Verouderde wijzigingen krijgen een begrijpelijke 409 en een verse projectie. Ongewijzigde idempotency sleutels, actorvalidatie, epoch en gedeelde queue zijn de bron. Pilot mag layoutwijzigingen online bevestigen; afvinken, heropenen en bestaande plaatsingen behouden hun huidige offline contract.

```mermaid
sequenceDiagram
    participant T as TaskDetail
    participant Q as Lokale queue
    participant G as Go Apply / SQLite
    participant B as Andere bewoner
    T->>Q: done, bestaande beurt-ID + versie
    Q->>Q: Duurzaam opslaan
    Q->>G: Verzend of herhaal identiek verzoek
    G->>G: Afronding, inzet, vaste groeibron, ontvangst in transactie
    G-->>Q: Zelfde receipt bij replay
    G-->>B: Revisie via SSE
    B->>G: Snapshot
    Note over T,B: Alleen bevestigde gegevens geven objectfeedback en groei
```

Bij een netwerkonderbreking blijft het object in de laatst bevestigde staat met bestaande wachtrijindicatie waar nodig. Undo neemt het bevestigde signaal terug en gebruikt dezelfde reconciliatie als Vandaag. Bestaande beschermde afwezigheids-, vitaliteits- en archiefregels, limieten, vaste beloningsbron, prijzen, minuten, mentale belasting, eigenaarschap en seizoensterugkeer blijven leidend.

### Migratie en herstel

1. Upgrade schema 19 additief. Seed één deterministische instantie per bestaand semantisch kamertype plus alias van elk bestaand placement-slot. Gebruik de bestaande huisinstellingen voor het visuele standaardvoorstel. De initiële layout draagt de huidige bekende kamers en buitenruimtes over, ook als de gekozen bouwvorm niet al die ruimtes op de zichtgevel toont.
2. Bewaar `task.room` en historische `snapshot.room`. Zet bestaande expliciete mappings om via unieke alias. Behartig oude dubbele T47-weergave uitsluitend als leescompatibiliteit zolang er nog geen primaire keuze is; het kaartje toont desgewenst een verwijzing naar dezelfde beurt. Een bevestigde primaire bestemming bepaalt toekomstige nieuwe beurten. Historie, bestaande afrondingen en gegroeide bronnen worden niet herschreven.
3. Bestaande IDs voor fysieke en cosmetische slots blijven bekend en bezet. Een oud item behoudt zijn positie of krijgt een alias naar de nieuwe fysieke plek met precies één bezetting. Bestaande afwijkende combinaties blijven zichtbaar en exact undo blijft geldig. Valideer beide kanten bij nieuwe ruil. Een gearchiveerde kamer houdt de historische slotdefinitie; inventaris uit die kamer wordt als bereikbaar in Opslag getoond, met expliciete herplaatsing. Ongedaan maken/reactiveren controleert actuele bezetting en versies.
4. Een open beurt van een gearchiveerde kamer verschijnt in Niet toegewezen. Een offline bevestiging gebruikt nog dezelfde beurt-ID en versie en blijft geldig zolang de beurt zelf niet is veranderd. Geen stille herverdeling naar een tweede slaapkamer, ook niet op naam. Een nieuwe expliciete open-beurtkoppeling wijzigt de beurtrevisie, zodat een echt conflict behandeld wordt zoals elders. Historie toont oude kamernaam waar die vastligt.
5. Bewaar database en schema vóór upgrade. Laat de release-manifestcontrole, rollbackgrenzen, herstelde epoch en CLI-back-up nieuwe layout-, alias- en plaatsingsgegevens toetsen. Gebruik bestaande veilige terugrol naar gevalideerde schema/backup; geen downgrade die nieuwe gegevens onder een oud binair formaat probeert te lezen.

## Pilot en acceptatie

Begin met één geconfigureerd compact rijtjeshuis met keuken en woonkamer. Eén vaatwasser deelt T01 en T21. De woonkamer toont een taakobject en een plant op de echte vensterplek. Ook een ongebruikte gevelcel en lege actieve kamer worden getest. Deze pilot moet een echte beurt afronden, druppels laten boeken en na groei een plant via bestaande inventaris/plaatsing in de kamer laten zien. Begin de productie van de overige kunst pas nadat beide toegangsroutes en deze reis zijn aangetoond.

| Proef | Bewijs en grens |
|---|---|
| Identiteit | Upgrade een schema-19-back-up met bezette slots, custom template en T47. Maak twee slaapkamers met dezelfde soort en verschillende IDs, posities en kamerslots. Hernoem, herschik en reskin; historiek, voorraad, eigendom, pot en groeisaldo blijven gelijk. Inactieve gevelcel verschijnt nergens als actie of toegankelijkheidsknoop. |
| Concurrent en offline | Twee bewoners openen hetzelfde object en ronden dezelfde beurt af. Eén bron, ontvangst bij replay, één groei- en tijdimpact en SSE naar het andere toestel. Archiveer slaapkamer A terwijl de ander een actie bewaart. Heropen offline en sync, verifieer geschiedenis, Niet toegewezen en gearchiveerde spullen via Opslag. Undo en herstel na backup leveren geen tweede druppels of herverdeling naar B. |
| Gewone routes en opt-out | Vanaf Vandaag en vanuit kamer/object hetzelfde taakdetail, incl. afvinkcirkel, overname, uitstel, correctie, undo, zorg en focusherstel. Test afwezigheid, accountswitch, herstel-epoch en verborgen Groei. Plantbewerking gebruikt echte plaatsing, voorwaarden, wisseling, opslag en één gezamenlijke staat. |
| Beeld en toegankelijkheid | Echte 360/400/900/1280 captures van buiten, kamer, object, venster, plaatsing en foutterugval met synthetische bewoners. Vergelijk bij lange Nederlandse namen, donker, reduced motion, focusvolgorde, Esc, keyboard en touch. Toets licht, schaal, occlusie en uitgegrijsde gebouwvulling. |
| Appschil en snelheid | Met leeg cacheprofiel geef alle optionele scènebeelden en hun chunks 503. Installeren, aanmelden, offline heropenen en later afvinken blijft mogelijk. De terugval behoudt taken, plaatsing en navigatie. Meet koude taskroute p50/p95, bytes appschil, eerste kamer p50/p95 en cachegebruik onder gelijkwaardige fixture/throttle. Baseline hoofd-JS 107,36 kB gzip; budget voor de pilot ≤ +5 kB gzip, nul optionele artbytes op koude taakroute, eerste kamerscène ≤ 250 kB gecomprimeerde art bij 400 CSS px op 2×. Vergelijk herhaalde metingen met dezelfde server en deviceprofiel; gerapporteerde fysieke resultaten apart. |
| Releases en regressie | Go race/vet, catalogusvalidatie, volledige groeisimulaties en SQLite-backup/restore/rollback. Gedekte mobiele Chromium/WebKit, systeemsimulatie Android/iOS, Trivy en gecombineerde vereiste gate op de uiteindelijke tree. Installatie vanaf beginscherm, OS-push, opslagverlies en werkelijk gebruik in de proefweek blijven afzonderlijk fysiek bewijs. |

### Uitvoervolgorde

1. Pilot contracten en echte takenroute in twee ruimtes, inclusief migratieproef met tweelingkamers. Bevries scene-grid en plaatsingscontract na de pilot.
2. Originele buitensets volgens de [bouw- en kunstmatrix](huis-scènes.md), dan kamers in gebruiksvolgorde. Valideer een representatieve stijl met werkelijk verschillende configuraties vóór afgeleide varianten.
3. Breng alle cosmetische hoofdstukken, uiterlijk, decorpreview, weer, venster, buiten en collectie naar dezelfde laaggrammatica. Meet en toets bestaande functies per renderer. Behoud fallback en geschiedenis.
4. Vergelijk de oude en nieuwe renderer, voltooi mobiele gates en verwijder alleen aantoonbaar overbodige code of assets. Stijlreferenties blijven privé en worden nooit gebundeld.
