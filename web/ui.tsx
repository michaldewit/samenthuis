import { StreetSky, CloudShape, type Cloud } from "./clouds";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  ArrowLeft, CalendarDays,
  Sun,
  ChartNoAxesColumn,
  ShoppingBasket,
  Check,
  Cat,
  Shirt,
  Sprout,
  Trash2,
  BedDouble,
  Sparkles,
  WashingMachine,
  Utensils,
  Bath,
  X,
  UsersRound,
  BrushCleaning,
} from "lucide-react";
import { Street, type StreetHome } from "./Street";
import type { HouseProjection } from "./houseProjection";
const tabs = {
  Vandaag: Sun,
  Planning: CalendarDays,
  Boodschappen: ShoppingBasket,
  Balans: ChartNoAxesColumn,
};
export type View = keyof typeof tabs;
export function Dock({
  mobile = false,
  view,
  choose,
}: {
  mobile?: boolean;
  view: View;
  choose: (v: View) => void;
}) {
  return (
    <nav aria-label="Hoofdnavigatie" className={mobile ? "mobile" : "desktop"}>
      {(Object.keys(tabs) as View[]).map((name) => {
        const I = tabs[name];
        return (
          <button
            key={name}
            aria-current={view === name ? "page" : undefined}
            onClick={() => choose(name)}
          >
            <span>
              <I />
            </span>
            {name}
          </button>
        );
      })}
    </nav>
  );
}
export function Avatar({
  name,
  n,
  big = false,
}: {
  name: string | null;
  n: number;
  big?: boolean;
}) {
  return (
    <span className={"av av" + n + (big ? " big" : "")} aria-hidden="true">
      {name ? Array.from(name)[0]?.toUpperCase() : <UsersRound />}
    </span>
  );
}
export function Tile({ title, care }: { title: string; care: number }) {
  const index = care
    ? 0
    : [
        /vaat|aanrecht|keuken|tafel/i,
        /kleding|ophangen/i,
        /zuig|dweil|poets/i,
        /plant/i,
        /boodschap/i,
        /bad|toilet|wc/i,
        /bed/i,
        /opruim/i,
        /vuil|afval/i,
        /was/i,
      ].findIndex((r) => r.test(title)) + 1 || 8;
  const I = [
    Cat,
    Utensils,
    Shirt,
    BrushCleaning,
    Sprout,
    ShoppingBasket,
    Bath,
    BedDouble,
    Sparkles,
    Trash2,
    WashingMachine,
  ][index];
  return (
    <span className={"tile c" + index}>
      <I />
    </span>
  );
}
export function Circle({
  label,
  disabled,
  click,
}: {
  label: string;
  disabled: boolean;
  click: () => void;
}) {
  return (
    <button
      className="check"
      aria-label={label}
      disabled={disabled}
      onClick={click}
    >
      <span>
        <Check size={16} strokeWidth={3} />
      </span>
    </button>
  );
}
export function Sheet({
  back,
  backLabel="Terug",
  cancel,
  message,
  title,
  close,
  children,
  backOnly = false,
  fullscreen = false,
}: {
  back?: () => void;
  backLabel?:string;
  cancel?: () => void;
  message: string;
  title: string;
  close: () => void;
  children: ReactNode;
  backOnly?: boolean;
  fullscreen?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    const previous = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  useLayoutEffect(() => {
    if (fullscreen) heading.current?.focus({ preventScroll: true });
  }, [fullscreen, title]);
  return (
    <dialog
      ref={ref}
      data-fullscreen={fullscreen || undefined}
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        (cancel ?? close)();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="sheetHead">
          {back && <button type="button" className="ico" aria-label={backLabel} onClick={back}><ArrowLeft/></button>}
          <h2 ref={heading} tabIndex={fullscreen ? -1 : undefined}>{title}</h2>
          {(!back || (!fullscreen && !backOnly)) && <button
            type="button"
            className="ico"
            aria-label="Sluiten"
            onClick={close}
          >
            <X />
          </button>}
        </div>
        {fullscreen && <div className="immersiveNotice" role="status">{message}</div>}
        <div className="sheetBody">
          {!fullscreen && message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
          {children}
        </div>
      </div>
    </dialog>
  );
}
export const date = (
  day: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  },
) =>
  new Date(day + "T12:00Z").toLocaleDateString("nl-NL", {
    ...opts,
    timeZone: "Europe/Amsterdam",
  });
export function Hero({
  today,
  done,
  total,
  growing,
  cloud,
  onCloud,
  home,
  onHouse,
  physical,
}: {
  today: string;
  done: number;
  total: number;
  growing?: boolean;
  cloud?: Cloud;
  onCloud: () => void;
  home?: StreetHome;
  onHouse?: () => void;
  physical?: HouseProjection;
}) {
  let pct = Math.round((done * 100) / Math.max(1, total));
  return (
    <section className="hero" data-sky={cloud?.ID}>
      {cloud && <StreetSky type={cloud.ID}/> }
      <Street growing={growing} cloud={cloud?.ID} home={home} onHouse={onHouse} physical={physical}/>
      {onHouse && <button type="button" className="heroHouseKey" aria-haspopup="dialog" onClick={onHouse}>Open ons huis</button>}
      {cloud && <button className="heroCloud" aria-haspopup="dialog" onClick={onCloud}
        aria-label={`Spelweer · ${cloud.Label} · ${cloud.Effect} · uitleg`}>
        <svg aria-hidden="true" viewBox="0 0 68 49"><CloudShape type={cloud.ID}/></svg>
      </button>}
      <div className="intro">
        <h1 tabIndex={-1}>Vandaag</h1>
        <p>{date(today)}</p>
        <div className="progress">
          <div>
            <strong>
              {done} van {total} taken klaar
            </strong>
            <span>{pct}%</span>
          </div>
          <div className="track">
            <div style={{ width: pct + "%" }} />
          </div>
        </div>
      </div>
    </section>
  );
}
export function Week({
  today,
  day,
  set,
}: {
  today: string;
  day: string;
  set: (s: string) => void;
}) {
  return (
    <div className="week panel">
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(Date.parse(today) + 86400000 * i)
          .toISOString()
          .slice(0, 10);
        return (
          <button
            key={d}
            aria-label={date(d)}
            aria-pressed={d === day}
            onClick={() => set(d)}
          >
            {date(d, { weekday: "short" }).slice(0, 2)}
            <strong>{Number(d.slice(-2))}</strong>
          </button>
        );
      })}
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
    <dl className="times">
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
