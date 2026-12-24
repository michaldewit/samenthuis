// Distant scenery continues past the edges of the three-dimensional garden.
export function Meadow({autumn}:{autumn:boolean}) {
  return <svg aria-hidden="true" className="meadow" viewBox="0 0 460 540" preserveAspectRatio="none">
    <path fill="#81a49a" d="M0 181Q73 156 214 203T460 154V540H0Z"/>
    <path fill="#acc675" d="M460 197Q321 166 214 206T0 176V540H460Z"/>
    <path fill="#94b96b" d="M0 203Q58 188 274 237T460 192V540H0Z"/>
    {Array.from({length:36},(_,i)=><ellipse key={i} cx={i*13} cy={195+22*Math.sin(i*.23)}
      rx={6+i%8} ry={13+i%5*3} fill={(autumn?["#ba7135","#e19544","#ab763c"]:["#648d5d","#719c64","#5e8967"])[i%3]}/>)}
    <path fill="#b4c974" d="M0 196Q137 236 271 202T460 202V540H0Z"/>
    <path fill="#98b961" d="M0 230Q107 218 267 241T460 219V540H0Z"/>
    <path fill="#7ca75b" d="M0 424Q113 390 283 426T460 396V540H0Z"/>
    <path fill="#628e57" d="M0 446Q73 457 243 441T460 433V540H0Z"/>
    {Array.from({length:75},(_,i)=>{
      const x=(i*67)%460,y=390+i*47%156;
      return <g transform={`translate(${x} ${y})`} key={i}>
        <path d="M0 0Q-7 -3 -6 -7Q-2 -8 0 0Q4 -10 8 -6Q7 -1 0 0" fill={i%2?"#aec755":"#517c4d"}/>
        {i%3===0&&<circle cy="-6" r="2.6" fill={i%2?"#ffe2aa":"#f4ad44"}/>}
      </g>;
    })}
  </svg>;
}
