export const seasonalArt = [
 "tulp","hyacint","narcis","lentevlag","zonnebloem","citrus","lavendel","zomerstoel",
 "pompoen","herfstblad","herfstlamp","amaryllis","miniatuurboom","lichtjes",
];

export function SeasonArt({ item }: {item:string}){
 return <svg viewBox="0 0 80 68" aria-hidden="true" className="seasonArt">
  <ellipse cx="39" cy="62" rx="29" ry="4" fill="#294f4928"/>
  {item==="pompoen" ? <><ellipse cx="38" cy="46" rx="25" ry="15" fill="#e5974e"/><ellipse cx="38" cy="46" rx="12" ry="15" fill="#edab5e"/><path d="M38 32q-1-8 6-9" fill="none" stroke="#466d54" strokeWidth="4"/></> :
   ["miniatuurboom","citrus"].includes(item) ? <><path d="M37 34h6v25h-6Z" fill="#916849"/>{item==="miniatuurboom"?<path d="M40 4 23 28h9L19 44h42L48 28h9Z" fill="#368365"/>:<><circle cx="40" cy="24" r="20" fill="#62a165"/><g fill="#eaa545"><circle cx="31" cy="17" r="4"/><circle cx="46" cy="13" r="4"/><circle cx="51" cy="28" r="4"/><circle cx="34" cy="31" r="4"/></g></>}</> :
   ["lichtjes","lentevlag"].includes(item) ? <><path d="M9 18q31 40 63 0" stroke="#48667c" fill="none" strokeWidth="3"/>{[15,26,40,54,66].map((x,i)=><path key={x} d={`M${x} ${19+12*Math.sin(i*.8)}v13l7-4Z`} fill={i%2?"#d48779":"#f4c968"}/>)}</> :
   item==="zomerstoel" ? <path d="M20 16h7l9 21h28v6H54l9 18h-6L46 43H33L22 61h-6l13-22Z" fill="#bc845c"/> :
   item==="herfstlamp" ? <><path d="M29 26h23l4 30H24Z" fill="#b36f55"/><rect x="31" y="34" width="18" height="16" rx="4" fill="#ffd28b"/><path d="M34 26q-1-15 5-15 8 0 7 15" fill="none" stroke="#725344" strokeWidth="3"/></> :
   <>{[24,41,57].map((x,i)=>{
    const y=15+i*6;
    const fill=item==="lavendel"||item==="hyacint"?"#9979ad":item==="herfstblad"?"#cc8052":item==="narcis"||item==="zonnebloem"?"#edb848":item==="amaryllis"?"#bd526d":"#dd687f";
    return <g key={x}><path d={`M39 59Q${x} 46 ${x} ${y}m3 19q13-8 13-2-4 7-13 7`} fill="none" stroke="#4e926e" strokeWidth="2"/>
     {item==="hyacint"||item==="lavendel"?[0,4,8,12].map(n=><ellipse key={n} cx={x+(n%8?2:-2)} cy={y+n} rx="4" ry="3" fill={fill}/>):<path d={`M${x} ${y+9}q-13-3-8-14l6 3 3-7 4 6 6-2q3 11-11 14`} fill={fill}/>}
    </g>;
   })}</>}
 </svg>;
}
