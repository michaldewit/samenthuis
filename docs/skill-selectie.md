# SamenThuis — skillselectie voor de architectuurverbetering

29 december 2026 · Aanvulling op [featuremap en kritiek](feature-map.md). **Onderzoek en voorstel, geen installatie.** Gecontroleerd in de oorspronkelijke repositories; de bronlinks zijn vastgezet op de daadwerkelijk opgehaalde commits. De bronbestanden zijn beoordeeld op relevantie en opvallende risico's, niet als volledige supply-chain audit. Externe instructies zijn referentiemateriaal, geen toestemming voor uitvoering of gegevensdeling.

## Besluitvoorstel

Geen volledig nieuw agentframework installeren. Het echte product moet klein blijven en de bestaande vijf repositoryskills, bouwomgeving en workflows moeten bruikbaar blijven. De hoogste waarde zit in zes korte projectgerichte skills die terugvallen op hetzelfde domeinmodel, dezelfde featurekaart en bestaande tests. Algemene ideeën van de onderstaande externe skills kunnen we selectief toepassen; geen scripts, package-installers, plugins, automatische hooks of live updates zonder aparte beoordeling en toestemming. Dit voorkomt dat de context opnieuw voller wordt met concurrerende werkwijzen.

## Gecontroleerde bronnen en selectie

| Prioriteit | Bron / skill | Toepassing in SamenThuis | Advies / beperking |
|---|---|---|---|
| P1 | [Matt Pocock — domain-modeling](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/domain-modeling/SKILL.md) | Begrippen, entiteiten, eigenaar, statussen en ADR. Voorbeeld: taak, beurt, afronding, effort, geplande/werkelijke uitvoerder; actief/bezit/ontgrendeld/plaatsing. | Sterkste match met de klacht over ontbrekend functioneel model. Eén kleine begrippenlijst; het bestaande architectuurdocument en featuremap blijven leidend. |
| P1 | [Matt Pocock — codebase-design](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/codebase-design/SKILL.md) + [improve-codebase-architecture](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/improve-codebase-architecture/SKILL.md) | Koppel bewijs aan moduleverantwoordelijkheid, vereenvoudig contracten, expliciete testgrenzen, analyseer wijzigingshotspots. A02/A03/A04/A05/A06. | Goede architectuurdiscipline. Geen microservices, geen verplichte meervoudige agenten, geen externe CDN HTML-report; de bestaande Markdown/Mermaid-kaart volstaat. |
| P1 | [Matt Pocock — wayfinder](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/wayfinder/SKILL.md) | Breng afhankelijkheden tussen ontwerpbeslissingen en implementatiewerk in kaart; eerst blocker oplossen, dan pas opvolgende fase. | Gebruik concept van decision graph, niet volledige ticket-/interviewframework. Featuremap beschrijft product; decision graph beschrijft werkvolgorde. Bestaande roadmap blijft de enige voortgangsbron. |
| P1 | [Matt Pocock — tdd](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/tdd/SKILL.md) + [diagnosing-bugs](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/diagnosing-bugs/SKILL.md) | Fout aantoonbaar reproduceren, exacte hypothese, één wijziging, echte regressietest via publiek gedrag; minimaliseren van unstable tests. Ook bruikbaar voor Nightfall. | Adapteer naar bestaande Go, SQLite, controlled clocks en Playwright. Waar gebruiker al autoriseert, geen herhaalde goedkeuringsvraag per test; geen blind nieuwe tests en mock-architectuur. |
| P1 | [Vercel — web-design-guidelines](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines/SKILL.md) | Review UI-code op toegankelijkheid, visuele consistentie en bediening; bevindingen met file/line. Combineer met [W3C cognitieve toegankelijkheid](https://www.w3.org/TR/coga-usable/) en [focus](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o5-user-focus/) voor een minder belastende interface. | Sterke basis voor mobiel. Geen generieke restyle; behoud Nederlands, DM Sans, bestaande kleuren en vier tabs. Aanvullende cognitieve guidance is geen vervanging van WCAG. |
| P1 | [Vercel — composition-patterns](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/composition-patterns/SKILL.md) + [react-best-practices](https://github.com/vercel-labs/agent-skills/blob/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices/SKILL.md) | Eén gedeeld TaskDetail, compositie zonder veel booleans; meet renderkosten en laadgedrag, schermstate en afgeleide state. Toepassen op 1.939-regelige App. | Gebruik uitsluitend relevante React/Vite-regels. Next.js, server components, Vercel deployments, nieuwe runtime-dependencies vallen af. |
| P1 | [Sascha Becker — game-design](https://github.com/saschb2b/skills/blob/f4dfa32f2635c3caaa3ef30b07bcf6a306696b97/skills/productivity/game-design/SKILL.md) | Spelloop, MDA (regels → gedrag → ervaring), economie, dominante strategieën, inventory en leesbare feedback. Toets iedere mechanic aan echte huishoudelijke bijdragen en 365-dagensimulatie. | Selectieve game-designreferentie, geen Godot, quests, loot, dagelijkse straf, monetisatie, nieuwe currency of conceptbundle. Nederlandse huishoudregels en toegankelijkheid hebben voorrang. Groot bronbestand, daarom géén standaardcontext. |
| P2 | [OpenAI — Playwright](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/playwright/SKILL.md) + [Playwright best practices](https://playwright.dev/docs/best-practices) | Werkelijke navigatie, interactie en screenshots, isolatie van twee bewonerscontexten. | SamenThuis heeft Playwright reeds; geen extra browser CLI of dependency nodig als bestaande scripts volstaan. [playwright-interactive](https://github.com/openai/skills/blob/49f948faa9258a0c61caceaf225e179651397431/skills/.curated/playwright-interactive/SKILL.md) bevat verzoek sandbox uit te zetten en is daarom geen geschikte drop-in. |
| P1 beveiliging | [OpenAI Codex Security — check-skills](https://github.com/openai/codex-security/blob/4d94a682fa8ca001a28f2b342e2a9834b2ab9ecf/plugins/codex-security/skills/check-skills/SKILL.md), [security-diff-scan](https://github.com/openai/codex-security/blob/4d94a682fa8ca001a28f2b342e2a9834b2ab9ecf/plugins/codex-security/skills/security-diff-scan/SKILL.md), [assess-patch-risk](https://github.com/openai/codex-security/blob/4d94a682fa8ca001a28f2b342e2a9834b2ab9ecf/plugins/codex-security/skills/assess-patch-risk/SKILL.md) | Vooraf inspecteren van skillbundels; wijzigingsrisico's, auth/CSRF, SQLite-atomiciteit, lokale cache, sync/privacy, supply chain en tests. | Methodiek gebruiken; plugin-scan met bijbehorende runtime is optioneel en vereist passende toestemming. Geen vervanging van bestaande Trivy en release-gates. |
| Referentie | [Matt Pocock — retro](https://github.com/mattpocock/skills/blob/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/retro/SKILL.md) | Na een afgeronde wijziging: welke afspraak of test had een fout eerder tegengehouden? Leg verbetering duurzaam vast. | Beperk tot concrete lessen; geen automatische brede configuratiewijzigingen of nieuwe regels na ieder incident. |

Licentie: Matt Pocock en Sascha Becker hebben MIT-licentie in de geverifieerde root; Vercel React/composition declareren MIT in de skill; Codex Security root Apache-2.0. Controleer exact per skill/bundel de licentie en attribution vóór letterlijk overnemen. Voor Web Design Guidelines en individuele OpenAI-skills geen algemene rootlicentie veronderstellen. Bij referentiegebruik schrijf eigen projectspecifieke instructies.

Overwogen maar niet aangeraden nu: [GitHub Spec Kit](https://github.com/github/spec-kit/blob/main/docs/reference/agentic-sdd.md). De scheiding specificatie → ontwerp → werkplan → acceptatie is nuttig, maar installatie van een compleet tweede scaffolding-/workflowstelsel creëert concurrentie met AGENTS.md, feature-map.md en bestaande roadmap. Hergebruik het principe.

## Bestaande repositoryskills (gecontroleerd)

| Skill | Reeds aanwezig | Blijft eigenaar van |
|---|---|---|
| [planning](../.agents/skills/planning/SKILL.md) | Herhaling, Amsterdamse kalender, rollen, kattenzorg en klokwissels | H02/H03 en balansinvarianten. |
| [offline](../.agents/skills/offline/SKILL.md) | Twee accounts, epoch, queue, IndexedDB, replay | C02 sync en accountveiligheid. |
| [sqlite](../.agents/skills/sqlite/SKILL.md) | Additieve migratie, gelijktijdige writes, receipt, rollback | Transacties en databaseherstel. |
| [mobiel](../.agents/skills/mobiel/SKILL.md) | 360/400/900px, NL interface, focus en status | Bestaande schermpatronen; uitbreiden met cognitieve toegankelijkheid/room flow. |
| [vrijgave](../.agents/skills/vrijgave/SKILL.md) | Tests, dependencies, security, release en Proxmox | Echte schone Docker-build, exact SHA, full gates, géén uitrol. |

## Zes voorgestelde nieuwe lokale skills

| Skill | Wanneer activeren | Minimale output / exit |
|---|---|---|
| `feature-architectuur` (P1) | Nieuwe feature, verwijdering, afhankelijkheid, effect op andere domeinen | Capability-ID, touched contract, as-is/to-be, eigenaar, actie-impact, ADR alleen waar nodig, testbare invarianten. Feature-map.md aanpassen bij contractwijziging. |
| `domeinmodel` (P1) | Nieuwe status, entity, event, reward, ruimte, wijziging DB/API | Eenvoudige begrippentabel en overgangsstaten, één eigenaar en consistent ID, expliciete read/write-afhankelijkheid, concrete edge cases; gebruik bestaande sqlite/offline/planning. |
| `diagnose-regressie` (P1) | Bug, onverwacht gedrag, refactor of prestatie-issue | Reproduceerbaar rood bewijs, hypothese, beperkte wijziging, onafhankelijk verwachtingsresultaat, regressie op echte gebruikersroute. Behoud vooraf vastgestelde scope; refactor pas daarna. |
| `spelbalans` (P1) | Regels, druppels, zaden, weer, groei, vitaliteit, collectie | Regelversie, bron en cap, opt-out, correctie/replay, 365-dagensimulatie rustige/normale/actieve huishoudens, anti-exploit, uitsluitend horizontale progressie. Balans blijft onafhankelijk. |
| `coherent-ui` (P1) | Nieuwe/gewijzigde flow, room UI, navigatie, layout, 2.5D asset | Hergebruik gedeelde knoppen en TaskDetail, één navigatiestate, afgeleide status, duidelijke pending/error/undo, 44px targets, toetsenbord/reduced motion, screenshots van echte UI. Gebruik bestaande mobiel; 2.5D alleen na audit. |
| `review-en-leren` (P1) | Na significant diff, vóór merge, na gevalideerde fout | Scope + blast radius + gewijzigde feature-ID's, bestaand testbewijs, onafhankelijke regressie, security en dependencycheck, max één relevante procesles. Geen dreigende CI-skip of automatische uitrol. |

Geen extra runtime-dependency, geen agentframework met 20–100 standaard geladen skills. Bestaande skills aanvullen waar ze hetzelfde domein bedienen, niet dupliceren.

## Koppeling aan het herstelplan

1. **Docker-build + #27**: diagnose-regressie, vrijgave, sqlite/offline. Eerst exacte buildcontext en repeat cap reproduceerbaar testen.
2. **Functionele kaart**: feature-architectuur, domeinmodel; maak beslissingengraaf voor A02/A03/A05/A06 en ADR's waar gekozen contract moeilijk terug te draaien is.
3. **Ontkoppeling kern/spel**: architectuur + tdd, transactionele ontvangstbewijzen en herstel bewaren. Test dat foutieve groei geen normale taak- of boodschappenactie onmogelijk maakt; disabled mode en oude DB.
4. **Room-/slotcontract en UX**: domeinmodel, coherent-ui, mobiel; één taakdetail dat dezelfde confirmed-state toont in Vandaag en kamer.
5. **Economie**: spelbalans, diagnose-regressie; productie-regels in headless 365 dagen. Samenwerking, geen grind, netto besteding/reservering, geen replay-exploits.
6. **2.5D art**: coherent-ui, mobiel, review-en-leren; verticale slice na audit, renderer los van businesslogica; geen extra runtime-engine.
7. **Release**: review-en-leren en vrijgave; exacte SHA, huidige lokale/hosted tests, no production.

## Context- en onderhoudsbeleid

- Gebruik één compacte `AGENTS.md` als routekaart. Verwijs vanuit de skills naar feature IDs en bestaande documenten; alleen relevante skilltekst en benodigde referenties laden. Het externe skill-bestand is geen extra globale instructie.
- Houd skillmetadata (naam/trigger) kort en afgebakend, concrete stappen en exit-gates op één pagina en referenties apart. Zie [OpenAI's uitleg over contextzuinige skills](https://developers.openai.com/blog/skills-agents-sdk).
- Werk steeds één verticale slice. Lees relevante code en contracten, niet alle PNG's of alle 16 migraties opnieuw. Sol medium/low voor routine; Astra alleen bij complexe transacties/visuele kwaliteitskeuzes.
- Bij bronadoptie: pin exacte commit, lees volledige bundle inclusief references, scripts en hooks read-only, inspecteer licentie en bevoegdheden, geen globale installatie, automatische updates, ongevraagde tool calls of externe verzending. Geen nog onbekende instructies activeren; onderbouw bruikbare ideeën in eigen tekst. 
- Software maakt zelf geen beslissing over nieuwe scope of onomkeerbare actie; gebruiker beslist productgedrag en consequential trade-offs. Routinekeuzes op basis van bestaande instructies kunnen autonoom.
