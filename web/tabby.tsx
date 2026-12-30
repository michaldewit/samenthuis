import type { Pose } from "./vitality";

const poses = {
  sleeping:     { x:34, y:61, angle:-14, eyes:"M-13 0Q-9 5-5 0M5 0Q9 5 13 0", back:"M17 79C8 41 82 23 89 67Q90 85 17 79", tail:"M83 60Q107 89 48 80" },
  satisfied:    { x:43, y:35, angle:6, eyes:"M-14 2Q-9-6-4 2M4 2Q9-6 14 2", back:"M23 79Q19 22 56 37Q78 44 79 80Z", tail:"M69 77Q100 82 88 53" },
  judging:      { x:39, y:43, angle:0, eyes:"M-15-2L-4 0M4 0L15-2", back:"M18 79Q23 26 69 51Q86 61 83 79Z", tail:"M77 77Q99 74 89 32Q87 21 95 20" },
  disappointed: { x:32, y:56, angle:-10, eyes:"M-14 3L-5-1M5-1L14 3", back:"M16 78C31 30 74 27 87 74Q85 84 16 78", tail:"M78 75Q102 87 54 80" },
  dramatic:     { x:48, y:33, angle:12, eyes:"M-15 0L-5 3L-13 6M15 0L5 3L13 6", back:"M26 80Q21 24 59 39Q75 49 74 80Z", tail:"M69 76Q99 58 82 26" },
  impressed:    { x:44, y:32, angle:-5, eyes:"M-15-7L-6-9M6-9L15-7", back:"M20 80Q24 21 58 39Q81 60 75 80Z", tail:"M69 77Q98 81 88 39Q85 24 93 27" },
  curious:      { x:31, y:47, angle:-23, eyes:"M-13-7L-6-9M6-9L13-6", back:"M20 81Q26 35 66 42Q82 46 86 79Z", tail:"M78 66Q95 51 84 24Q79 10 68 20" },
};

export function SceneTabby({ pose = "sleeping", className = "sillCat" }: { pose?: Pose; className?: string }) {
  const p = poses[pose];
  const fur = "#9c7c60", stripe = "#5a463a", cream = "#f3dfbd";
  const wide = pose==="curious" || pose==="impressed";
  return <svg className={className} width="104" height="92" viewBox="0 0 104 92" aria-hidden="true" data-expression={pose} data-cat="cyperse">
    <ellipse cx="54" cy="81" rx="45" ry="5" fill="#77492b" opacity=".2"/>
    <path d={p.tail} stroke={fur} fill="none" strokeWidth="10" strokeLinecap="round"/>
    <path d={p.back} fill={fur}/>
    <path d={p.tail} stroke={stripe} fill="none" strokeWidth="10" strokeDasharray="3 7" opacity=".82"/>
    <path d="M45 70q-2-9-7-14m16 13q0-10-5-17m13 16q0-9-4-14m12 16q1-6-2-12"
      stroke={stripe} strokeWidth="3.5" strokeLinecap="round" fill="none"/>
    <path d={`M${p.x-13} ${p.y+9}q13 9 26 0q-3 16-13 23q-8-5-13-23`} fill={cream}/>
    <path d="M19 81Q25 69 35 81ZM37 81Q44 69 53 81Z" fill={cream}/>
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}>
      <path d="M-21-6L-21-24L-8-14Q0-16 8-14L21-24L21-6C32 26-32 26-21-6" fill={fur}/>
      <path d="M-18-9L-18-18L-12-13M18-9L18-18L12-13" fill="#e8a593"/>
      <path d="M-8-11l4 6 4-5 4 5 4-6M-19-3l5 3m28 0l5-3"
        stroke={stripe} strokeWidth="2.3" strokeLinecap="round" fill="none"/>
      <path d="M0-3Q-2 6-12 10Q0 21 12 10Q3 7 0-3" fill={cream}/>
      {(wide || pose==="judging") && [-9,9].map(x=><g key={x}>
        <ellipse cx={x} cy="1" rx="5.2" ry={wide?6:2.7} fill="#ffd777"/>
        <ellipse cx={x-1} cy="1" rx={wide?3.6:1.3} ry={wide?5:2.6} fill="#152944"/>
        {wide && <circle cx={x} cy="-1" r="1.4" fill="white"/>}
      </g>)}
      <path d={p.eyes} stroke={stripe} strokeWidth="2.4" strokeLinecap="round" fill="none"/>
      <path d="M-3 5H3L0 8Z" fill="#bd6c5d"/>
      {pose==="dramatic" ? <ellipse cy="12" rx="4" ry="4.6" fill="#9d4851"/> :
        <path d="M-4 10Q-1 12 0 8Q1 12 4 10" stroke="#493945" strokeWidth="1.4" fill="none"/>}
      <path d="M-13 6L-26 4M-13 9L-25 12M13 6L26 4M13 9L25 12" stroke="#fff5de" strokeWidth="1.4"/>
    </g>
    {pose==="dramatic" && <path d="M24 61L11 37M71 62L77 38" stroke={fur} strokeWidth="11" strokeLinecap="round"/>}
    {pose==="curious" && <path d="M49 68Q44 80 9 79" stroke={cream} strokeWidth="6" strokeLinecap="round" fill="none"/>}
  </svg>;
}

