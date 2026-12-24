import {useId} from "react";
import type {Paint,StreetHome} from "./facade";

// Same gable, side wall and joinery as the miniature, projected into the street.
export function Cottage({paint,home,night}:{paint:Paint;home:StreetHome;night:boolean}){
  const id=useId();
  const flat=paint.shape==="rij";
  const straw=paint.shape==="land";
  const rise=straw?66:paint.shape==="dertig"?34:54;
  const trim=straw?"#70422e":"#fff1cc";
  const tile=straw?"#c79243":"#c45b38";
  return <g transform="translate(386 120)">
    <defs>
      <linearGradient id={id} x2=".15" y2="1">
        <stop stopColor="#462535" stopOpacity=".44"/><stop offset=".46" stopColor="#ffe5a0" stopOpacity=".12"/>
        <stop offset="1" stopColor="#492c25" stopOpacity=".26"/>
      </linearGradient>
    </defs>
    <ellipse cx="100" cy="99" rx="123" ry="15" fill="#245541" opacity=".35"/>
    <path d="M0 0H136V102H0Z" fill={paint.front}/>
    <path d="M136 0l49-25V75l-49 27Z" fill={paint.side}/>
    <path d="M0 0H136V102H0ZM136 0l49-25V75l-49 27Z" fill={'url(#'+id+')'}/>
    <path fill="#945e45" d="M0 84h136v18H0Z"/>
    {Array.from({length:16},(_,i)=><rect key={i} x={i%8*17} y={85+Math.floor(i/8)*8} width="16" height="7" rx="2" fill={i%3?"#d69d76":"#efc596"}/>)}
    <path d="M3 0V88M133 0V88M48 0V87M88 0V87M0 11H136" stroke={trim} strokeWidth="5"/>
    {flat?<g>
      <path d="M-6-8l47-23h150v12L141 5H-6Z" fill="#324653"/>
      <path d="M12-8V-48H116l21 21v19" fill={paint.front}/>
      <path d="M8-47h111M18-27h90" stroke="#334659" strokeWidth="10"/>
    </g>:<g>
      <path d={`M0 0L68 -${rise} 136 0Z`} fill={paint.front}/>
      <path d={`M68 -${rise}l49-22 77 ${rise+3} -52 27Z`} fill={tile}/>
      {Array.from({length:8},(_,i)=><path key={i} d={`M${73+9*i} ${-rise+4+(rise+4)*i/8}l48 -23`} stroke={straw?"#98642e":"#8e3f2e"} strokeWidth="3"/>)}
      <path d={`M-8 3L68 -${rise} 143 4l50-24M68 -${rise}l51-23`} stroke="#78422c" strokeWidth="10" fill="none" strokeLinejoin="round"/>
      <path d={`M-8 0L68 -${rise+3} 143 1`} stroke={trim} strokeWidth="4" fill="none"/>
      <circle cx="68" cy={-rise*.4} r="11" fill={night?"#ffc764":"#89c4cc"} stroke={trim} strokeWidth="4"/>
      <path d={`M68 -${rise*.4+10}v20m-10-10h20`} stroke={trim} strokeWidth="2"/>
      <path d={`M140 -${rise*.6}v-31h18v46Z`} fill="#9f4f3c"/>
      <path d={`M137 -${rise*.6+30}h24`} stroke="#d48857" strokeWidth="7"/>
    </g>}
    <path d="M52 102V28H84V102" fill={paint.door} stroke="#77402e" strokeWidth="5"/>
    <path d="M57 37h22v16H57Z" fill={night?"#ffc465":"#9eced2"}/>
    <circle cx="78" cy="73" r="3" fill="#ffc862"/>
    {[9,94,142].map((x,i)=><g key={x} transform={`translate(${x} ${i===2?15:26}) skewY(${i===2?-26:0})`}>
      <rect width="33" height="41" rx="2" className="litPane" fill={night?"#ffbd67":"#76aab7"} stroke="#ffefc8" strokeWidth="4"/>
      {paint.curtain&&<path d="M2 2H12L4 36H2ZM31 2H21L29 36H31Z" fill={paint.curtain}/>}
      <path d="M16 0v41M0 17h33" stroke="#fff3d9" strokeWidth="3"/>
      {home.windows[[9,36,63][i]]&&<path d="M18 39Q-4 22 16 31Q30 17 18 39" fill="#316c55"/>}
      {i!==2 && paint.box!=="vrij" && <g>
        <path d="M-3 39h40l-4 12H1Z" fill="#a14e32"/>
        {[0,8,16,24,32].map((u,j)=><circle key={u} cx={u} cy={38-j%2*3} r="6" fill={j%2?"#386840":"#86ac48"}/>)}
        {paint.box==="bloei"&&<path d="M1 35h5m7-4h6m7 4h6" stroke="#ffbb44" strokeWidth="6"/>}
      </g>}
    </g>)}
    <path d="M42 113l16-11h21l17 11Z" fill="#f6cd8a"/>
  </g>;
}
