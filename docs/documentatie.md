# Documentatie en Git-context

Begin bij [GCC](../.agents/skills/gcc/SKILL.md) voor de belangrijkste veranderingen op main. De [index](../.GCC/index.yaml) geeft per mijlpaal één commit, de bedoeling en een korte bronverwijzing. Oudere mijlpalen zijn retrospectief geselecteerd uit de eerste-oudergeschiedenis van main. INIT bewaart het oorspronkelijke installatieanker.

## Waar staat wat?

| Vraag | Gezaghebbende documentatie |
|---|---|
| Hoe bouw en gebruik ik de huidige app? | [README](../README.md), [schermontwerp](ontwerp.md) en de code en tests op de gekozen revisie. |
| Welke functies, gegevens en grenzen gelden? | [Bouwplan](SamenThuis-architectuur.md) voor de basis, [featurekaart](feature-map.md) voor domeingrenzen en auditbevindingen, en [objectcatalogus](huis-objectcatalogus.md) naast de productiecatalogi in `data/`. |
| Wat hebben we besloten over het spel? | [Oorspronkelijke specificatie](samen-groeien-specificatie.md), [specificatie 2.0](samen-groeien-2.0.md), [groeicontract](samen-groeien-architectuur.md) en [jaarsimulatie](voortgang.md#zaadeconomie-over-een-jaar). [Samen Groeien](samen-groeien.md) bewaart fasebewijs en beeldvoorbeelden. |
| Hoe werken de woning en de illustraties? | [2.5D-ontwerp](huis-2-5d.md), [bouwmatrix](huis-scènes.md), [beeldcontract](diorama-atelier.md) en het [actuele vervolg](voortgang.md#actueel-vervolg). |
| Welke proeven zijn uitgevoerd en wat staat open? | [Acceptatie en voortgang](voortgang.md), [appcontrole](controle-app.md) en [telefoonproeven](emulatie.md). Open bij een CI-oordeel de run voor de exacte revisie. |
| Hoe werkt beheer, herstel en uitrol? | [Beheer](beheer.md), [proefinstallatie](proefinstallatie.md), [uitrolbesluit](uitrol.md), [afhankelijkheden](afhankelijkheden.md) en [CI-proef-VM](ci-op-proxmox.md). |
| Welke ontwikkelregels gelden? | [AGENTS.md](../AGENTS.md), de [lokale vaardigheden](../.agents/skills/) en de [onderbouwing van de selectie](skill-selectie.md). |

## Vaste werkwijze

1. Lees bij vervolgwerk vanuit de repo-root `.agents/skills/gcc/scripts/gcc_context.sh --last 3`. Kies `--summary` voor een brede oriëntatie of `--decisions` voor eerdere besluiten. Gebruik de [gerichte ontwikkelcontext](gerichte-context.md) om doelmatig te zoeken en te testen.
2. Open bij twijfel de gekoppelde documentatie en bekijk de concrete wijziging met `git show --first-parent <hash> -- <pad>`. De tijdlijn is een wegwijzer. Actuele regels, open werk en bewijs blijven in hun eigen document.
3. Voeg na een gevalideerde mijlpaal handmatig één compacte entry toe in een normale beoordeelde PR. Gebruik een unieke ID, volledige commit-hash die al op main ligt, datum van die commit, bedoeling en één notitie met bron. Werk het geraakte contract, bewijs of vervolg in het bijbehorende document bij.
4. Controleer de hash met `git merge-base --is-ancestor <hash> <geverifieerde-main-commit>`. Lees daarna de index met alle drie weergaven en draai `bash tests/gcc.sh`. Houd lokale, gehoste en fysieke verificatie afzonderlijk.

De inventaris behoudt productkeuzes, metingen, testgrenzen en onderhoudsprocedures. Alleen herhaalde of ingehaalde statusregels zijn ingekort. De volledige voortgang vóór de migratie blijft terug te lezen met `git show 6c7eb9420084c0c7a20ee2c6a32919832c91cb81:docs/voortgang.md` of via [die versie op GitHub](https://github.com/michaldewit/samenthuis/blob/6c7eb9420084c0c7a20ee2c6a32919832c91cb81/docs/voortgang.md).

## GCC in Codex

De repository configureert één leesbare `SessionStart`-hook in `.codex/hooks.json` voor `startup`, `resume` en `compact`. Hij geeft maximaal drie mijlpaal-ID’s met hashes en de documentatiekaart door. Voor intenties en besluiten lees je gericht `gcc_context.sh`. De hook gebruikt Python 3 en Bash uit de bestaande ontwikkelomgeving. Bij ontbrekende of ongeldige context levert hij geen extra sessie-inhoud.

Codex moet de projectlaag én de hook vertrouwen voordat deze kan lopen. Beoordeel in de interactieve Codex-CLI via `/hooks` de definitie en het gelinkte script en vertrouw de hook als je hem wilt gebruiken. Start daarna een sessie. In een omgeving waar het beoordelen niet beschikbaar is, blijft het GCC-commando handmatig te gebruiken. [Officiële Codex-hookdocumentatie](https://developers.openai.com/codex/hooks).

Draai `python3 tests/gcc-session-hook.py` om de geregistreerde opdracht met synthetische sessiegebeurtenissen te controleren. Dat verifieert het script en uitvoerformaat. De daadwerkelijke Codex-activatie vereist een vertrouwde sessie.
