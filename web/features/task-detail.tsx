import { CalendarClock, Check, Hand, Minus } from "lucide-react";
import { CloudChip, type Cloud } from "../clouds";
import { date, Sheet, Tile } from "../ui";

export type Task = {
  binding?: { roomId: string; objectId?: string | null; kind: string; label?: string } | null;
  confirmedAt?: number | null;
  dropsMax?: number;
  dropsEarned?: number | null;
  dropBoost?: Cloud;
  dropsBase?: number;
  earnedBoost?: string | null;
  template?: string;
  roomIds?:readonly string[];
  available?: number;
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
  physical?: string;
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

export const dropText = (amount: number) => amount + (amount === 1 ? " druppel" : " druppels");

export type CompletionEffort = {Minutes:number; Other:number};

type DetailProps = {
  t:Task; message:string; growthVisible:boolean; blocked:boolean; careStatus:string;
  close:()=>void; cancel:()=>void; back?:()=>void;
  complete:(effort?:CompletionEffort)=>void; change:(kind:"take"|"later"|"skip")=>void;
};

export function TaskDetail({t,message,growthVisible,blocked,careStatus,close,cancel,back,complete,change}:DetailProps) {
  return (
    <Sheet
      message={message}
      close={close}
      cancel={cancel}
      back={back}
      title={t.title}
    >
      <small>
        Fysieke inspanning ·{" "}
        {t.physical ?? "onbekend"}
      </small>
      <div className="taskrow">
        <Tile title={t.title} care={t.care} />
        <div>
          <strong>{date(t.day)}</strong>
          <small>
            {growthVisible && t.dropsMax ? "Tot " + dropText(t.dropsMax) + " · " : ""}
            {t.minutes} min ·{" "}
            {t.slot.length <= 12 ? t.slot : "extra"}
          </small>
        </div>
      </div>
      {growthVisible && t.dropsMax &&
        <small>Bij samen doen delen jullie de druppels.</small>}
      {growthVisible && t.dropBoost && <p><CloudChip event={t.dropBoost}/> {t.dropBoost.Label} · {t.dropBoost.Effect}. Basis {dropText(t.dropsBase ?? t.dropsMax ?? 0)}.
        {t.dropBoost.ID !== "inhaal" && " Het spelweer hoort bij de oorspronkelijke plandatum."}</p>}
      <dl>
        <div>
          <dt>Verantwoordelijk</dt>
          <dd>{t.who || "Samen"}</dd>
        </div>
      </dl>
      {!!t.care && (
        <p>
          {careStatus}
          . Controleer bij twijfel samen.
        </p>
      )}
      <div className="checklist">
        {t.steps.map((step) => (
          <label key={step}>
            <input type="checkbox" />
            {step}
          </label>
        ))}
      </div>
      <button
        className="primary full"
        disabled={blocked}
        onClick={() => complete()}
      >
        <Check />
        Afronden
      </button>
      <details>
        <summary>Afronden met minuten</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (blocked) return;
            complete({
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
          <button disabled={blocked}>Afronden met minuten</button>
        </form>
      </details>
      <button
        className="option"
        onClick={() => change("take")}
      >
        <Hand />
        Overnemen
      </button>
      <button
        className="option"
        onClick={() => change("later")}
      >
        <CalendarClock />
        Morgen
      </button>
      <button
        className="option"
        onClick={() => change("skip")}
      >
        <Minus />
        Overslaan
      </button>
    </Sheet>
  );
}
