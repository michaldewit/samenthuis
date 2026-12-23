---
name: offline
description: Wijzig synchronisatie of lokale opslag.
---

Volg §9.5 met twee accounts. Onderbreek na commit, heropen offline en wissel daarna van account. Controleer epoch, versie, wachtrij en zichtbaarheid.

Test met bezet synchronisatieslot én afgebroken IndexedDB-transactie in tests/acceptance.mjs. Bevestig pas na transaction complete. Controleer profiel, wachtrij en server afzonderlijk volgens docs/emulatie.md.
