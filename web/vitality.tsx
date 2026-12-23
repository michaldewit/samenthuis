import type { Tend } from "./growth";
import "./vitality.css";

export type Stage = "healthy" | "thirsty" | "drooping" | "wilting" | "critical" | "dead";
export type Vitality = { Score: number; State: Stage; RecoverUntil: number };
export type Pose = "sleeping" | "satisfied" | "judging" | "disappointed" | "dramatic" | "impressed" | "curious";
export type Climate = {
  PersonalOptIn: boolean;
  SharedOptIn: boolean;
  Personal: Vitality | null;
  Shared: Vitality | null;
  Sarcasm: "uit" | "mild" | "droog";
  Cat: { ID: string; Pose: Pose; Text: string } | null;
};

const stages: Record<Stage, string> = {
  healthy: "Gezond",
  thirsty: "Dorstig",
  drooping: "Hangend",
  wilting: "Verwelkt",
  critical: "Kritiek",
  dead: "Afgestorven",
};

const tones = [
  { id: "uit", label: "Stil" },
  { id: "mild", label: "Mild" },
  { id: "droog", label: "Droog" },
];

export function GrowthSettings({ climate, tend }: { climate: Climate; tend: Tend }) {
  return (
    <details className="growthClimate">
      <summary>Plantconditie en de kat</summary>
      <p>Plantconditie is optioneel. Bevestigde beurten die over tijd zijn, kunnen helpen bij herstel. Jullie planten en verzameling blijven behouden.</p>
      <button className="option" aria-pressed={climate.PersonalOptIn}
        onClick={() => void tend("growthPreference", "personal", 1, { Enabled: !climate.PersonalOptIn })}>
        Conditie van mijn plant
      </button>
      <button className="option" aria-pressed={climate.SharedOptIn}
        onClick={() => void tend("growthPreference", "shared", 1, { Enabled: !climate.SharedOptIn })}>
        Ik wil conditie voor onze plant
      </button>
      {climate.SharedOptIn && !climate.Shared && <p>De gedeelde plant doet mee zodra beide bewoners dit kiezen.</p>}
      <fieldset>
        <legend>Toon van de kat</legend>
        <div className="sillButtons">
          {tones.map(tone => (
            <button key={tone.id} type="button" aria-pressed={climate.Sarcasm === tone.id}
              onClick={() => void tend("growthPreference", "cat", 1, { Quantity: tone.id })}>
              {tone.label}
            </button>
          ))}
        </div>
      </fieldset>
    </details>
  );
}

export function PlantCondition({ condition }: { condition: Vitality }) {
  return (
    <div className="plantCondition" data-vitality={condition.State}>
      <p><strong>Conditie · {stages[condition.State]}</strong> · {condition.Score}/100</p>
      {condition.State === "critical" && (
        <p>Geef de plant rust. Een bevestigde achterstallige beurt kan haar conditie verbeteren. Afsterven is uitgeschakeld.</p>
      )}
    </div>
  );
}

export function CatNotice({ cat }: { cat: NonNullable<Climate["Cat"]> }) {
  return <p className="catNotice" data-cat-pose={cat.Pose} data-cat-line={cat.ID}>{cat.Text}</p>;
}
