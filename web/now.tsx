import { Timer } from "lucide-react";

export const levels = ["onbekend", "licht", "gemiddeld", "zwaar"] as const;
type Effort = (typeof levels)[number];
export type Budget = { minutes: number; max: Effort };
export const initial: Budget = { minutes: 15, max: "onbekend" };
type Candidate = {
  id: string;
  status: string;
  minutes: number;
  physical?: string;
  due: number;
  available?: number;
  care: number;
};
export function available(
  t: Candidate,
  budget: Budget,
  blocked: Set<string>,
  now: number,
) {
  if (
    t.care ||
    t.status !== "open" ||
    t.due > now ||
    blocked.has(t.id) ||
    !t.available ||
    t.minutes > budget.minutes ||
    t.minutes <= 0
  )
    return false;
  const rank = levels.indexOf(t.physical as Effort);
  return (
    budget.max === "onbekend" ||
    (rank > 0 && rank <= levels.indexOf(budget.max))
  );
}
export function Now({
  budget,
  change,
  count,
}: {
  budget: Budget | null;
  change: (b: Budget | null) => void;
  count: number;
}) {
  return (
    <div className="now panel">
      <button
        aria-expanded={!!budget}
        aria-controls="budget"
        onClick={() => change(budget ? null : initial)}
      >
        <Timer />
        Wat kan ik nu doen?<span>{budget ? "Sluiten" : "Kies"}</span>
      </button>
      <div id="budget" hidden={!budget}>
        {budget && (
          <>
            <fieldset>
              <legend>Beschikbare tijd</legend>
              <div className="options">
                {[5, 10, 15, 30, 60].map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === budget.minutes}
                    onClick={() => change({ ...budget, minutes: n })}
                  >
                    {n} min
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Fysieke inspanning tot en met</legend>
              <div className="options">
                {levels.map((max, i) => (
                  <button
                    key={max}
                    aria-pressed={max === budget.max}
                    onClick={() => change({ ...budget, max })}
                  >
                    {["Alles", "Licht", "Gemiddeld", "Zwaar"][i]}
                  </button>
                ))}
              </div>
            </fieldset>
            <small>
              Eigen en vrije taken, per taak.{" "}
              {budget.max === "onbekend"
                ? "Ook bij onbekende inspanning."
                : "Onbekende inspanning telt niet mee."}{" "}
              Kattenzorg blijft apart zichtbaar.
            </small>
            <p role="status">
              {count
                ? count === 1
                  ? "1 passende taak"
                  : count + " passende taken"
                : "Geen passende taken. Kies meer tijd of een andere inspanning."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
