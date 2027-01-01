import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {project as overview, percent, outline, trace, round, room, upperRooms, familyProjection, depth, bounds, detailCamera, projector, detailLandmarks} from "./projectie.mjs";

import {drawFamilyShell, familyShell, shellFaces, shellStage} from "./gezinswoning-casco.mjs";

import {compactShell, compactOpenSill, compactLowerFlight, stairTurn, compactUpperFlight} from "./compact-casco.mjs";

const out=process.argv[2];
if (!out) throw new Error("Geef een map voor beeldplaat, uitsneden en meetpunten.");
mkdirSync(out,{recursive:true});
const save=(name,text)=>writeFileSync(join(out,name),text);
const ink="#785744";
let project=overview;
let painted=false;
const textureDir=process.argv[3];
const textureFiles=["eiken","kalk","linnen","steen"];
const textures=textureDir ? Object.fromEntries(textureFiles.map(id=>[
  id,readFileSync(join(textureDir,id+".jpg")).toString("base64"),
])) : {};
function material(fill) {
  if (fill.startsWith("url(#wall")) return "kalk";
  if (oak.includes(fill) || plankColors.includes(fill) || fill==="#d6af7d" || fill==="#d6b892") return "eiken";
  if (linen.includes(fill) || sage.includes(fill) || ["#ecd9af","#e3c790","#c5b58f","#b2b79a"].includes(fill)) return "linnen";
  if (brick.includes(fill) || familyBrick.includes(fill)) return "steen";
}
const planeAxes=[[0,1],[0,2],[1,2]];
function grains() {
  const origin=project([0,0,0]);
  return planeAxes.flatMap(([a,b],plane)=>{
    const axes=[a,b].flatMap(axis=>project([0,1,2].map(n=>n===axis?1.12:0)).map((v,i)=>round(v-origin[i])));
    return textureFiles.map(id=>`<pattern id="grain-${plane}-${id}" width="1" height="1" patternUnits="userSpaceOnUse" patternTransform="matrix(${axes.join(" ")} 0 0)"><image width="1" height="1" href="data:image/jpeg;base64,${textures[id]}"/></pattern>`);
  }).join("");
}
const fmt=point=>project(point).map(round).join(" ");
function poly(points,fill,stroke=ink,width=.9) {
  const alpha=/^#[0-9a-f]{8}$/i.test(fill) ? parseInt(fill.slice(7),16)/255 : 1;
  const d="M"+points.map(fmt).join(" ")+"Z";
  const face=`<path d="${d}" fill="${alpha===1 ? fill : fill.slice(0,7)}" fill-opacity="${alpha}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const textile=painted && material(fill);
  if (!textile || alpha!==1) return face;
  const plane=planeAxes.findIndex((_,i)=>points.every(point=>point[[2,1,0][i]]===points[0][[2,1,0][i]]));
  return plane<0 ? face : face+`<path d="${d}" fill="url(#grain-${plane}-${textile})" opacity="${textile==="kalk"?.35:.32}" style="mix-blend-mode:multiply"/>`;

}
const line=(p,c=ink,w=.9)=>`<path d="M${p.map(fmt).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const xy=(x,y,z,w,d)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
const xz=(x,y,z,w,h)=>[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]];
const yz=(x,y,z,d,h)=>[[x,y,z],[x,y+d,z],[x,y+d,z+h],[x,y,z+h]];
const oak=["#d7aa73","#b27d50","#96704f"];
const lime=["#f7e7ca","#e3c8a0","#c7a784"];
const sage=["#a8ad8c","#8d9578","#737b60"];
const linen=["#f5e2c0","#ded0ac","#b9ad8b"];
const brick=["#bd876e","#a96754","#925b4c"];
const plankColors=["#deba8b","#d9b17c","#d3aa78","#e5c195","#dcb684"];
const familyBrick=["#c4aa8d","#b09a80","#baa286","#b09a7d","#ad947b","#a08c77"];
const tile=["#ca8667","#b36c55","#8f5449"];
function box(x,y,z,w,d,h,[top,front,side]) {
  return poly(xz(x,y,z,w,h),front)+poly(yz(x+w,y,z,d,h),side)+poly(xy(x,y,z+h,w,d),top);
}
function softEllipse([x,y,z],rx,ry,fill) {
  const p = Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return [x+rx*Math.cos(a),y+ry*Math.sin(a),z];});
  return poly(p,fill,"none");
}
const mix=(colors,n)=>colors[n%colors.length];
function planks(x,w,z,d=depth) {
  let art=poly(xy(x,0,z,w,d),"#d6af7d");
  for (let row=0;row<Math.floor(d/.3);row++) {
    const y=row*.3;
    art+=poly(xy(x,y,z,w,.3),mix(plankColors,row*7),"#a7815f",.43);
    for(let p=(row%3)*.47+.32;p<w;p+=1.57) art+=line([[x+p,y,z],[x+p,y+.3,z]],"#aa7e51",.54);
    for(let j=0;j<6;j++){
      const p=x+(.43+((row+1)*(j+3)*13%71)/86)*(w-.6);
      art+=line([[p,y+.055*(j+1),z],[Math.min(x+w-.06,p+.34+j*.02),y+.054*(j+1),z]],"#aa825e",.27);
    }
  }
  return art;
}
function rug(x,y,z,w,d) {
  let art=poly(xy(x,y,z,w,d),"#e3c790","#a88261",1.15);
  art+=poly(xy(x+.09,y+.09,z,w-.18,d-.18),"#ecd9af","#aa8367",.65);
  for(let i=1;i<=8;i++) {
    const t=w*i/9;
    art+=line([[x+t-.12,y+.1,z],[x+t,y+.25,z],[x+t+.12,y+.1,z]],"#ae7860",.95);
    art+=line([[x+t-.12,y+d-.1,z],[x+t,y+d-.25,z],[x+t+.12,y+d-.1,z]],"#ae7860",.95);
  }
  for(let i=1;i<31;i++) art+=line([[x+w*i/31,y,z],[x+w*i/31,y-.055,z]],"#ad8f6b",.6);
  return art;
}
function frame(x,y,z,w,h) {
  return poly(xz(x,y,z,w,h),"#af8a63")+poly(xz(x+.055,y-.012,z+.055,w-.11,h-.11),"#e4c495")+
    poly(xz(x+.09,y-.015,z+.09,w-.18,h-.18),"#b5bc96")+
    poly([[x+.10,y-.017,z+.12],[x+w-.1,y-.017,z+.11],[x+w-.1,y-.017,z+h*.57],[x+.32,y-.017,z+h*.33]],"#8f9e79","none");
}
function glazedWall(x) {
  let art=poly(yz(x,2.41,.91,1.45,1.45),"#ae8058");
  art+=poly(yz(x+.021,2.48,.99,1.31,1.27),"#e8d4a0");
  art+=poly(yz(x+.026,2.54,1.06,1.19,1.13),"#afc4ad");
  art+=poly([[x+.027,2.54,1.06],[x+.027,3.73,1.06],[x+.027,3.73,1.58],[x+.027,2.91,1.24]],"#879e7d","none");
  for(const y of [2.54,2.936,3.332,3.73]) art+=line([[x+.029,y,1.06],[x+.029,y,2.21]],"#f8e3be",3.4);
  art+=line([[x+.03,2.54,1.72],[x+.03,3.73,1.72]],"#e6c79f",3.3);
  art+=box(x,2.42,1.05,.34,1.44,.07,linen);
  return art;
}
function roomShell(x,width,leftWall,full) {
  let art=full ? box(x,-.035,-.15,width,depth+.035,.15,oak) : "";
  art+=planks(x,width,0);
  art+=poly(xz(x,4.26,0,width,2.62),"url(#wall)");
  if (leftWall) art+=poly(yz(x,0,0,4.26,2.62),"url(#wallside)");
  art+=poly(xz(x,4.24,0,width,.11),x<1?"#ba9a76":"#b49773");
  if (leftWall) art+=poly(yz(x+.01,0,0,4.25,.11),"#ab8a69");
  return art;
}
const shadow=(p,w,d)=>softEllipse(p,w,d,"#80614638");
const knob=point=>{
  const [cx,cy]=project(point).map(round);
  return `<circle cx="${cx}" cy="${cy}" r="2.2" fill="#c49c63" stroke="#806045" stroke-width=".55"/>`;
};
function living(full=false) {
  let a=roomShell(.18,4,true,full);
  a+=glazedWall(.19);
  a+=frame(1.22,4.23,1.58,.71,.51)+frame(2.02,4.23,1.68,.38,.37);
  a+=rug(1.31,.84,.014,2.63,2.26);
  a+=shadow([2.55,3.52,.018],1.24,.64);
  for(const x of [1.55,3.35]) for(const y of [3.09,3.75]) a+=box(x,y,0,.083,.08,.15,oak);
  a+=box(1.48,3.03,.14,2.1,.9,.31,sage);
  a+=box(1.5,3.74,.45,2.07,.21,.55,sage);
  for(const x of [1.72,2.55]) {
    a+=box(x,3.08,.45,.78,.65,.11,["#b2b79a","#a1a887","#838c72"]);
    a+=line([[x+.04,3.10,.55],[x+.74,3.10,.55]],"#6a755e",.5);
  }
  a+=box(1.48,3.05,.13,.22,.86,.55,sage)+box(3.36,3.05,.13,.22,.87,.55,sage);
  a+=box(1.84,3.57,.56,.46,.12,.34,["#e1ad7d","#bf8459","#aa754f"]);
  a+=box(2.85,3.62,.56,.36,.13,.29,linen);
  a+=poly([[3.35,3.14,.68],[3.57,3.14,.68],[3.57,3.69,.68],[3.35,3.69,.68]],"#debca6","#a08066",.55);
  for(let i=0;i<7;i++) a+=line([[3.35,3.16+i*.07,.68],[3.57,3.16+i*.07,.68],[3.57,3.16+i*.07,.45]],"#9d735c",.47);
  a+=shadow([.85,3.8,.016],.5,.38)+box(.37,3.64,.13,.78,.53,.91,oak);
  for(const z of [.3,.57,.83]){
    a+=poly(xz(.41,3.635,z,.69,.18),"#bc905f","#9b704b",.7)+knob([.746,3.63,z+.1]);
  }
  a+=box(.52,3.83,1.04,.21,.19,.035,oak);
  a+=box(.60,3.89,1.07,.04,.04,.37,oak);
  a+=poly([[.4,3.83,1.36],[.77,3.83,1.36],[.71,3.83,1.64],[.46,3.83,1.64]],"#f1d598","#9e784d",1);
  a+=shadow([2.52,1.86,.018],.7,.45);
  for(const [x,y] of [[2,1.64],[3.02,1.67],[2.19,2.13],[2.87,2.13]])a+=box(x,y,.02,.07,.074,.37,oak);
  a+=softEllipse([2.54,1.93,.43],.71,.46,"#926643")+softEllipse([2.54,1.93,.47],.71,.46,"#c49466");
  a+=line([[2.06,1.82,.471],[2.96,1.82,.471]],"#935e3f",.55);
  a+=box(2.34,1.82,.47,.29,.23,.04,["#be7b58","#9b533e","#884e3e"]);
  a+=box(2.53,2.00,.48,.23,.17,.038,["#d3bc8a","#a78358","#806b51"]);
  return a;
}
const cabinet=["#bcc0a4","#8a987b","#75846c"];
function kitchen(full=false, furnished=false) {
  let a=roomShell(4.28,3.82,full,full);
  if(furnished) {
    a+=frame(7.06,4.22,1.93,.83,.63);
    a+=line([[7.475,4.20,2],[7.475,4.20,2.49]],"#f2deba",2.2);
    a+=line([[7.13,4.20,2.26],[7.81,4.20,2.26]],"#f2deba",2.2);
    a+=shadow([7.17,1.22,.014],.38,.34);
    for(const [x,y] of [[7.04,1.08],[7.29,1.09],[7.04,1.35],[7.29,1.35]]) {
      a+=box(x,y,0,.045,.045,.44,oak);
    }
    a+=softEllipse([7.18,1.22,.44],.24,.23,"#9f6b45")+softEllipse([7.18,1.22,.48],.24,.23,"#cd9a64");
    a+=line([[7.03,1.22,.482],[7.33,1.22,.482]],"#a7744d",.6);
  }
  for(let row=0;row<4;row++) for(let col=0;col<14;col++){
    a+=poly(xz(4.39+col*.25,4.232,.93+row*.13,.25,.13),
      mix(["#f0ddbb","#e6ceb0","#eddbc0"],col+row*2),"#c9ac8d",.48);
  }
  a+=shadow([6.24,3.6,.017],1.76,.58);
  a+=box(4.48,3.35,.08,3.23,.76,.78,cabinet);
  a+=box(4.44,3.31,.86,3.34,.84,.06,oak);
  for(const x of [5.37,6.02,6.7,7.22]){
    a+=poly(xz(x,3.339,.16,.46,.57),"#9aa589","#697b63",.74);
    a+=knob([x+.39,3.331,.68]);
  }
  a+=poly(xz(4.56,3.334,.15,.68,.65),"#777c6d","#545c55",1.2);
  a+=poly(xz(4.59,3.326,.2,.62,.5),"#878b79","#5a655a",.6);
  a+=line([[4.65,3.318,.726],[5.14,3.318,.726]],"#c1bc9b",3.2);
  a+=box(5.63,3.37,.84,.68,.56,.09,["#eedec4","#e2c7a8","#b99a7f"]);
  a+=poly(xy(5.72,3.46,.935,.49,.36),"#afaa8b","#f6e6ce",2);
  a+=line([[5.98,3.90,.93],[5.98,3.90,1.18],[5.98,3.76,1.18],[5.98,3.73,1.11]],"#936e46",3);
  a+=box(6.78,3.6,.922,.34,.32,.035,oak);
  a+=box(5.02,3.84,1.63,2.77,.44,.075,oak);
  a+=box(5.05,3.91,2.03,1.66,.35,.49,oak);
  for(const x of [5.11,5.65,6.19]){
    a+=poly(xz(x,3.898,2.09,.46,.36),"#c49b6e","#9f7250",.8)+knob([x+.39,3.89,2.17]);
  }
  for(let i=0;i<3;i++) a+=softEllipse([7.27,3.95,1.73+i*.032],.24,.16,"#e4c69e");
  a+=box(7.78,3.58,0,.17,.6,.9,oak);
  return a;
}
function topRooms() {
  // The cut leaves a rear landing. The full ground floor is visible below it.
  let art=poly(xy(.18,2.37,2.68,7.92,1.89),"#c7a979");
  for(let y=2.52;y<4.2;y+=.29)art+=line([[.18,y,2.681],[8.1,y,2.681]],"#a18462",.65);
  art+=poly(xz(.18,4.26,2.68,7.92,2.53),"url(#wall)");
  art+=poly(yz(.18,2.37,2.68,1.89,2.53),"url(#wallside)");
  art+=box(3.95,3.8,2.68,.14,.46,2.53,lime);
  return art;
}
function bedroom() {
  const floor=2.69;
  let a=shadow([1.7,3.36,floor],1.3,.76);
  a+=rug(.63,2.53,floor+.012,2.5,1.40);
  for(const p of [[.91,2.86],[2.83,2.86],[.91,3.88],[2.83,3.88]]) {
    a+=box(...p,floor,.075,.075,.17,oak);
  }
  a+=box(.81,2.76,floor+.16,2.22,1.27,.23,oak);
  a+=box(.85,2.78,floor+.38,2.14,1.21,.16,linen);
  a+=box(.8,2.76,floor+.15,.14,1.27,.79,oak);
  a+=box(.96,3.50,floor+.54,.53,.38,.11,linen);
  a+=box(.95,2.92,floor+.54,.54,.38,.125,linen);
  a+=box(1.49,2.81,floor+.53,1.49,1.15,.065,["#c5b58f","#ae9469","#9f8761"]);
  a+=poly(xy(2.53,2.80,floor+.596,.36,1.17),"#9fa98a","#737e60",.65);
  for(let i=0;i<9;i++) {
    const y=2.83+i*.125;
    a+=line([[2.55,y,floor+.599],[2.87,y,floor+.599]],"#788269",.52);
  }
  a+=box(3.23,3.68,floor+.08,.61,.45,.61,oak);
  for(const z of [floor+.23,floor+.45]){
    a+=poly(xz(3.27,3.671,z,.51,.15),"#ba9267","#9b704b",.66)+knob([3.53,3.66,z+.08]);
  }
  a+=frame(1.84,4.233,4.18,.88,.47);
  return a;
}
function compactStairs() {
  const flight=compactUpperFlight();
  const [x,y,z,width]=flight[0];
  const rim=x+width;
  const {landing,floors:[,floor]}=compactShell;
  const stringer=[[rim,y,z-.13],[rim,landing,floor-.17],[rim,landing,floor-.27],[rim,y,z-.24]];
  return poly(stringer,"#96704f")+flight.map(step=>box(...step,oak)).join("");
}
function compactStaircase() {
  const {x,y,z,width,depth}=stairTurn;
  const front=y-depth;
  const steps=compactLowerFlight();
  const [start]=steps[0];
  const stringer=[[start,front,0],[x,front,z-.10],[x,front,z-.24],[start,front,0]];
  const support=box(x+width-.105,front+.095,0,.09,.09,z-.11,oak);
  return support+poly(stringer,"#96704f")+steps.map(step=>box(...step,oak)).join("")+
    box(x,front,z-.12,width,depth,.12,oak)+compactStairs();
}
function landing(whole=false,compact=true) {
  const floor=2.69;
  let a=rug(4.67,2.63,floor+.012,2.63,.68);
  if (whole && compact) a+=compactStairs();
  if (whole && !compact) for(let i=0;i<8;i++) a+=box(6.0,.27+i*.248,floor-1.43+i*.173,1.04,.25,.18,oak);
  a+=box(7.12,3.81,floor+.08,.69,.34,.54,oak);
  if (compact) {
    const rails=[[5.47,5.99],[7.07,7.38]];
    for(const [left,right] of rails) {
      for(const x of [left,(left+right)/2,right-.075]) a+=box(x,2.49,floor,.075,.085,.64,oak);
      a+=box(left,2.49,floor+.64,right-left,.087,.07,oak);
      for(let x=left+.18;x<right-.08;x+=.22) a+=box(x,2.51,floor+.06,.028,.035,.59,oak);
    }
  } else {
    for(const x of [5.47,6.39,7.31]) a+=box(x,2.49,floor,.075,.085,.64,oak);
    a+=box(5.47,2.49,floor+.64,1.91,.087,.07,oak);
    for(const x of [5.7,5.95,6.17,6.64,6.91,7.12]) a+=box(x,2.51,floor+.06,.028,.035,.59,oak);
  }
  a+=poly(xz(5.73,4.23,floor,.91,1.96),"#d6bd94","#9f815e",1.6);
  a+=poly(xz(5.81,4.215,floor+.13,.74,1.75),"#e8d4aa","#ac8d61",.74);
  a+=poly(xz(5.93,4.204,floor+.28,.49,.60),"#ddc39b","#bc9b70",.56);
  a+=poly(xz(5.93,4.204,floor+1.03,.49,.60),"#ddc39b","#bc9b70",.56);
  a+=knob([6.39,4.195,floor+.92]);
  return a;
}
function masonry() {
  let a=poly(yz(8.15,0,0,depth,5.29),"#9b6958");
  for(let row=0;row<36;row++) {
    const z=row*.146;
    const offset=row%2 ? -.23 : 0;
    for(let start=offset,i=0;start<depth;start+=.47,i++){
      const y=Math.max(0,start), d=Math.min(depth,start+.47)-y;
      if(d>0) a+=poly(yz(8.153,y,z,d,.146),mix(["#9e6654","#a67560","#b17a66","#ad725b","#966451"],row*13+i*3),"#dec2a3",.55);
    }
  }
  return a;
}
function roof(open=false) {
  const a=[[0,-.1,5.28],[8.24,-.1,5.28],[8.24,2.35,6.87],[0,2.35,6.87]];
  const b=[[8.24,-.1,5.28],[8.24,2.35,6.87],[8.24,4.43,5.28]];
  let art=poly(b,"#aa6b55",ink,1.5);
  if (!open) art+=poly(a,"#b87358",ink,2);
  for(let r=open ? 9 : 0;r<12;r++){
    const at=i=>[-.1+2.45*i/12,5.28+1.59*i/12];
    const [yf,zf]=at(r),[yb,zb]=at(r+1);
    for(let i=0;i<26;i++){
      const x=Math.max(0,(i-(r%2)*.5)*.33), t=Math.min(8.24,x+.33);
      if(t<=x) continue;
      art+=poly([[x,yf,zf],[t,yf,zf],[t,yb,zb],[x,yb,zb]],
        mix(["#ba7359","#c78265","#aa6652","#cf8868","#bd7a60","#b06d57"],r*17+i*7),"#7a503e",.51);
      if(i%2===0) art+=line([[x+.03,yf,zf+.016],[x+.06,yb,zb+.016]],"#e9aa7e",.66);
    }
  }
  art+=box(.8,2.40,6.65,.43,.38,.68,brick);
  art+=box(.76,2.36,7.33,.52,.45,.09,oak);
  const eave=open ? [1.737,6.472] : [-.14,5.29];
  art+=line([[0,...eave],[8.27,...eave]],"#ebca9c",5.6);
  if(open) art+=line([[8.24,eave[0],eave[1]],[8.24,-.10,5.28]],"#b08c6c",1.45);
  return art;
}
function frontage() {
  let a=poly(xz(0,-.02,0,8.15,5.28),"#aa6f58");
  for(let row=0;row<31;row++){
    for(let j=-1;j<21;j++){
      const x=Math.max(0,(j-(row%2)*.5)*.42), t=Math.min(8.15,(j+1-(row%2)*.5)*.42);
      if(t>x) a+=poly(xz(x,-.024,row*.17,t-x,.17),mix(["#b37761","#ac6f59","#b7826c","#9d6150","#bc816a"],row*11+j+1),"#dfbf9e",.62);
    }
  }
  for(const [x,z,w] of [[.74,1.02,2.15],[.75,3.61,2.0],[4.7,3.61,2.13],[6.42,1.02,.99]]){
    a+=poly(xz(x,-.03,z,w,1.21),"#c8a382",ink,1.3);
    a+=poly(xz(x+.06,-.035,z+.065,w-.12,1.08),"#778a7a","#473f32",.88);
    a+=poly([[x+.07,-.038,z+.08],[x+w-.07,-.038,z+.08],[x+w-.07,-.038,z+.63],[x+.17,-.038,z+.34]],"#a6b29b","none");
    for(const t of [.06,w/2,w-.06])a+=line([[x+t,-.04,z+.065],[x+t,-.04,z+1.15]],"#eaca9c",2.8);
    a+=box(x-.10,-.16,z-.06,w+.2,.23,.07,lime);
  }
  a+=poly(xz(4.51,-.03,0,1.24,2.35),"#e7bf8f",ink,1)+poly(xz(4.58,-.04,.03,1.1,2.22),"#687766",ink,1);
  a+=poly(xz(4.69,-.045,1.50,.88,.56),"#d5bb88",ink,1);
  a+=knob([5.51,-.05,1.04]);
  return a;
}
function ground() {
  let art=softEllipse([4.35,1.54,-.11],5.14,3.08,"#c2a98242");
  art+=box(-.26,-.43,-.22,8.73,4.95,.19,lime);
  for(let i=0;i<19;i++)art+=line([[i*.46-.23,-.43,-.025],[i*.46-.23,0,-.025]],"#a89271",.6);
  art+=line([[-.23,-.18,-.02],[8.44,-.18,-.02]],"#a89271",.7);
  return art;
}
function planting(){
  let a="";
  for(const [b,x] of [[0,.16],[1,7.52]]) {
    a+=shadow([x+.22,-.25,.007],.41,.13);
    for(let i=0;i<42;i++) {
      const px=x+(i*13%37)*.018, py=-.39+(i*7%13)*.027;
      const z=.12+(i*17%41)*.012;
      const reach=Math.sin(i*1.3)*.17;
      a+=line([[px,py,0],[px+reach*.52,py,z*.57],[px+reach,py,z]],mix(["#7a8a53","#667b4d","#7a874f"],i),.83);
      if(i%4===0) {
        for(let petal=0;petal<5;petal++){
          const angle=petal*Math.PI*2/5;
          a+=softEllipse([px+reach+.027*Math.cos(angle),py,z+.027*Math.sin(angle)],.034,.022,
            mix(b===0?["#d6a091","#ba7f78","#e1b4a0"]:["#e1d1a0","#d5b47b","#ead7ac"],petal+i));
        }
      } else {
        a+=poly([[px+reach*.55,py,z*.58],[px+reach,py-.07,z*.83],[px+reach*1.25,py,z],[px+reach,py+.07,z*.83]],
          mix(["#798350","#9da474","#849067","#a1a77a"],i),"#6e754e",.4);
      }
    }
  }
  return a;
}
const livingArt=living();
const kitchenArt=kitchen();
const downstairs=livingArt+kitchenArt+box(4.16,3.96,0,.105,.28,2.62,lime);
function compactOpenRoof() {
  const {width,depth,eave,ridge:[ry,rz]}=compactShell;
  const back=(x,t)=>[x,ry+(depth-ry)*t,rz-(rz-eave)*t];
  const cutY=ry-.32, cutZ=rz-.32*(rz-eave)/ry;
  let art=poly([back(0,0),back(width,0),back(width,1),back(0,1)],"#b58f6e");
  for(let t=.1;t<1;t+=.10) art+=line([back(0,t),back(width,t)],"#987356",.88);
  for(let x=.24;x<width;x+=.61) {
    art+=poly([back(x,0),back(x+.115,0),back(x+.115,1),back(x,1)],"#987151");
    art+=poly([[x,cutY,cutZ-.12],[x+.115,cutY,cutZ-.12],back(x+.115,0),back(x,0)],"#a57b56");
    art+=poly(xz(x,cutY,cutZ-.13,.115,.115),"#e8c093");
  }
  art+=poly([[0,cutY,cutZ],[width,cutY,cutZ],back(width,0),back(0,0)],"#b87658");
  for(let x=0;x<width;x+=.33) art+=line([[x,cutY,cutZ],back(x,0)],"#88533f",.8);
  art+=line([[0,cutY,cutZ-.02],[width,cutY,cutZ-.02]],"#deb184",3.7);
  // Keep one far bay of the front slope. The exposed timber edge of this bay
  // supplies a full roof section without covering the rooms beneath it.
  const bay=1.24;
  const front=(x,t)=>[x,ry*t,eave+(rz-eave)*t];
  art+=poly([front(0,0),front(bay,0),front(bay,1),front(0,1)],"#b87658");
  for(let row=0;row<8;row++) {
    const t=row/8, next=(row+1)/8;
    for(let column=0;column<4;column++) {
      const x=column*bay/4, right=(column+1)*bay/4;
      art+=poly([front(x,t),front(right,t),front(right,next),front(x,next)],
        mix(["#b87658","#c18568","#a96751","#c58162"],row+column*3),"#94634e",.64);
    }
  }
  art+=line([front(0,0),front(bay,0)],"#d2ab80",3.1);
  const truss=[front(bay,0),front(bay,1),back(bay,1),front(bay,0)];
  art+=line(truss,"#79533c",5.6);
  art+=line(truss.map(([x,y,z])=>[x,y,z+.018]),"#d8ad83",2.1);
  art+=line([front(bay,.56),back(bay,.44)],"#b88660",3);
  art+=box(.8,2.40,6.65,.43,.38,.68,brick);
  return art+box(.76,2.36,7.33,.52,.45,.09,oak);
}
function buildCut(furnishings="") {
  const {width,sill}=compactShell;
  let art=ground()+downstairs+topRooms()+furnishings+
    box(0,2.36,2.53,width,.14,.15,oak);
  for(let x=.3;x<width;x+=.61) art+=box(x,2.28,2.55,.13,.13,.14,oak);
  art+=compactOpenRoof()+poly(compactOpenSill(),"#aa715b");
  for(let y=.42;y<depth;y+=.42) art+=line([[width,y,0],[width,y,sill*.49]],"#d8ae90",.6);
  art+=line([[width,0,sill*.51],[width,depth,sill*.51]],"#d8ae90",.7);
  return art+box(width-.095,0,sill,.105,depth,.04,lime)+planting();
}
const cut=buildCut();
const closed=ground()+masonry()+frontage()+roof()+planting();
const family={
  ...familyProjection,height:7.68,width:8.15,
};
function familySide() {
  let art=poly(yz(family.width,0,0,depth,family.height),"#a08c77");
  for(let row=0;row<41;row++) {
    const offset=row%2 ? -.26 : 0;
    for(let start=offset,i=0;start<depth;start+=.51,i++){
      const y=Math.max(0,start), d=Math.min(depth,start+.51)-y;
      if(d>0) art+=poly(yz(family.width+.003,y,row*.185,d,.185),
        mix(familyBrick.slice(0,5),row*11+i),"#d9c6aa",.51);
    }
  }
  return art;
}
function familyGlazing(x,z,width,height) {
  let art=poly(xz(x,-.024,z,width,height),"#837d71",ink,1.2);
  art+=poly(xz(x+.065,-.034,z+.07,width-.13,height-.14),"#a6b8a5","#6b6b5d",.9);
  art+=poly([[x+.075,-.036,z+.09],[x+width-.074,-.036,z+.09],[x+width-.074,-.036,z+height*.59],
    [x+.33,-.036,z+height*.31]],"#768f80","none");
  for(const t of [.069,width/2,width-.069]) {
    art+=line([[x+t,-.043,z+.07],[x+t,-.043,z+height-.07]],"#ccc2a8",1.8);
  }
  return art+box(x-.05,-.10,z-.06,width+.10,.15,.066,lime);
}
function familyFront() {
  let art=poly(xz(0,0,0,family.width,family.height),"#cbb39a");
  for(let row=0;row<41;row++) {
    const offset=row%2 ? -.23 : 0;
    for(let start=offset,i=0;start<family.width;start+=.46,i++){
      const x=Math.max(0,start), w=Math.min(family.width,start+.46)-x;
      if(w>0) art+=poly(xz(x,-.003,row*.185,w,.185),
        mix(["#d7c0a5","#cfb297","#cca88c","#c3a78d","#d3b79a"],row*9+i),"#ead6b5",.55);
    }
  }
  for(const floor of family.floors) {
    art+=familyGlazing(.67,floor+.63,2.62,1.46);
    art+=familyGlazing(floor===0 ? 6.03 : 4.8,floor+.67,floor===0 ? 1.20 : 2.41,1.42);
  }
  art+=poly(xz(4.40,-.033,0,1.15,2.19),"#698477","#575b50",1.26);
  art+=poly(xz(4.52,-.043,1.22,.90,.79),"#8ea394","#57685d",.95);
  art+=knob([5.39,-.049,1.04]);
  return art;
}
function familyLevel(floor){
  let art=poly(xy(.18,2.25,floor,7.93,2.0),"#d9b183");
  for(let y=2.34;y<4.21;y+=.285) art+=line([[.18,y,floor+.003],[8.1,y,floor+.003]],"#b28a64",.74);
  art+=poly(xz(.18,4.26,floor,7.92,2.43),"url(#wall)");
  art+=poly(yz(.18,2.25,floor,2.01,2.43),"url(#wallside)");
  art+=box(4.15,3.94,floor,.13,.32,2.43,lime);
  return art+box(0,2.23,floor-.085,8.16,.17,.086,lime);
}
function familyRoof(open) {
  const y=open?3.49:-.12;
  return box(-.11,y,family.height-.047,8.36,4.5-y,.15,["#a69b87","#665e54","#766b5e"])+
    line([[-.11,y,family.height+.105],[8.25,y,family.height+.105]],"#b7aa93",2);
}
const familyFrame=content=>`<g transform="translate(${family.origin.join(" ")}) scale(${family.scale})">${content}</g>`;
const familyBase=ground()+familySide();
const familyOpen=familyBase+downstairs+familyLevel(family.floors[1])+familyLevel(family.floors[2])+familyRoof(true)+planting();
const familyClosed=familyBase+familyFront()+familyRoof(false)+planting();
const defs=`<defs>
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f6e4c6"/><stop offset="1" stop-color="#d7b790"/></linearGradient>
<linearGradient id="wallside" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7e9d0"/><stop offset="1" stop-color="#e8cba6"/></linearGradient>
<filter id="paper"><feTurbulence baseFrequency=".72" numOctaves="3" seed="12" type="fractalNoise"/><feColorMatrix type="saturate" values="0"/></filter>
</defs>`;
function svg(content,[x1,y1,x2,y2]=[0,0,1000,1000],ratio=2.5,transparent=false) {
  const width=x2-x1, height=y2-y1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width*ratio)}" height="${Math.round(height*ratio)}" viewBox="${x1} ${y1} ${width} ${height}">
  ${defs}${painted ? `<defs>${grains()}</defs>` : ""}${transparent ? content : `<path fill="#f6efdf" d="M${x1} ${y1}h${width}v${height}h-${width}Z"/>${content}
  <path fill="#b79974" d="M${x1} ${y1}h${width}v${height}h-${width}Z" filter="url(#paper)" opacity=".14" style="mix-blend-mode:multiply"/>`}</svg>`;
}
function floorCorners(x,w) {return xy(x,0,0,w,depth);}
const cameraModel={version:1,rooms:{}};
const landmarks={version:1,rooms:{}};
for (const [kind,scene] of Object.entries(room)) {
  const {x,width,plant,cat,target,places,objects}=scene;
  const right=x+width;
  const front=kind==="woonkamer" ? 0 : .16;
  const visible = [
    [x,front,0],[right,front,0],[right,4.26,0],
    ...(kind==="keuken" ? [[right,4.26,2.1]] : []),
    [right,2.36,2.56],[x,2.36,2.56],
    ...(kind==="woonkamer" ? [[x,0,2.62]] : [[x,2.36,0]]),
  ];
  const extents=bounds(visible,10);
  const [x1,y1,x2,y2]=extents;
  const raw=kind==="woonkamer"?livingArt:kitchenArt;
  // These are the exact same authored paths in both exports. Omit the other room
  // and the wall in front of the cropped one, without changing the camera.
  save(kind+".svg",svg(raw,extents));
  const floors=kind==="woonkamer" ? [[.18,0,0],[4.18,0,0],[4.18,3.03,0],[1.47,3.03,0],[1.47,3.66,0],[.18,3.66,0]] :
    [[4.28,front,0],[8.1,front,0],[8.1,3.33,0],[4.28,3.33,0]];
  const rugOutline=kind==="woonkamer"?outline(xy(1.31,.84,0,2.63,2.26)):undefined;
  const materials=kind==="woonkamer" ?
    {zitbank:{panel:outline(xy(1.76,3.09,.562,1.56,.63)),grain:trace([[1.82,3.12,.565],[3.23,3.12,.565]]),color:"#bac3a2",opacity:.31}} :
    {vaatwasser:{panel:outline(xz(4.59,3.32,.2,.62,.5)),grain:trace([[4.65,3.31,.7],[5.14,3.31,.7]]),color:"#9ca186",opacity:.46},
      aanrecht:{panel:outline(xy(6.33,3.34,.922,1.4,.77)),grain:trace([[6.53,3.40,.926],[7.62,3.40,.926]]),color:"#e4b789",opacity:.46}};
  const mapped=points=>Object.fromEntries(Object.entries(points).map(([id,point])=>[id,percent(point)]));
  cameraModel.rooms[kind]={
    frame:[x1/10,y1/10,(x2-x1)/10,(y2-y1)/10],
    detail:{asset:"proefwoning-"+kind,width:Math.round((x2-x1)*2.5),height:Math.round((y2-y1)*2.5)},
    target:percent(target),plant:percent(plant),cat:cat&&percent(cat),visible:visible.map(percent),
    places:mapped(places),objects:mapped(objects),
    glass:kind==="woonkamer"?yz(.218,2.55,1.08,1.17,.84).map(percent):[],
    floor:outline(floors),rug:rugOutline,materials,
  };
  landmarks.rooms[kind]={floor:floorCorners(x,width),plant,cat,objects};
}
const complete = Object.entries(room).map(([kind,{x,width}])=>{
  const [left,top,right,bottom]=bounds([...xy(x,-.035,-.15,width,depth+.035),...xy(x,0,2.62,width,depth)],14);
  return {
    kind, left,top,width:right-left,height:bottom-top,
    art:kind==="woonkamer" ? living(true) : kitchen(true),
  };
});
const atlasWidth=complete.reduce((total,entry)=>total+entry.width,0);
const atlasHeight=Math.max(...complete.map(entry=>entry.height));
let panelLeft=0;
const panels=complete.map(({kind,left,top,width,height,art})=>{
  const y=(atlasHeight-height)/2;
  const panel={kind,frame:[left,top,width,height],atlas:[panelLeft,y,width,height]};
  panelLeft+=width;
  return {panel,art:`<g transform="translate(${panel.atlas[0]-left} ${y-top})">${art}</g>`};
});
save("volledige-kamers.svg",svg(panels.map(entry=>entry.art).join(""),[0,0,atlasWidth,atlasHeight],1.5));
save("volledige-kamers.json",JSON.stringify({width:atlasWidth,height:atlasHeight,rooms:panels.map(entry=>entry.panel)},null,2)+"\n");
for(const [kind,{x,width,plant,target,objects}] of Object.entries(upperRooms)) {
  const front=2.36, rear=4.26, floor=2.69;
  const tile=xy(x,front,floor,width,rear-front);
  const top=xy(x,front,5.23,width,rear-front);
  const structure=[...tile.slice(0,3),top[2],top[1],top[0]];
  const detailTop=xy(x,front,4.86,width,rear-front);
  const visible=kind==="slaapkamer"
    ? [...tile.slice(0,3),detailTop[1],detailTop[0]]
    : [...tile.slice(0,3),[x+width,rear,4.15],[8.24,-.10,5.23],[x,rear,4.20],tile[3]];
  const [x1,y1,x2,y2]=bounds([...structure,...visible],10);
  const walking=kind==="slaapkamer" ? xy(3.11,front,floor,.99,.30) : xy(4.31,front,floor,.89,1.28);
  cameraModel.rooms[kind]={
    frame:[x1/10,y1/10,(x2-x1)/10,(y2-y1)/10],
    overview:"proefwoning-bovenlaag",
    structure:structure.map(percent),visible:visible.map(percent),
    target:percent(target),plant:percent(plant),
    places:{},objects:Object.fromEntries(Object.entries(objects).map(([id,p])=>[id,percent(p)])),
    glass:[],
    floor:outline(walking),
  };
  landmarks.rooms[kind]={floor:tile,plant,objects};
}
save("compact-trap.svg",svg(compactStaircase(),[0,0,1000,1000],1,true));
save("open.svg",svg(cut));
save("open-bovenlaag.svg",svg(buildCut(bedroom()+landing())));
save("gesloten.svg",svg(closed));
save("gezinsrijhuis-open.svg",svg(familyFrame(familyOpen)));
save("gezinsrijhuis-gesloten.svg",svg(familyFrame(familyClosed)));
save("gezinsrijhuis-silhouet.svg",`<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1000 1000">${familyFrame(familyClosed)}</svg>`);
save("silhouet.svg",`<svg xmlns="http://www.w3.org/2000/svg" width="1254" height="1254" viewBox="0 0 1000 1000">${closed.replaceAll("url(#wall)","#000")}</svg>`);
save("camera.json",JSON.stringify(cameraModel,null,2)+"\n");
save("meetpunten.json",JSON.stringify(landmarks,null,2)+"\n");

const levelFrame=points=>{
  const pixels=points.map(project);
  const xs=pixels.map(p=>p[0]),ys=pixels.map(p=>p[1]);
  return [Math.floor(Math.min(...xs))-12,Math.floor(Math.min(...ys))-12,
    Math.ceil(Math.max(...xs))+12,Math.ceil(Math.max(...ys))+12];
};
const floorExtent=(x,w,z,lowest=z-.15)=>[
  ...xy(x,0,lowest,w,depth),...xy(x,0,z+2.62,w,depth),
];
function fullUpper(kind,compact=true){
  const {x,width}=upperRooms[kind];
  const z=compactShell.floors[1];
  const landingY=compact ? compactShell.landing : 2.25;
  let base=box(x,0,z-.15,width,depth,.15,oak);
  base+=planks(x,kind==="hal"?1.84:width,z);
  if(kind==="hal") {
    // The stair opening is in the same plan as the eight visible lower treads.
    base+=planks(7.05,1.05,z)+poly(xy(6,landingY,z,1.05,depth-landingY),"#d6af7d");
    base+=poly(xy(6,.05,z,1.05,compact ? landingY-.05 : 2.2),"#6d5945",ink,1.2);
  }
  return base+poly(xz(x,4.26,z,width,2.62),"url(#wall)")+
    (kind==="slaapkamer" ? poly(yz(x,0,z,4.26,2.62),"url(#wallside)") : "")+
    (kind==="slaapkamer"?bedroom()+
      box(.40,.31,z,.52,.67,1.64,oak)+poly(xz(.49,.303,z+.20,.34,1.28),"#a77e56","#896345",.7)+
      knob([.75,.3,z+.95]):landing(true,compact));
}
const neutral=z=>poly(xy(.18,0,z,7.92,depth),"#d6b892")+
  poly(xz(.18,4.26,z,7.92,2.62),"url(#wall)")+
  poly(yz(.18,0,z,4.26,2.62),"url(#wallside)");
const slices={};
const localPoints=(points,map)=>Object.fromEntries(Object.entries(points??{}).map(([key,p])=>[key,map(p)]));
const finishes={
  woonkamer:{zitbank:{panel:xy(1.76,3.09,.562,1.56,.63),grain:[[1.82,3.12,.565],[3.23,3.12,.565]],color:"#bac3a2",opacity:.31}},
  keuken:{
    vaatwasser:{panel:xz(4.59,3.32,.2,.62,.5),grain:[[4.65,3.31,.7],[5.14,3.31,.7]],color:"#9ca186",opacity:.46},
    aanrecht:{panel:xy(6.33,3.34,.922,1.4,.77),grain:[[6.53,3.40,.926],[7.62,3.40,.926]],color:"#e4b789",opacity:.46},
  },
};
for(const [group,rooms] of Object.entries({beneden:room,boven:upperRooms})){
  const upper=group==="boven",z=upper?2.69:0;
  const frame=levelFrame(floorExtent(.18,7.92,z,upper?z-1.43:z-.15));
  save(`laag-${group}.svg`,svg(neutral(z),frame,1,true));
  const figures={};
  for(const [kind,model] of Object.entries(rooms)){
    const draw=(detail=false)=>upper?fullUpper(kind):kind==="woonkamer"?living(true):kitchen(detail,true);
    save(`laag-${kind}.svg`,svg(draw(),frame,1,true));
    const map=p=>overview(p).map(round);
    const target=upper?[model.x+model.width/2,1.0,z]:model.target;
    figures[kind]={target:map(target),plant:map(model.plant),cat:model.cat&&map(model.cat),places:localPoints(model.places,map)};
    project=projector(detailCamera);
    const detail=levelFrame(floorExtent(model.x,model.width,z,kind==="hal"?z-1.43:z-.15));
    const width=960, height=Math.round(width*(detail[3]-detail[1])/(detail[2]-detail[0]));
    const detailAsset=`laag-detail-${kind}`;
    save(`${detailAsset}.svg`,svg(draw(true),detail,width/(detail[2]-detail[0])));
    const toPercent=p=>project(p).map(n=>round(n/10));
    const path=(points,close)=>"M"+points.map(p=>toPercent(p).join(" ")).join(" ")+(close?"Z":"");
    figures[kind].landmarks=Object.fromEntries(Object.entries(detailLandmarks[kind] ?? {}).map(([id,p])=>[id,
      {overview:map(p),detail:toPercent(p)}]));
    figures[kind].detail={
      frame:[detail[0]/10,detail[1]/10,(detail[2]-detail[0])/10,(detail[3]-detail[1])/10],
      target:toPercent(model.target),plant:toPercent(model.plant),cat:model.cat&&toPercent(model.cat),
      places:localPoints(model.places,toPercent),objects:localPoints(model.objects,toPercent),
      glass:(kind==="woonkamer"?yz(.218,2.55,1.08,1.17,.84):kind==="keuken"?xz(7.16,4.20,2.02,.63,.44):[]).map(toPercent),
      floor:path(xy(model.x,0,z,kind==="hal"?1.6:model.width,upper?2.35:kind==="woonkamer"?3.01:3.31),true),
      rug:kind==="woonkamer"?path(xy(1.31,.84,0,2.63,2.26),true):undefined,
      materials:Object.fromEntries(Object.entries(finishes[kind] ?? {}).map(([id,m])=>[id,{...m,panel:path(m.panel,true),grain:path(m.grain,false)}])),
      detail:{asset:detailAsset,width,height},
    };
    project=overview;
  }
  slices[group]={frame:[frame[0],frame[1],frame[2]-frame[0],frame[3]-frame[1]],rooms:figures};
}
save("verdiepingscamera.json",JSON.stringify(slices,null,2)+"\n");

if(textureDir){
  painted=true;
  for(const [group,models] of Object.entries({beneden:room,boven:upperRooms})){
    const {frame}=slices[group];
    const [x,y,w,h]=frame;
    const extent=[x,y,x+w,y+h];
    const z=group==="boven"?2.69:0;
    save(`gezin-laag-${group}.svg`,svg(neutral(z),extent,1,true));
    for(const kind of Object.keys(models)){
      const draw=kind==="woonkamer"?living(true):kind==="keuken"?kitchen(false,true):fullUpper(kind,false);
      save(`gezin-laag-${kind}.svg`,svg(draw,extent,1,true));
      if(group==="boven"){
        project=projector(detailCamera);
        const [left,top,width,height]=slices.boven.rooms[kind].detail.frame.map(n=>n*10);
        save(`gezin-detail-${kind}.svg`,svg(fullUpper(kind,false),[left,top,left+width,top+height],960/width));
        project=overview;
      }
    }
  }
  // Background contains building fabric only. Room furnishings are projected
  // separately at their floor height, so an unused bay never gets a fake room.
  const z=[0,...family.floors.slice(1)];
  const fabric=ground()+z.map(familyLevel).join("")+planting();
  save("gezin-open.svg",svg(familyFrame(fabric)));
  const shellTools={poly,line,box,oak};
  const edge=drawFamilyShell(shellTools);
  save("gezin-snijlijnen.svg",svg(familyFrame(edge),[0,0,1000,1000],1,true));
  save("gezin-casco-dicht.svg",svg(familyFrame(ground()+familyFront()+
    drawFamilyShell({...shellTools,front:true})+planting()),[0,0,1000,1000],1,true));
  const whole={scale:family.scale, origin:family.origin, offsets:family.floors.map((floor,level)=>
    level===0 ? 0 : round(overview([0,0,floor+.01-2.69])[1]-overview([0,0,0])[1])),
    shell:Object.fromEntries(Object.entries(shellFaces()).map(([id,points])=>[
      id,points.map(point=>shellStage(point).map(round)),
    ])),
    groups:Object.fromEntries(Object.entries({beneden:room,boven:upperRooms}).map(([group,models])=>[
      group,Object.fromEntries(Object.entries(models).map(([kind,{x,width}])=>{
        const upper=group==="boven", z=upper?2.69:0;
        const rear=4.26, front=upper?familyShell.cut:0;
        const wallTop=z+2.49;
        // Cut face and segment side; upper openings do not reveal the floor
        // below the selected room or cover the roof and adjacent wall.
        const polygon=[[x,front,z-.07],[x+width,front,z-.07],[x+width,rear,z-.07],
          [x+width,rear,wallTop],[x,rear,wallTop],[x,front,wallTop]].map(p=>overview(p).map(round));
        return [kind,polygon];
      })),
    ])),
  };
  save("gezinswoning-kaders.json",JSON.stringify(whole,null,2)+"\n");
}
