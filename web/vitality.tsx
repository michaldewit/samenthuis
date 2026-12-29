import type { Tend } from "./features/growth";
import "./vitality.css";

export type Stage = "healthy" | "thirsty" | "drooping" | "wilting" | "critical" | "dead";
export type Vitality = { Score: number; State: Stage; RecoverUntil: number };
export type Archive = {
  Enabled: boolean;
  CanWarn: boolean;
  Ready: boolean;
  Confirmed: boolean;
  Archived: boolean;
  Acknowledged: number;
  Until: number;
  Revision: number;
};
export type Pose = "sleeping" | "satisfied" | "judging" | "disappointed" | "dramatic" | "impressed" | "curious";
export type Climate = {
  PersonalOptIn: boolean;
  SharedOptIn: boolean;
  Personal: Vitality | null;
  Shared: Vitality | null;
  PersonalArchive?: Archive;
  SharedArchive?: Archive;
  Sarcasm: "uit" | "mild" | "droog";
  Cat: { ID: string; Pose: Pose; Text: string } | null;
};

export const stages: Record<Stage, string> = {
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
        <legend>Herstelbaar plantarchief</legend>
        <p>Je kunt een kritieke plant na een waarschuwing tijdelijk archiveren. Groei en eigendom blijven bewaard. Voor de gedeelde plant kiezen jullie dit allebei.</p>
        <button className="option" aria-pressed={Boolean(climate.PersonalArchive?.Enabled)}
          onClick={() => void tend("vitalityArchive", "personal", 1, { Quantity: "preference", Enabled: !climate.PersonalArchive?.Enabled })}>
          Archief voor mijn plant
        </button>
        <button className="option" aria-pressed={Boolean(climate.SharedArchive?.Enabled)}
          onClick={() => void tend("vitalityArchive", "shared", 1, { Quantity: "preference", Enabled: !climate.SharedArchive?.Enabled })}>
          Archief voor onze plant
        </button>
      </fieldset>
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

const recoveryDate = new Intl.DateTimeFormat("nl-NL", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam",
});

export function PlantCondition({ condition, archive, target, tend }: {
  condition: Vitality;
  archive?: Archive;
  target: "personal" | "shared";
  tend: Tend;
}) {
  const submit = (Quantity: string) => {
    if (archive) void tend("vitalityArchive", target, archive.Revision + 1, { Quantity });
  };
  return (
    <div className="plantCondition" data-vitality={condition.State}>
      <p><strong>{condition.State === "dead" ? "In het archief" : "Conditie · "+stages[condition.State]}</strong>
        {condition.State !== "dead" && ` · ${condition.Score}/100`}</p>
      {condition.State === "critical" && <>
        <p>Een bevestigde achterstallige beurt kan de conditie verbeteren.</p>
        {!!archive?.Until && <p>Herstelperiode tot {recoveryDate.format(archive.Until)}.</p>}
        {archive?.Confirmed && <p>Jouw bevestiging is ontvangen. De andere bewoner kan nu bevestigen.</p>}
        {archive?.Enabled && !archive.CanWarn && target === "shared" && <p>Het archief wacht op de keuze van beide bewoners.</p>}
        {archive?.CanWarn && !archive.Acknowledged && <>
          <p>Na deze periode kun je de plant tijdelijk archiveren en later kosteloos herstellen.</p>
          <button className="option" onClick={() => submit("warning")}>Start 48 uur herstelruimte</button>
        </>}
        {archive?.Ready && !archive.Confirmed &&
          <button className="option" onClick={() => submit("confirm")}>Bevestig opslaan in het archief</button>}
        {!!archive?.Until && !archive.Ready && !archive.Confirmed &&
          <p>Archiveren kan na de herstelperiode en zodra alle bekende toestellen zijn bijgewerkt.</p>}
      </>}
      {archive?.Archived && <>
        <p>Deze plant blijft van jullie. Herstel geeft haar zonder kosten een nieuwe start.</p>
        <button className="option" onClick={() => submit("restore")}>Herstel deze plant</button>
      </>}
    </div>
  );
}

export function CatNotice({ cat }: { cat: NonNullable<Climate["Cat"]> }) {
  return <p className="catNotice" data-cat-pose={cat.Pose} data-cat-line={cat.ID}>{cat.Text}</p>;
}
