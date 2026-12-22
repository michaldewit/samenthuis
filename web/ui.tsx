const paths = {
  Dag: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0",
  Boodschappen: "M3 9h18l-2 11H5ZM8 12V7a4 4 0 0 1 8 0v5",
  Planning: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h2m4 0h2",
  Samen: "M3 11l9-8 9 8m-16-1v11h14V10m-9 11v-7h4v7",
};
export type View = keyof typeof paths;
export function Icon({ name }: { name: View }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.75"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Dock({
  view,
  choose,
  count,
}: {
  view: View;
  choose: (v: View) => void;
  count: number;
}) {
  return (
    <nav className="dock" aria-label="Hoofdnavigatie">
      {(Object.keys(paths) as View[]).map((v) => (
        <button
          key={v}
          aria-current={v === view ? "page" : undefined}
          onClick={() => choose(v)}
        >
          <Icon name={v} />
          <span>
            {v}
            {v === "Boodschappen" ? " · " + count : ""}
          </span>
        </button>
      ))}
    </nav>
  );
}
export function Heading({ view, history }: { view: View; history: boolean }) {
  return (
    <div className="heading">
      <h1 tabIndex={-1}>
        {view === "Dag"
          ? history
            ? "Afgerond en overgeslagen"
            : "Vandaag"
          : view}
      </h1>
      <span>
        {view === "Dag"
          ? new Intl.DateTimeFormat("nl-NL", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: "Europe/Amsterdam",
            }).format(new Date())
          : {
              Boodschappen: "Eén lijst voor jullie allebei",
              Planning: "Beurten, herhaling en vervanging",
              Samen: "Tijd en afspraken in huis",
            }[view]}
      </span>
    </div>
  );
}

export function WeekPreview({ times }: { times: string[] }) {
  const days = new Map<string, string[]>();
  for (const time of times) {
    const [day, slot] = time.split(" ");
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  if (!days.size) return <p>Geen vaste momenten deze week</p>;
  return (
    <dl className="week">
      {Array.from(days, ([day, slots]) => (
        <div key={day}>
          <dt>
            <time dateTime={day}>
              {new Date(day + "T12:00:00Z").toLocaleDateString("nl-NL", {
                weekday: "short",
                day: "numeric",
                month: "short",
                timeZone: "Europe/Amsterdam",
              })}
            </time>
          </dt>
          <dd>{slots.join(" · ")}</dd>
        </div>
      ))}
    </dl>
  );
}
