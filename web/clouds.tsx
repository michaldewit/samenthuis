export type Cloud = {
  ID: string;
  Label: string;
  Effect: string;
  Percent: number;
  Maximum?: number;
};

export const cloudNames: Record<string,string> = {
  stapel:"Stapelwolk", regen:"Regenwolk", storm:"Stormwolk", sluier:"Sluierwolk", inhaal:"Inhaalbonus"
};

export function CloudShape({type}:{type:string}) {
  return type==="sluier" ?
    <path d="M5 19q12-15 41-12L34 12q20-5 30 3-25 0-36 8H5Zm17 7q22-10 40-8-8 7-30 10Z" fill="#f8f2ff" stroke="#74629d" strokeWidth="2"/> :
    <>
      <path d="M13 29C0 27 4 13 16 13 20-1 39 0 46 12c15-3 24 9 15 16-4 4-13 3-48 1Z"
        fill={type==="storm"?"#6c668b":type==="regen"?"#a3c3e2":"#fff9eb"} stroke="#486689" strokeWidth="2"/>
      {type==="storm" && <path d="M37 26l-9 12h8l-4 11 16-17h-9l4-6" fill="#f8c956" stroke="#614b49"/>}
      {type==="regen" && <path d="M19 34l-4 7m18-7-4 9m18-9-4 7" fill="none" stroke="#3876aa" strokeWidth="3" strokeLinecap="round"/>}
    </>;
}

export function CloudChip({event}:{event:Cloud}) {
  return <span className="cloudChip" title={event.Label} aria-label={event.Label+" · "+event.Percent+" procent"}>
    {event.ID!=="inhaal" && <svg viewBox="0 0 68 49" aria-hidden="true"><CloudShape type={event.ID}/></svg>}
    ×{(event.Percent/100).toLocaleString("nl-NL")}
  </span>;
}
