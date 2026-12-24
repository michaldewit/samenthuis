import type { Cloud } from "./clouds";
import { WeekPreview } from "./ui";
import { useState } from "react";
export type Plan = {
  Task: string;
  Start: string;
  End: string;
  Preview: string[];
  Clouds?: Record<string, Cloud>;
  Rule: {
    kind: string;
    slots: string[];
    weekdays?: number[];
    months?: number;
    day?: number;
    days?: number;
  };
};
export function Editor({
  today,
  plans,
  save,
}: {
  today: string;
  plans: Plan[];
  save: (fields: object) => void;
}) {
  const current = plans.at(-1)!;
  const r = current.Rule;
  const [kind, choose] = useState(r.kind === "manual" ? "daily" : r.kind);
  const [error, warn] = useState("");
  const tomorrow = new Date(Date.parse(today) + 86400000)
    .toISOString()
    .slice(0, 10);
  return (
    <details>
      <summary>Rooster en komende zeven dagen</summary>
      <p>
        Verwachting in Amsterdam. Open beurten blijven staan. Uitvoering en
        uitstel kunnen de planning veranderen.
      </p>
      {plans.map((p) => (
        <div key={p.Start}>
          <strong>Vanaf {p.Start}</strong>
          <WeekPreview times={p.Preview} />
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const slots = f.getAll("slot").map(String).filter(Boolean).sort();
          const weekdays = f.getAll("weekday").map(Number);
          if (new Set(slots).size !== slots.length) {
            warn("Kies verschillende tijden.");
            return;
          }
          if (kind === "weekly" && !weekdays.length) {
            warn("Kies een weekdag.");
            return;
          }
          warn("");
          save({
            From: f.get("start"),
            Rule: {
              kind,
              slots,
              ...(kind === "weekly"
                ? { weekdays }
                : kind === "monthly"
                  ? {
                      day: Number(f.get("day")),
                      months: Number(f.get("months")),
                    }
                  : kind === "after_done"
                    ? { days: Number(f.get("days")) }
                    : {}),
            },
          });
        }}
      >
        <label>
          Ingangsdatum
          <input
            name="start"
            type="date"
            min={tomorrow}
            required
            defaultValue={current.Start > today ? current.Start : tomorrow}
          />
        </label>
        <label>
          Herhaling
          <select value={kind} onChange={(e) => choose(e.target.value)}>
            <option value="daily">Dagelijks</option>
            <option value="weekly">Wekelijks</option>
            <option value="monthly">Maandelijks</option>
            <option value="after_done">Na afronding</option>
          </select>
        </label>
        {kind === "weekly" && (
          <fieldset>
            <legend>Weekdagen</legend>
            {["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map((d, i) => (
              <label key={d}>
                <input
                  type="checkbox"
                  name="weekday"
                  value={i + 1}
                  defaultChecked={r.weekdays?.includes(i + 1)}
                />
                {d}
              </label>
            ))}
          </fieldset>
        )}
        {kind === "monthly" && (
          <>
            <label>
              Dag van de maand
              <input
                name="day"
                type="number"
                required
                min={1}
                max={31}
                defaultValue={r.day || 1}
              />
            </label>
            <label>
              Elke hoeveel maanden
              <input
                name="months"
                type="number"
                required
                min={1}
                max={12}
                defaultValue={r.months || 1}
              />
            </label>
          </>
        )}
        {kind === "after_done" && (
          <label>
            Dagen na afronding
            <input
              name="days"
              type="number"
              min={1}
              max={365}
              required
              defaultValue={r.days || 7}
            />
          </label>
        )}
        {Array.from({ length: kind === "after_done" ? 1 : 4 }, (_, i) => (
          <label key={i}>
            Tijd {i + 1}
            {i ? " (optioneel)" : ""}
            <input
              name="slot"
              type="time"
              defaultValue={r.slots[i]}
              required={!i}
            />
          </label>
        ))}
        <p role="status">{error}</p>
        <button>Rooster opslaan</button>
      </form>
    </details>
  );
}
