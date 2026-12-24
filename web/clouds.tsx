export type Cloud = {
  ID: string;
  Label: string;
  Effect: string;
  Percent: number;
  Maximum?: number;
};

export const cloudNames: Record<string,string> = {
  zon:"Zonneschijn", stapel:"Stapelwolk", regen:"Regenwolk", storm:"Stormwolk", sluier:"Sluierwolk", inhaal:"Inhaalbonus"
};

export function CloudShape({type}:{type:string}) {
  if(type==="zon") return <g transform="translate(34 24)">
    <circle r="14" fill="#ffc342" stroke="#c77716" strokeWidth="2"/>
    {Array.from({length:8},(_,i)=><path key={i} transform={`rotate(${45*i})`} d="M0 -19V-23" stroke="#c77716" strokeWidth="4" strokeLinecap="round"/>)}
  </g>;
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
    ×{(event.Percent/100).toLocaleString("nl-NL",{minimumFractionDigits:2})}
  </span>;
}

// The sky fits the available air above the street, independent of the crop on the houses.
export function StreetSky({type}:{type:string}) {
  const storm=type==="storm";
  const wet=storm || type==="regen";
  return <>
    {type==="zon" && <svg className="sunDisc" viewBox="106 8 178 178" aria-hidden="true">
        <path className="moon" fill="#fff0bf" d="M211 44a55 55 0 1 0 36 73 49 49 0 0 1-36-73ZM238 44l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/>
        <circle cx="195" cy="97" r="85" fill="#fff6bf" opacity=".24"/>
        <circle cx="195" cy="97" r="64" fill="#fff4b3" opacity=".52"/>
        <circle cx="195" cy="97" r="47" fill="#ffca49"/>
        {Array.from({length:12},(_,i)=><path key={i} transform={`rotate(${30*i} 195 97)`}
          d="M195 28V16" stroke="#fffcda" strokeWidth="6" strokeLinecap="round"/>)}
      </svg>}
    <svg className="streetSky" data-weather-cloud={type} aria-hidden="true"
      viewBox="0 0 400 310" preserveAspectRatio="none">
    {type==="zon" ? <>
      <path d="M266 78q10 0 16 8 5-11 17-12m-24 34q8 0 12 6 6-8 14-8" stroke="#5278a4" strokeWidth="3" fill="none" strokeLinecap="round"/>
    </> : wet ? <>
      <path fill={storm?"#99a1c4":"#bdd6ed"}
        d="M0 92Q12 53 62 60C70 26 106 24 128 32Q163 -9 216 22Q255 -16 320 14L400 0V94Q365 118 320 102T233 104Q192 122 130 101T0 92"/>
      <path fill={storm?"#6d77a2":"#95b7d9"}
        d="M57 64Q65 39 97 40Q115 9 144 17L155 -5H408V61Q362 96 321 67Q285 96 239 74C203 109 167 93 147 71Q96 94 57 64"/>
      <path fill={storm?"#48577f":"#779dc2"}
        d="M92 27Q126 24 138 -4H410V40Q365 70 330 37Q302 61 268 48Q211 95 167 43Q127 57 92 27"/>
      <g stroke={storm?"#586a9a":"#5288ba"} strokeWidth="4" strokeLinecap="round" opacity=".78">
        {[104,132,161,203,247,286,335,371,404].map((x,i)=>{
          const y=103+(i*17)%37;
          return <path key={x} d={`M${x} ${y}l-10 19m-10 20-5 10`}/>;
        })}
      </g>
      {storm && <path d="M222 62L177 123H204L177 184L255 103H223L256 62Z"
        fill="#ffda70" stroke="#fff5cb" strokeWidth="4" strokeLinejoin="round"/>}
    </> : type==="stapel" ? <>
      <circle cx="218" cy="86" r="47" fill="#ffd067"/>
      <path fill="#fff" d="M16 91Q21 67 48 69C63 28 124 28 131 66Q167 62 174 91Z"/>
      <path fill="#fffaf1" d="M151 139Q155 104 204 106Q220 72 257 79C269 13 376 25 374 88Q414 82 428 139Z"/>
      <path fill="#e9f4ff" d="M151 139Q171 119 207 125Q245 99 282 116Q347 76 408 117V139Z"/>
    </> : <>
      <circle cx="268" cy="95" r="43" fill="#ffe3a0"/>
      <g fill="#fff" opacity=".88">
        <path d="M13 93C127 91 181 1 341 24C218 27 174 109 13 93Z"/>
        <path d="M104 137C213 118 262 44 421 55C300 70 207 149 104 137Z"/>
        <path d="M227 155Q301 107 418 97Q333 140 227 155Z"/>
      </g>
      <path d="M64 65Q138 19 203 16M155 104Q247 52 314 40M285 154L399 120"
        fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
    </>}
  </svg></>;
}
