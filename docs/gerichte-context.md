# Gerichte ontwikkelcontext

Werk met één afgebakend doel en noteer het volgende concrete controlepunt bij onderbreking. Houd vaste projectinstructies kort en zet taakdetails en resultaten bij het betrokken contract. Lees bij hervatten eerst de laatste drie GCC-items, de actuele voortgang en alleen de relevante vaardigheid. Gebruik de volledige tijdlijn of de besluitenweergave als de vraag de geschiedenis raakt.

## Zoek, lees en toets gericht

- Begin bij `git status --short`, `git diff --stat` en `rg --files <map>`. Zoek daarna met `rg -n 'symbool|testnaam' <pad>` en lees het relevante regelbereik. Beperk verschillen en geschiedenis tot betrokken paden met `git diff -- <pad>` en `git show <sha> -- <pad>`.
- Volg de bestaande indeling. CLI in `cmd/samenthuis`, domein in `internal`, migraties in `db`, interface in `web`, sjablonen in `data`, beheer in `ops`, proeven in `tests` en automatisering in `.github`.
- Draai tijdens diagnose de kleinste bestaande proef die het probleem kan aantonen. Houd alle verplichte PR-controles op de exacte kandidaat. Hergebruik bewijs alleen voor dezelfde revisie en testcondities. Noteer SHA, check, resultaat en het onderscheid tussen lokaal, hosted en fysiek.
- Gebruik het passende model en redeneerniveau voor de taak. Routinewerk vraagt doorgaans minder capaciteit dan complexe transacties, beveiligingsgrenzen of visuele beoordeling. Er is geen wijziging aan Codex-instellingen of API-cachegedrag.
- Maak bij visueel werk echte schermopnamen van de betrokken gebruikersroute op relevante mobiele breedtes. Inspecteer ze intern als beeld. Houd de afgesproken demo bij en stuur in dat geval geen routinematige screenshots mee. Gebruik beeldbestanden zonder hun base64 of binaire inhoud in tekstuitvoer te laden.

## Lees testuitvoer op aanvraag

```bash
bash tests/testlog.sh bash tests/gcc.sh
gh run view 53079339542 --json jobs --jq '.jobs[] | [.name,.status,.conclusion] | @tsv'
```

De lokale wrapper geeft bij succes één statusregel met het logpad. Bij een fout geeft hij de werkelijke exitstatus door en toont hoogstens de laatste zestien regels en 1536 bytes. Het volledige stdout- en stderr-log blijft lokaal beschikbaar, ook als de relevante fout eerder staat. Gebruik de wrapper voor tekstuele uitvoer met proefgegevens en bewaar logs buiten Git. Zoek bij een fout eerst gericht in dat log met `rg -n` en lees alleen het benodigde bereik. Gebruik bij hosted CI de statusregels en haal bij een mislukking het log van de betrokken job op. De wrapper is een lokale leesoptie. De workflows draaien hun bestaande opdrachten rechtstreeks.

## Meting op SamenThuis

Basis `9f990e8`. Gemeten met `wc -lc` op de letterlijke uitvoer. De hosted vergelijking gebruikt de [geslaagde PR #69-run](https://github.com/michaldewit/samenthuis/actions/runs/53079339542) en het lokaal bewaarde `gh run watch`-log.

| Stap | Voor · regels / bytes | Na · regels / bytes |
|---|---:|---:|
| Standaardinstructie `AGENTS.md` | 23 / 1478 | 6 / 742 |
| Lokale `bash tests/gcc.sh` met wrapper | 11 / 481 | 1 / 42 |
| Gehoste status via zeven resultaatregels | 854 / 43.377 | 7 / 282 |

De hoeveelheden hangen af van de opdracht, het logpad en het aantal statusupdates. Dit meet leesvolume. Het werkelijke aantal modeltokens, cachegedrag en quota-effect zijn niet gemeten.

## Bronnen

De keuzes volgen korte taakgerichte vaardigheden, context op aanvraag, gecontroleerd leesvolume en praktische verificatie van de uitkomst. [OpenAI over vaardigheden en prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) · [Anthropic over context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) · [OpenAI over vaardigheidsevaluaties](https://developers.openai.com/blog/eval-skills) · [Onderzoek naar repository-instructies](https://arxiv.org/abs/2602.11988).
