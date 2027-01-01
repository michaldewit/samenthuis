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

`SessionStart` leest bij starten, hervatten en compacteren eerst een passend lokaal controlepunt. Zonder passend controlepunt geeft hij maximaal drie geaccepteerde mijlpaal-ID’s met hashes en de documentatiekaart door. Aan het eind van een beurt schrijft `Stop` uitsluitend eerder expliciet klaargezette feedback van dezelfde Codex-sessie weg. Geen transcript of automatisch verzamelde chatinhoud. Beide hooks gebruiken Python 3 en Bash uit de bestaande ontwikkelomgeving.

Maak aan het eind van een betekenisvolle stap één compact controlepunt. Vermeld doel, PR-nummer indien bekend, afzonderlijk lokaal/hosted testbewijs, eventuele blokkade en één of twee volgende acties. Gebruik synthetische voorbeelden en neem geen logtekst, privégegevens of geheimen op.

```sh
python3 -I -B .codex/hooks/gcc-checkpoint.py stage <<'JSON'
{"domain":"woning","goal":"Controleer de kamerroute op 360 px","pr":null,"tests":"Chromium PASS, hosted niet gedraaid","blocker":"","next":["Vergelijk de doorsnede met de referentie"]}
JSON
```

`stage` gebruikt de actieve `CODEX_THREAD_ID`. `Stop` neemt de notitie binnen 15 minuten over als sessie, tak, HEAD en de lokaal bekende `origin/main` nog overeenkomen. Per tak en werkmap wordt één open notitie bewaard. De opslag in `.GCC/checkpoints/` is lokaal, genegeerd door Git en atomair, met maximaal 2 KiB per bestand. Bij een andere revisie of na 30 dagen vervalt het controlepunt voor sessiecontext. Een niet geactiveerde hook, een onderbreking of compactering vóór `Stop` kan de klaargezette notitie onopgeslagen laten. Gebruik dan dezelfde opdracht met `save` voor een expliciet direct checkpoint, ook buiten Codex.

Gebruik `python3 -I -B .codex/hooks/gcc-checkpoint.py read --domain woning` voor alleen lokaal open werk in dat domein. Kies uit `architectuur`, `planning`, `groei`, `woning`, `beeld`, `schermen`, `vrijgave` en `werkwijze`. Laat de optie weg voor het actuele domein. Het antwoord bevat één contractpad. Controleer vóór vervolg zelf de actuele GitHub-PR, base, head en runs. De hooks gebruiken geen netwerk en een lokaal controlepunt telt niet als geaccepteerde mijlpaal op main.

Codex moet de projectlaag én de twee hooks vertrouwen. Beoordeel de definities en scripts in `/hooks` in een interactieve Codex-sessie. Activeer ze alleen na die beoordeling. `python3 tests/gcc-session-hook.py` voert de geregistreerde opdrachten uit met synthetische events, inclusief foutpaden en vergelijking van leesvolume. Het verifiëren van beide hookopdrachten maakt de Codex-sessie zelf nog niet vertrouwd. [Officiële Codex-hookdocumentatie](https://developers.openai.com/codex/hooks).

De testfixture las 758 UTF-8-bytes via `--last 3`, 253 via de korte mijlpaalcontext en 292 via het voorbeeldcontrolepunt. De laatste twee meten de sessietekst vóór JSON-verpakking. Werkelijke tokens en quota zijn niet gemeten.
