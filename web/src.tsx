import { Dock, Heading, Icon, type View } from "./ui";
import { Editor, type Plan } from "./schedule";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { get, del } from "idb-keyval";
import {
  exclusive,
  cache,
  pending,
  enqueue,
  remove,
  type Action,
} from "./queue";
if ("serviceWorker" in navigator)
  void navigator.serviceWorker.register("/sw.js");
let serial = Promise.resolve();
let generation = 0;
function remember(actor: string) {
  try {
    return localStorage.getItem("private:" + actor) !== "off";
  } catch {
    return false;
  }
}
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("samenthuis-queue")
    : null;
async function request(path: string, init: RequestInit = {}) {
  return fetch(api + path, { ...init, signal: AbortSignal.timeout(10000) });
}
type Task = {
  child?: { title: string; status: string };
  records: {
    at: number;
    name: string;
    actor: string;
    minutes: number;
    old: number;
  }[];
  review: boolean;
  care: number;
  load: string;
  steps: string[];
  day: string;
  slot: string;
  due: number;
  id: string;
  title: string;
  minutes: number;
  status: string;
  who: string | null;
  version: number;
};
type Template = {
  by: string | null;
  id: string;
  title: string;
  minutes: number;
  load: string;
  enabled: number;
  care: number;
  last: number | null;
  version: number;
};
type State = {
  absences: {
    id: string;
    actor: string;
    name: string;
    start: string;
    end: string;
  }[];
  today: string;
  plans: Plan[];
  push: string;
  templates: Template[];
  balance: {
    name: string;
    planned: number;
    assigned: number;
    actual: number;
  }[];
  items: {
    id: string;
    label: string;
    quantity: string;
    version: number;
    state: string;
  }[];
  session: {
    Rev: number;
    Actor: string;
    Name: string;
    Epoch: string;
    CSRF: string;
  };
  tasks: Task[];
};
const api = "/api/v1/";
function App() {
  const [view, choose] = useState<View>("Dag");
  function visit(next: View) {
    choose(next);
    showHistory(false);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  const [loading, load] = useState(true);
  const [quick, toggle] = useState(false),
    [light, limit] = useState(false),
    [history, showHistory] = useState(false);
  const [state, set] = useState<State>(),
    [message, notify] = useState("");
  const [queue, show] = useState<Action[]>([]),
    [conflict, check] = useState(false);
  const [storage, setStorage] = useState(true);
  const [failed, retry] = useState<{ actor: string; action: Action }>();
  function run(fn: () => Promise<void>) {
    const stamp = generation;
    serial = serial
      .then(() =>
        exclusive(async () => {
          if (stamp === generation) await fn();
        }),
      )
      .catch(() => {
        setStorage(false);
        notify("Lokale opslag niet beschikbaar. Controleer de laatste stand.");
      });
    return serial;
  }
  function refresh() {
    return run(async () => {
      const start = generation;
      let r: Response;
      try {
        r = await request("snapshot");
      } catch {
        if (start !== generation) return;
        const actor = localStorage.getItem("active");
        if (actor && remember(actor)) {
          const saved = await get<State>("state:" + actor);
          if (saved?.session.Actor === actor) {
            set(saved);
            show(await pending(actor));
          }
        }
        notify("Offline · laatste bevestigde stand");
        return;
      }
      if (start !== generation) return;
      if (r.status === 401) {
        set(undefined);
        choose("Dag");
        showHistory(false);
        toggle(false);
        limit(false);
        show([]);
        retry(undefined);
        localStorage.removeItem("active");
        return;
      }
      if (!r.ok) {
        notify("Ophalen mislukt");
        return;
      }
      const data: State = await r.json(),
        actor = data.session.Actor;
      if (start !== generation) return;
      set(data);
      notify("");
      check(false);
      if (!remember(actor)) {
        show([]);
        return;
      }
      try {
        const q = await pending(actor);
        show(q);
        try {
          await cache(data);
          if (start !== generation) return;
          localStorage.setItem("active", actor);
          setStorage(true);
        } catch {
          setStorage(false);
        }
        for (const a of q) {
          if (a.Epoch !== data.session.Epoch) {
            check(true);
            notify("Herstelde database. Controleer de oude actie.");
            return;
          }
          let result: Response;
          try {
            result = await request("actions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-CSRF": data.session.CSRF,
              },
              body: JSON.stringify(a),
            });
          } catch {
            notify("Offline");
            return;
          }
          if (!result.ok) {
            check([400, 409].includes(result.status));
            notify("Controleer de laatste stand.");
            return;
          }
          const receipt = await result.json();
          let latest: State;
          try {
            const response = await request("snapshot");
            if (!response.ok) return;
            latest = await response.json();
          } catch {
            notify("Wacht op bevestigde stand");
            return;
          }
          if (
            start !== generation ||
            latest.session.Actor !== actor ||
            latest.session.Epoch !== a.Epoch ||
            latest.session.Rev < (receipt.Rev ?? 0)
          )
            return;
          set(latest);
          await cache(latest);
          await remove(actor, a.ID);
          show(await pending(actor));
          channel?.postMessage(actor);
        }
      } catch {
        setStorage(false);
      }
    });
  }
  useEffect(() => {
    void refresh().finally(() => load(false));
    const reload = () => void refresh();
    window.addEventListener("online", reload);
    window.addEventListener("focus", reload);
    window.addEventListener("storage", () => {
      generation++;
      set(undefined);
      choose("Dag");
      showHistory(false);
      toggle(false);
      limit(false);
      location.reload();
    });
    if (channel) channel.onmessage = () => void refresh();
    const timer = setInterval(reload, 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!state) return;
    const stream = new EventSource(api + "events");
    stream.onmessage = () => void refresh();
    return () => stream.close();
  }, [state?.session.Actor]);
  async function send(path: string, body: object) {
    if (path === "logout") {
      const actor = state!.session.Actor;
      return run(async () => {
        try {
          if ((await pending(actor)).length) {
            notify("Synchroniseer eerst de wachtrij.");
            return;
          }
        } catch {
          if (
            !confirm(
              "Wachtrij niet leesbaar. Uitloggen zonder lokale acties te wissen?",
            )
          )
            return;
        }
        try {
          const r = await request("logout", {
            method: "POST",
            headers: { "X-CSRF": state!.session.CSRF },
          });
          if (!r.ok && r.status !== 401) throw Error();
        } catch {
          notify("Uitloggen niet bevestigd. Controleer de verbinding.");
          return;
        }
        generation++;
        set(undefined);
        choose("Dag");
        showHistory(false);
        toggle(false);
        limit(false);
        show([]);
        retry(undefined);
        localStorage.removeItem("active");
        await del("state:" + actor);
      });
    }
    try {
      const r = await request(path, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF": state?.session.CSRF || "",
        },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        notify(
          path === "session"
            ? "Aanmelden mislukt. Probeer het straks opnieuw."
            : path === "logout"
              ? "Uitloggen niet bevestigd. Controleer de verbinding."
              : "Wijziging geweigerd. Controleer de laatste stand.",
        );
        return;
      }
      retry(undefined);
      notify("");
      await refresh();
    } catch {
      notify("Geen verbinding");
    }
  }
  function act(
    t: { id: string; version: number },
    Kind: string,
    Quantity?: string,
  ) {
    const a = {
      ID: crypto.randomUUID(),
      Kind,
      Target: t.id,
      Version: t.version,
      Epoch: state!.session.Epoch,
      Quantity,
      At: Date.now(),
    };
    if (failed) {
      notify("Controleer eerst de niet opgeslagen actie.");
      return;
    }
    if (
      !remember(state!.session.Actor) ||
      !["done", "buy", "add"].includes(Kind)
    )
      return send("actions", a);
    const actor = state!.session.Actor;
    return run(async () => {
      if (!storage) {
        retry({ actor, action: a });
        return;
      }
      try {
        await enqueue(actor, a);
      } catch {
        setStorage(false);
        retry({ actor, action: a });
        return;
      }
      channel?.postMessage(actor);
      show(await pending(actor));
      void refresh();
    });
  }
  async function reminder(Enabled: boolean) {
    try {
      if (!state || !("PushManager" in window)) throw Error();
      if (Enabled && (await Notification.requestPermission()) !== "granted")
        throw Error();
      const manager = (await navigator.serviceWorker.ready).pushManager;
      const subscription =
        (await manager.getSubscription()) ||
        (Enabled
          ? await manager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: state.push,
            })
          : null);
      if (subscription) {
        await send("push", { Enabled, Subscription: subscription });
        if (!Enabled) await subscription.unsubscribe();
      }
    } catch {
      notify("Meldingen niet beschikbaar. Je kunt doorgaan zonder meldingen.");
    }
  }
  function manage(
    Kind: string,
    t: { id: string; version: number },
    fields: object = {},
  ) {
    return send("actions", {
      Kind,
      Target: t.id,
      Version: t.version,
      Epoch: state!.session.Epoch,
      ID: crypto.randomUUID(),
      ...fields,
    });
  }
  const visible =
    state?.tasks.filter((t) =>
      history
        ? !["open", "review"].includes(t.status)
        : ["open", "review"].includes(t.status) &&
          (t.care ||
            ((!quick || t.minutes <= 15) && (!light || t.load === "laag"))),
    ) ?? [];
  return (
    <main>
      <header>
        <span className="brand">
          <Icon name="Samen" />
          SamenThuis
        </span>
        {state && <span className="welcome">Welkom, {state.session.Name}</span>}
        {state && (
          <button
            disabled={queue.length > 0 || !state.session.CSRF}
            onClick={() => send("logout", {})}
          >
            Uitloggen
          </button>
        )}
      </header>
      <p role="status">{message}</p>
      {!storage && (
        <aside>
          Offline opslag niet beschikbaar. Controleer de verbinding en vrije
          ruimte.
        </aside>
      )}
      {failed && state && failed.actor === state.session.Actor && (
        <aside>
          Niet opgeslagen ·{" "}
          {failed.action.Kind === "add"
            ? failed.action.Target
            : state.tasks.find((t) => t.id === failed.action.Target)?.title ||
              "aankoop"}
          <button onClick={() => void send("actions", failed.action)}>
            Online opnieuw proberen
          </button>
          <button onClick={() => retry(undefined)}>Verwerpen</button>
        </aside>
      )}
      {loading && !state ? (
        <p role="status">Even ophalen…</p>
      ) : !state ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(
              "session",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          <h1>Welkom thuis</h1>
          <label>
            Naam
            <input name="Name" autoComplete="username" required />
          </label>
          <label>
            Wachtwoord
            <input
              name="Password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button>Aanmelden</button>
        </form>
      ) : (
        <>
          {queue.length > 0 && (
            <aside>
              {queue.length} wachtend ·{" "}
              {queue
                .map((a) =>
                  a.Kind === "add"
                    ? a.Target + " " + (a.Quantity || "")
                    : a.Kind === "buy"
                      ? "Aankoop " +
                        (state.items.find((i) => i.id === a.Target)?.label ||
                          "")
                      : "Afronding " +
                        (state.tasks.find((t) => t.id === a.Target)?.title ||
                          ""),
                )
                .join(", ")}
              {conflict && (
                <button
                  onClick={async () => {
                    if (confirm("Deze actie definitief verwijderen?")) {
                      void run(async () => {
                        await remove(state.session.Actor, queue[0].ID);
                        channel?.postMessage(state.session.Actor);
                        void refresh();
                      });
                    }
                  }}
                >
                  Conflict controleren · eerste actie verwerpen
                </button>
              )}
            </aside>
          )}
          <Heading view={view} history={history} />
          <section hidden={view !== "Boodschappen"}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void act(
                  { id: String(f.get("label")), version: 0 },
                  "add",
                  String(f.get("qty")),
                );
                e.currentTarget.reset();
              }}
            >
              <input
                aria-label="Product"
                placeholder="Product"
                name="label"
                required
                maxLength={80}
              />
              <input
                aria-label="Hoeveelheid"
                name="qty"
                placeholder="Hoeveelheid"
                maxLength={32}
              />
              <button>Toevoegen</button>
            </form>
            {state.items
              .filter((x) => x.state === "open")
              .map((x) => (
                <p key={x.id} className="product">
                  <button
                    className="tick"
                    aria-label={"Gekocht · " + x.label}
                    disabled={queue.some((a) => a.Target === x.id)}
                    onClick={() => act(x, "buy")}
                  >
                    Gekocht
                  </button>{" "}
                  {x.label} · {x.quantity}
                </p>
              ))}
            {!state.items.some((x) => x.state === "open") && (
              <p className="empty">
                De lijst is leeg. Wat hebben jullie nodig?
              </p>
            )}
            {state.items.some((x) => x.state === "bought") && (
              <h2>Opnieuw toevoegen</h2>
            )}
            {state.items
              .filter((x) => x.state === "bought")
              .map((x) => (
                <button
                  key={x.id}
                  onClick={() =>
                    act({ id: x.label, version: 0 }, "add", x.quantity)
                  }
                >
                  + {x.label} {x.quantity}
                </button>
              ))}
          </section>
          <section hidden={view !== "Dag" || history}>
            <details>
              <summary>Katten · laatst bevestigd</summary>
              <p>
                Controleer bij twijfel samen. De andere telefoon kan nog offline
                zijn.
              </p>
              {state.templates
                .filter((t) => t.enabled && t.care)
                .map((t) => (
                  <p key={t.id}>
                    {t.title} ·{" "}
                    {t.last
                      ? new Date(t.last).toLocaleString("nl-NL") + " · " + t.by
                      : "nog onbekend"}
                  </p>
                ))}
            </details>
          </section>
          <section hidden={view !== "Samen"}>
            <h2>Deze week · minuten</h2>
            {state.balance.map((b) => (
              <p className="balance" key={b.name}>
                <b>{b.name}</b>
                <br />
                Gepland {b.planned} · toegewezen {b.assigned} · uitgevoerd{" "}
                {b.actual} (inclusief schattingen)
              </p>
            ))}
            {state.push && (
              <details>
                <summary>Dagoverzicht om 08.00</summary>
                <button onClick={() => reminder(true)}>
                  Meldingen toestaan
                </button>
                <button onClick={() => reminder(false)}>Intrekken</button>
              </details>
            )}
            <button
              disabled={queue.length > 0}
              onClick={() =>
                run(async () => {
                  const actor = state.session.Actor;
                  if (remember(actor)) {
                    await del("state:" + actor);
                    localStorage.removeItem("active");
                    localStorage.setItem("private:" + actor, "off");
                  } else localStorage.removeItem("private:" + actor);
                  void refresh();
                })
              }
            >
              {remember(state.session.Actor)
                ? "Offline opslag uitschakelen"
                : "Offline opslag inschakelen"}
            </button>
          </section>
          <section hidden={view !== "Planning"}>
            <details>
              <summary>Afwezigheid</summary>
              <p>
                Beide datums tellen mee. Als jullie allebei weg zijn, blijft de
                taak zichtbaar zonder vervanger. Handmatige overnames blijven
                staan.
              </p>
              {(state.absences || []).map((a) => (
                <details key={a.id}>
                  <summary>
                    {a.name} · {a.start} – {a.end}
                  </summary>
                  {a.actor === state.session.Actor && a.end >= state.today ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void manage(
                          "editAbsence",
                          { id: a.id, version: 0 },
                          Object.fromEntries(new FormData(e.currentTarget)),
                        );
                      }}
                    >
                      <label>
                        Vanaf
                        <input
                          name="From"
                          type="date"
                          required
                          defaultValue={a.start}
                        />
                      </label>
                      <label>
                        Tot en met
                        <input
                          name="Through"
                          type="date"
                          required
                          min={state.today}
                          defaultValue={a.end}
                        />
                      </label>
                      <button>Periode aanpassen</button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm("Resterende afwezigheid intrekken?"))
                            void manage("cancelAbsence", {
                              id: a.id,
                              version: 0,
                            });
                        }}
                      >
                        Intrekken
                      </button>
                    </form>
                  ) : (
                    <p>
                      {a.end < state.today
                        ? "Afgelopen"
                        : "Alleen de eigenaar kan dit wijzigen."}
                    </p>
                  )}
                </details>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void manage(
                    "absence",
                    { id: state.session.Actor, version: 0 },
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <label>
                  Ik ben weg van
                  <input type="date" min={state.today} name="From" required />
                </label>
                <label>
                  Tot en met
                  <input
                    type="date"
                    min={state.today}
                    name="Through"
                    required
                  />
                </label>
                <button>Vervanging plannen</button>
              </form>
            </details>
            <h2>Planning en sjablonen</h2>
            {state.templates.map((t) => (
              <details key={t.id + t.version}>
                <summary>
                  {t.title} · {t.enabled ? "aan" : "uit"}
                </summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void manage("edit", t, {
                      Title: f.get("title"),
                      Minutes: Number(f.get("minutes")),
                      Enabled: f.has("enabled"),
                      Load: f.get("load"),
                    });
                  }}
                >
                  <label>
                    Naam
                    <input name="title" defaultValue={t.title} required />
                  </label>
                  <label>
                    Minuten
                    <input
                      type="number"
                      name="minutes"
                      min="0"
                      max="1440"
                      defaultValue={t.minutes}
                      required
                    />
                  </label>
                  <label>
                    Inspanning{" "}
                    <select name="load" defaultValue={t.load}>
                      {["laag", "gemiddeld", "hoog"].map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="enabled"
                      defaultChecked={!!t.enabled}
                    />
                    Actief
                  </label>
                  <button>Opslaan voor volgende beurten</button>
                </form>
                {!["T09", "T35", "T36"].includes(t.id) &&
                  state.plans?.some((p) => p.Task === t.id) && (
                    <Editor
                      today={state.today}
                      plans={state.plans.filter((p) => p.Task === t.id)}
                      save={(fields) => void manage("schedule", t, fields)}
                    />
                  )}
                {!!t.enabled && !["T09", "T36"].includes(t.id) && (
                  <button onClick={() => manage("extra", t)}>
                    Extra beurt
                  </button>
                )}
              </details>
            ))}
          </section>
          <section hidden={view !== "Dag"}>
            <nav className="filters" aria-label="Taken">
              <button aria-pressed={quick} onClick={() => toggle(!quick)}>
                Ik heb 15 minuten
              </button>
              <button aria-pressed={light} onClick={() => limit(!light)}>
                Licht werk
              </button>
              <button onClick={() => showHistory(!history)}>
                {history ? "Terug" : "Historie"}
              </button>
              {state.templates.some((t) => t.id === "T35" && t.enabled) && (
                <button
                  onClick={() => manage("extra", { id: "T35", version: 0 })}
                >
                  + Waslading
                </button>
              )}
            </nav>
            <h2>
              {history ? "Historie van jullie taken" : "Open taken"} ·{" "}
              {visible.length}
            </h2>
            {!visible.length && (
              <p className="empty">
                {history
                  ? "Nog geen historie."
                  : quick || light
                    ? "Geen taken met deze filters."
                    : "Voor nu is alles gedaan."}
              </p>
            )}
            <div className="tasks">
              {visible.map((t) => (
                <article key={t.id} className={history ? "past" : "task"}>
                  <b>{t.title}</b>
                  {!!t.review && <p>Controle nodig · stem eerst samen af</p>}
                  <p className="meta">
                    {t.who || "Samen"} · {t.minutes} min ·
                    {t.day !== state.today && t.day + " · "}
                    {t.slot.length <= 12 ? t.slot : "extra"}{" "}
                    {t.due > Date.now()
                      ? " · gepland " + new Date(t.due).toLocaleString("nl-NL")
                      : ""}
                  </p>
                  {["open", "review"].includes(t.status) ? (
                    <>
                      <button
                        className="tick"
                        aria-label={"Afvinken · " + t.title}
                        title={"Afvinken · " + t.title}
                        disabled={queue.some((a) => a.Target === t.id)}
                        onClick={() => act(t, "done")}
                      >
                        Afvinken
                      </button>
                      <details>
                        <summary>Opties</summary>
                        {t.steps.map((step) => (
                          <p key={step}>{step}</p>
                        ))}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            void manage("done", t, {
                              Minutes: Number(f.get("me")),
                              Other: Number(f.get("other")),
                            });
                          }}
                        >
                          <label>
                            Mijn minuten
                            <input
                              type="number"
                              min="0"
                              max="1440"
                              name="me"
                              required
                            />
                          </label>
                          <label>
                            Ander
                            <input
                              type="number"
                              min="0"
                              max="1440"
                              name="other"
                              defaultValue="0"
                            />
                          </label>
                          <button>Afronden met minuten</button>
                        </form>
                        <button onClick={() => act(t, "take")}>
                          Overnemen
                        </button>
                        <button onClick={() => act(t, "later")}>Morgen</button>
                        <button onClick={() => act(t, "skip")}>
                          Overslaan
                        </button>
                      </details>
                    </>
                  ) : (
                    <>
                      <strong>
                        {t.status === "done" ? "✓ Klaar" : "Overgeslagen"}
                      </strong>{" "}
                      {t.child ? (
                        <details>
                          <summary>Minuten corrigeren</summary>
                          <p>
                            De volgende stap ‘{t.child.title}’ is{" "}
                            {t.child.status === "done"
                              ? "afgerond"
                              : t.child.status === "skipped"
                                ? "overgeslagen"
                                : "al aangemaakt"}
                            . Die stap blijft behouden.
                          </p>
                          {t.records.map((v, i) => (
                            <p key={i}>
                              {v.old ? "Vervallen" : "Geldig"} · {v.name} ·{" "}
                              {v.minutes} min ·{" "}
                              {new Date(v.at).toLocaleString("nl-NL")}
                            </p>
                          ))}
                          <form
                            key={t.version}
                            onSubmit={(e) => {
                              e.preventDefault();
                              const f = new FormData(e.currentTarget);
                              if (
                                confirm(
                                  "Alleen de minuten van deze stap vervangen?",
                                )
                              )
                                void manage("correct", t, {
                                  Minutes: Number(f.get("me")),
                                  Other: Number(f.get("other")),
                                });
                            }}
                          >
                            <p>
                              Vul de juiste totale minuten per persoon in.
                              Gebruik tweemaal nul om de tijd volledig te
                              schrappen.
                            </p>
                            <label>
                              Mijn minuten
                              <input
                                type="number"
                                min="0"
                                max="1440"
                                name="me"
                                required
                                defaultValue={
                                  t.records.find(
                                    (v) =>
                                      !v.old && v.actor === state.session.Actor,
                                  )?.minutes || 0
                                }
                              />
                            </label>
                            <label>
                              Minuten van de ander
                              <input
                                type="number"
                                min="0"
                                max="1440"
                                name="other"
                                required
                                defaultValue={
                                  t.records.find(
                                    (v) =>
                                      !v.old && v.actor !== state.session.Actor,
                                  )?.minutes || 0
                                }
                              />
                            </label>
                            <button>Minuten vervangen</button>
                          </form>
                        </details>
                      ) : (
                        <button onClick={() => act(t, "undo")}>
                          Ongedaan maken
                        </button>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          </section>
          <Dock
            view={view}
            choose={visit}
            count={state.items.filter((x) => x.state === "open").length}
          />
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
