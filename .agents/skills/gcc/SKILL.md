---
name: gcc
description: Lees de GCC-tijdlijn of leg expliciete lokale vervolgfeedback vast in SamenThuis.
---

# Git Context Controller

Voer de onderstaande opdrachten uit vanuit de SamenThuis-repo-root.

- `.agents/skills/gcc/scripts/gcc_context.sh --summary` geeft één regel per vastgelegd moment.
- `.agents/skills/gcc/scripts/gcc_context.sh --last 5` geeft de laatste vijf momenten, met tak en eventuele notitie. Gebruik een aantal van 1 tot 100.
- `.agents/skills/gcc/scripts/gcc_context.sh --decisions` toont vastgelegde tijdlijnnotities. De index bevat geselecteerde mijlpalen vanaf de eerste projectversie.

De opdrachten lezen uitsluitend `.GCC/index.yaml`. Gebruik de normale Git- en PR-procedures voor wijzigingen. De regels in AGENTS.md en de bestaande CI blijven gelden. Zet geen persoonsgegevens, geheimen of productiegegevens in de index.

`gcc_init.sh` is bedoeld voor een Git-repo zonder index. Het maakt één INIT aan op basis van de lokaal bekende main-commit. Een bestaande index blijft behouden.

Voeg een mijlpaal handmatig toe na validatie van de commit op main. Volg de [documentatiestandaard](../../../docs/documentatie.md#vaste-werkwijze).

## Herkomst

Gebaseerd op GCC v2 van faugustdev, vastgepind op [80b7fa5627a200bea2487a95b3d3387a618d5083](https://github.com/faugustdev/git-context-controller/tree/80b7fa5627a200bea2487a95b3d3387a618d5083). De [MIT-licentie](LICENSE) is ongewijzigd overgenomen. De twee scripts zijn lokaal aangepast op basis van upstream init en context. Init beperkt zich tot één index in Git-modus. Context leest alleen de drie ondersteunde weergaven, zonder Git-aanroepen of reconstructie van commitinhoud. Voor open werk kiest de lokale Codex-sessiehook een revisiegebonden controlepunt of maximaal drie mijlpalen. Bereid voor het einde van de beurt één expliciet controlepunt voor met `gcc-checkpoint.py stage`. Gebruik `save` als de Stop-hook niet beschikbaar is. De [velden, werkwijze en vertrouwenscontrole](../../../docs/documentatie.md#gcc-in-codex) staan bij de documentatiekaart.
