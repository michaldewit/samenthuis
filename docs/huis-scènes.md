# Bouwvormen en illustratielagen

Onderdeel van het [2.5D-ontwerp](huis-2-5d.md). Onderstaande combinaties definiëren de samenstelbare catalogus. Tijdens de keuken-/woonkamerpilot bewijzen we eerst het grid, de zichtbare woningvorm, de DOM-ankers en de laagovergangen.

## Bouwmatrix

Het aanzicht toont de voorkant en rechter zijgevel in één vaste driekwartprojectie. Eén module is een gevelvak. Breedte en aantal zichtbare woonlagen volgen de gekozen woning en de werkelijk geconfigureerde verdiepingen binnen de vormgrenzen. Tel ook mezzanine, zolder en kelder in de configuratie. Een kelder verschijnt in de vloerselector en krijgt geen bovengronds gevelvak. Een zolder kan een kapraam of dakkapel krijgen. Een woning krijgt eerst voordeur/trap waar van toepassing, vervolgens leefruimte en daglichtramen. Twee identieke kamertypes delen hoogstens een vormvariant, elk krijgt een eigen fysieke ID. Badkamer, bijkeuken en interne kamers kunnen aan de achterzijde liggen. Een grotere configuratie kiest automatisch de passende brede variant binnen dezelfde bouwgroep. Bij meer kamers dan zichtvakken blijven de extra kamers achterin of binnen bereikbaar via de verdieping. De bewoners zien bij het instellen welke kamers aan de zichtgevel komen. Per woonlaag zijn maximaal drie voorvakken getekend. Extra formaat is een samenstelling van vakken, geen nieuwe afbeelding per combinatie.

| Bouwvorm | Lagen / zichtvakken per laag | Basissilhouet en entree | Typische kamercombinaties voor beeldproef |
|---|---|---|---|
| Studio / klein appartement | 1 / 1–2 | Eén woningsegment met gedeelde entree in neutrale context; slaaphoek optioneel als aparte functionele ruimte | Gecombineerd wonen/koken + badkamer; afzonderlijke slaapkamer + keuken + woonkamer + bad |
| Gezinsappartement / maisonnette | 1–2 / 2–3 | Brede baksteen- of pleistermodule, gemeenschappelijke trapcontext en optioneel balkon | Woonkamer + keuken + 2 slaapkamers + bad; 3 slaapkamers + hal + werkplek/balkon |
| Bungalow | 1 / 2–3 | Lage brede gevel, plat of laag schilddak, deur op maaiveld | Woonkamer/keuken + 1 slaapkamer + bad; 2–3 slaapkamers + wasruimte/tuin |
| Compact rijtjeshuis | 1–3 / 1–2 | Smal woonvak, buren als rustige context, zadeldak of grachtkap | Leeflaag keuken + woonkamer; boven 1–2 slaapkamers + bad; optionele zolder |
| Gezinsrijtjeshuis | 2–3 / 2–3 | Breder rijprofiel, erker/dakkapel mogelijk | Hal + keuken + woonkamer; boven 2–4 slaapkamers + bad, werkplek of wasruimte |
| Hoekwoning | 1–3 / 2–3 | Eén blinde aansluiting en zichtbare zijgevel, zijraam en tuinpad | Rijprofiel met hoeklicht plus extra hal, bijkeuken of werkruimte |
| Twee-onder-een-kap | 1–3 / 2–3 | Gedeelde nok met rustige buurhelft, eigen deur en optionele oprit | Leeflaag + 2–4 slaapkamers, bad, werkplek/bijkeuken, optionele garage |
| Vrijstaand | 1–3 / 2–3 | Vrijstaande kap, losse erker, erf/tuin gescheiden van entree | Slaapkamer beneden of volledig boven, 2–5 slaapkamers totaal, bad, was, oprit/garage |
| Woonboerderij | 1–2 / 2–3 | Lage langskap en optionele schuurvleugel, erf en houten delen | Leeflaag + opkamer of slaaplaag, 2–5 slaapkamers, bad, bijkeuken en erf |

De living/keuken-combinatie kan één fysieke kamer met twee functionele objectgroepen zijn of twee losse kamers. Ze levert nooit twee afvinkbare exemplaren van één beurt. Illustratievarianten worden gegenereerd uit **basisvorm × stijlset × werkelijke laag- en voorvakken × buitenaccessoires**. De plaatsing gebruikt een deterministische gridresolver op kamerpositie (nooit op titel) en houdt kameridentiteit bij veranderlijke config. De validatie loopt iedere toegestane variant mechanisch door; de visuele atlas toont per bouwvorm de minimum- en maximumconfiguratie en minstens één middenvariant per compatibele stijl, plus de bovenstaande voorbeelden. Pas na de pilot maak je die atlas uit echte composities.

| Bouwvorm | Gracht¹ | Jaren 30 | Landelijk | Scandinavisch | Modern Nederlands |
|---|---|---|---|---|---|
| Studio / klein appartement | trap of klok | raamritme | – | licht hout | brede kozijnen |
| Gezinsappartement | trap of klok | metselwerk | – | hout en pleister | platte kroon |
| Bungalow | – | laag schilddak | zadeldak | hout en pleister | lage platte kap |
| Compact rijtjeshuis | trap of klok | metselwerk | pleister en hout | lichte bekleding | brede kozijnen |
| Gezinsrijtjeshuis | trap of klok | erker | pleister en hout | lichte bekleding | brede kozijnen |
| Hoekwoning | trap of klok | zijerker | pleister en hout | lichte bekleding | hoekkader |
| Twee-onder-een-kap | – | gedeelde nok | metselwerk en hout | lichte bekleding | gedeeld strak volume |
| Vrijstaand | – | vrijstaand schilddak | gemetseld huis | houten gevel | plat of asymmetrisch dak |
| Woonboerderij | – | – | langskap/erf | houten schuurprofiel | herbestemde langskap |

¹ Een trap- en klokgevel wisselen binnen dezelfde compatibele grachtstijl. Behoud bestaande geselecteerde gevelkleur, deurkleur, gordijn, bloemenbak en interieur waar toepasbaar. Bij wisselen naar een onverenigbare bouwvorm laat het voorstel een passend uiterlijk zien. Bewaar eerdere keuze voor terugkeren; gewijzigde vorm en stijl eerst samen bevestigen. De oude gracht-, jaren-30-, modern- en landelijke profielen blijven herkenbaar in de migratie. Het aparte interieurpalet Scandinavisch, botanisch, retro of warm landelijk blijft vrij combineerbaar. Kamers zonder eigen zichtbaar raam delen de gevelachtergrond zonder aanklikbare lege ruimte. Onbenutte straatmodules krijgen neutrale gevelvulling, zonder label, focus of status. Buitenruimte zoals balkon, dakterras, tuin en garage toont bediening uitsluitend als de fysieke voorziening bestaat of de bewoner expliciet een cosmetisch hoofdstuk verkent.

## Stijlbepaling

Het [JSON-stijlcontract](huis-stijl-v1.json) bevat een eerste grid, kleuren, canonieke cyperse kat, ankervoorstellen en genormaliseerde shellmaskers voor de pilot. Het is ontwerpinvoer. Kalibreer posities tegen de werkelijk geschilderde modules voordat de pilot ze gebruikt. Publiceer uiteindelijke artmeta voor iedere geëxporteerde module bij de catalogus.

- Warme Nederlandse prentenboekdiorama's met zachte penseelstructuur, spaarzame inktlijntjes, warme lichtvlakken en koelere zachte schaduwen. Vast verhoogd driekwartaanzicht. Gebruik pilot-grid met diepte-assen op ±30° op het beeldvlak en verticale hoogtelijnen; base light linksboven op circa 40° hoogte. Art en ankers delen dezelfde projectie. Eiken vloer, roompleister, genuanceerde baksteen, terracotta en keramiek. Geen plastic laagpoly-effect, tekst in assets, permanente pointers of grote labels.
- Gebruik de gedeelde referenties als toon en schaal. Woonkamer suggereert een salontafel, boekenkast en een groene sofa als rustig middelpunt. Entree herken je aan mat en kapstok. Werkplek/zolder heeft balken en daklicht. Slaapkamer gebruikt gordijnen, textiel en kast. Badkamer gebruikt vochtbestendige materialen en spiegellicht. Buiten geeft baksteen, gelaagde kap en kleine tuin context. Het venster toont het uitzicht, hetzelfde kozijn en exact de daar geplaatste planten. Referentiebestanden blijven privé. Gebruik originele composities en objecten.
- Eén cyperse tabby waakt of rust op een bij de actieve scène passend anker; dezelfde vacht, schaal en herkenbare contour. Selectie stabiel per context en lokale dag. Bij vensterovergang verschijnt de kat alleen op de plek die bij dezelfde toestand hoort. Geen duplicate kat als decor. Sta stil beeld toe. Dierentaken komen van de bestaande data.
- Gebruik hetzelfde hemelpalet voor gevel en raam. Tijd en seizoenslaag geven daglicht, avondlampen, blad, bloei en terugkerende seizoensdecoratie. Virtueel weer blijft de bestaande bewuste beloningsprojectie op de oorspronkelijke geplande dag. Zon, lichte wolken, sluier, regen en storm zijn rustig herkenbaar. Schoorsteen, bladeren, regen en waterrimpeling zijn optioneel en kort/lokaal geanimeerd. Pauzeer bij tab verborgen of laag buiten beeld, reduced motion gebruikt een stil frame. Geen echte weer-API en geen aan/uitflits.
- Ontwerp warm papier, salie, terra en blauw als omgeving; bediening behoudt huidig blauw, DM Sans en Lucide. Donker thema past UI-contrast aan met aparte beperkte lichtlaag op hetzelfde canvas. Toets leesbare contrasten boven rustige achtergronden, ook zonder beeld.

## Module- en laagcontract

```mermaid
flowchart TD
    L[Actieve layout en voorkeursstijl] --> P[Pure scèneprojectie]
    C[Versiecatalogus: grid en kunst] --> P
    T[Bevestigde taken en bestaande groei] --> P
    I[Plaatsings- en eigendomstoestand] --> P
    W[Amsterdamse licht- en weerspresentatie] --> P
    P --> A[Gestapelde raster- en SVG-lagen]
    P --> H[Geprojecteerde DOM-ankers]
    P --> F[Volledige toegankelijke functielijst]
```

| Laag in oplopende tekenvolgorde | Ontwerpeenheid | Koppeling |
|---|---|---|
| Context / hemel | Straatburen, horizon, lucht, weersachtergrond | Lokaal dagdeel, seizoen en virtueel weer onafhankelijk; neutrale omringende vakken |
| Shell | Baseplaat, vloer, achterwand, gevelprofiel, raam, deurlijst, baksteen, dak | Bouwvorm, lagen, stijl, open/gesloten raam, identiteit per fysieke ruimte |
| Vaste en wisselbare objecten | Werkblad, aanrechtkast, bank, bed, kast, werkplek | Basislevering per actieve kamer; losse decor blijft apart plaatsbaar |
| Toestandswissel | Een volle of ingeruimde vaatwasser, textiel of subtiel bevestigd glansaccent | Afgeleid uit bevestigde beurten van dit object. Eén overlay; bij mismatch kies neutraal. Geen ruwe achterstandstint. |
| Bezit | Pot, plantenstam/blad/groeifase/conditie, decor, meubels | Bestaande inventory IDs en slotcompatibiliteit. Combineer artlagen zonder stijl/conditie-crossproduct. |
| Voorgrond en atmosfeer | Voorwand, maskers, kattenpose, lokaal licht, regen | Schermlaag op basis van art-occlusie; geen geblokkeerde bediening door afbeelding |
| Bediening | Kamerkeuze, objectring, plaatsing en contextpaneel | HTML met focus, echte acties en terugval. Bekende kamer en plek blijven zichtbaar bij missende beelden. |

Versieer illustratiecatalogus los van layout: `stable ID`, soort (shell/object/plant/pot/decor/cat/weather), variant, oorsprong, naam van bronbestand en optioneel lokaal alternatief, aspectratio/native px, vaste projectie-ID, module-afmetingen, genormaliseerde `bounds (0..1)`, `anchor(x,y)`, schaduwcontour/uitloop, occlusiemasker of foreground-order, `z`-groep, unieke slots met compatibiliteit, en gekoppelde dag-/toestandslaag. Alle exportformaten delen dezelfde bounds en transparante rand. Voor een plant bepaalt potvoet het referentiepunt. Objectlaag en interactiepunt hoeven niet exact dezelfde positie te hebben; begrens verschuiving en valideer beide tegen de kamercanvas. Een object-ID is onafhankelijk van de bestandsversie en van een eventueel persoonlijk voorwerp. Gebruik een vaste projectieve mapping van genormaliseerde coördinaten naar DOM, ook bij responsive uitsnijden via `object-fit: contain`. Maak doorlopende camerabeweging van deur naar kamer kort (richtwaarde 250–350 ms) met transform en opacity; na terug blijft de selectie herkenbaar.

Start met 400/800 px WebP voor een kamerpositie en opschaling na capaciteitsmeting. Gebruik lokaal responsief `srcset`, AVIF pas bij bewezen winst met WebP-alternatief, SVG voor eenvoudige losse lagen. Geen bitmap per combinatie van kamer, voorwerp, weer en conditie. Maak assetclassificatie expliciet: kerntaakshell en minimale toegankelijke kamerbediening verplicht; immersief manifest, afbeeldingen en JS/CSS van de scene optioneel voor installatie. Eigen prefix of buildmanifest bepaalt de service-workerklasse. Fout of gebrek aan cache is een geldige toestand. Geopende assets worden opportunistisch per versie gecachet na succesvolle response. Meet leeg profiel, één kamer en totaal verzameld na enkele openingen. Valideer IDs, pad, afmetingen, dubbele slots, plaatsingsregels, maskers en dat alle composities een fallback hebben met bestaande Python/Go CI, zonder artdeclaratie in SQL.
