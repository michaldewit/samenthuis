import type { Stage } from "./vitality";

const pots = {
  klei: ["#d68058", "#a3513b", "#f6ae7e"],
  zee: ["#82b8b6", "#426e7d", "#d5ebe1"],
  glas: ["#bde3e6", "#679ba7", "#fff"],
};
export type Pot = keyof typeof pots;

// Leaf bases are in plant coordinates. Growth adds new stems. Condition
// bends each petiole and rotates the blade around its own attachment.
const shoots = [
  [40, 56, -37], [70, 51, 34], [54, 38, -6],
  [27, 44, -63], [82, 38, 59], [37, 28, -32],
  [68, 24, 24], [83, 61, 77], [24, 64, -80],
];
const profiles = {
  healthy:  { bend: 0,  tilt: 0,   soil: "#694437", veins: "#aed694" },
  thirsty:  { bend: 7,  tilt: 21,  soil: "#926349", veins: "#c7d486" },
  drooping: { bend: 12, tilt: 43,  soil: "#a47353", veins: "#dccd82" },
  wilting:  { bend: 18, tilt: 73,  soil: "#b78562", veins: "#f6d697" },
  critical: { bend: 23, tilt: 100, soil: "#bb9271", veins: "#ffdea4" },
  dead:     { bend: 26, tilt: 115, soil: "#b9997a", veins: "#e4c199" },
};

function Blade({ seat, color, vein }: { seat: number; color: string; vein: string }) {
  if (seat === 1) return <>
    <path fill={color} d="M0 5C-17 5-20-17-6-22C12-29 21-6 9 2Q5 5 0 5"/>
    <path fill="#fff" opacity=".13" d="M0-8L-12-3Q-17-19 0-23Z"/>
    <path stroke={vein} strokeWidth=".9" fill="none" d="M0 1V-18M-10-12L0-8L10-14M-8-2L0-8L9-4"/>
    <circle cy="-8" r="2.1" fill={vein}/>
  </>;
  if (seat === 2) return <>
    <path fill={color} d="M0 1C-17-2-12-23 1-31C16-20 13-3 0 1"/>
    <path fill="#fff" opacity=".12" d="M0 1C-17-2-12-23 1-31Z"/>
    <path fill="none" stroke="#f5b59c" strokeWidth="1.2" d="M0 0L1-29M0-5Q-7-8-9-14M0-11Q-6-15-6-21M0-17L-3-23M0-5Q8-10 10-16M1-11L8-21M1-18L5-24"/>
    <path stroke={vein} d="M0-8L-9-17M1-14L6-21"/>
  </>;
  return <>
    <path fill={color} fillRule="evenodd" d="M0 0C-8 6-18 1-17-9L-7-10L-17-13Q-16-19-13-20L-6-16L-11-22Q-6-26 0-28Q8-26 12-21L6-16L14-19Q17-16 17-12L7-9L17-8Q16 7 0 0M4-5Q11-8 5-4ZM-4-14Q-11-17-5-13Z"/>
    <path fill="#fff" opacity=".13" d="M0 0Q6 3 12 0L2-5L14-13L1-9Z"/>
    <path fill="none" stroke={vein} strokeWidth="1" d="M0 1V-25M0-3L-12-6M0-4L13-8M0-10L-10-17M0-12L9-20"/>
  </>;
}

export function PlantArt({ seat, level, pot = "klei", state = "healthy", container = true }: {
  seat: number; level: number; pot?: Pot; state?: Stage; container?: boolean;
}) {
  const [base, edge, light] = pots[pot];
  const { bend, tilt, soil, veins } = profiles[state];
  const colors = [["#236659","#39876d"],["#438466","#73a860"],["#235c58","#38766b"]][seat];
  const stalk = state === "dead" ? "#8a6048" : "#42684d";
  const growth = [0, .46, .66, .8, .92, 1][level];
  const stems = shoots.slice(0, [0,2,3,5,7,9][level]).map(([x,y,rotation], index) => {
    const side = Math.sign(rotation);
    const tip = 87 - (87-y)*growth + bend*growth*(.7-y/180);
    const left = 56 + (x-56)*growth;
    const tint = {
      healthy: colors,
      thirsty: ["#57784d", "#8eac58"],
      drooping: ["#486b4d", "#729054"],
      wilting: ["#8a8c42", "#b4ab56"],
      critical: ["#ad693c", "#ce984b"],
      dead: ["#976340", "#976340"],
    }[state];
    return { left, tip, angle: rotation + side*tilt, color: tint[index%2], side };
  });
  return <svg viewBox={container ? "0 0 112 126" : "0 0 112 92"} data-foliage={state} data-stage={level} aria-hidden="true">
    {container && <><ellipse cx="57" cy="120" rx="38" ry="5" fill="#70472c" opacity=".21"/>
    <path d="M29 89H83L76 116Q56 124 36 116Z" fill={base} fillOpacity={pot === "glas" ? .72 : 1} stroke={edge} strokeWidth="1.5"/>
    <path d="M32 94Q51 99 79 94L76 116Q69 119 63 118L68 98Q44 100 32 94" fill={edge} opacity=".5"/>
    <path d="M40 99L43 113" stroke={light} strokeWidth="4" strokeLinecap="round" opacity=".75"/>
    <path d="M26 86Q56 78 86 86V93Q56 100 26 93Z" fill={base} stroke={edge} strokeWidth="1.5"/>
    <ellipse cx="56" cy="86" rx="29" ry="5" fill={light}/>
    <ellipse cx="56" cy="86" rx="25" ry="3.8" fill={pot==="glas"?"#77b4ba":soil}/>
    {pot==="glas" && <path d="M34 103Q56 106 78 103M55 88L60 101L54 115M60 101L68 109" stroke="#4e8589" strokeWidth="1.7" fill="none"/>}
    {state!=="healthy" && <path d="M38 86L46 85L50 88M68 84L62 87L70 88" fill="none" stroke="#684533" strokeWidth="1.4"/>}</>}
    {!level && <g transform={`translate(56 83) rotate(${tilt-22})`}>
      <path d="M-7 0Q0-9 8 0Q1 9-7 0" fill={state==="dead"?stalk:"#efbe67"}/>
      <path d="M-5 0H5" stroke="#a47139" strokeWidth="1.4"/>
    </g>}
    {stems.map(({left,tip,side},i)=><path key={i} d={`M56 86Q${left-side*5} ${tip-bend*.6+8} ${left} ${tip}`} stroke={stalk} strokeWidth="2.3" fill="none" strokeLinecap="round"/>)}
    {stems.map(({left,tip,angle,color},i)=><g key={i} transform={`translate(${left} ${tip}) rotate(${angle}) scale(${growth*(1-tilt/350)} ${growth})`}>
      {state==="dead" ? <path d="M0 0Q-9-10 2-19Q7-11 0 0" fill="#976340"/> :
        <Blade seat={seat} color={color} vein={veins}/>}
      {state === "thirsty" && <path d="M0 0L-6-13L0-20Z" fill="#e5e48b" opacity=".65"/>}
    </g>)}
  </svg>;
}
