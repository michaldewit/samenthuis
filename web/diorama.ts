import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { facadePaint, interiors, interiorID } from "./facade";
import { anchors, type itemDisplay } from "./miniatureLayout";
import type { HouseObject } from "./house";


const cream="#fff1ce", timber="#794932", gold="#ffb83d", clay="#cb593b";
const leaves=["#386e48","#589a45","#94bd42","#c3d752"];
const books=["#414e65","#b45436","#f2af4b","#478e83","#efe3bb"];
const tile=["#be4934","#d25c39","#b44030","#df7046","#aa3826"];

// A single local brush texture gives broad strokes and fine flecks at different scales.
function brushTexture(){
  const surface=document.createElement("canvas");
  surface.width=surface.height=256;
  const ctx=surface.getContext("2d")!;
  ctx.fillStyle="#faf8f5";
  ctx.fillRect(0,0,256,256);
  let seed=950;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<3200;i++){
    const x=rand()*256,y=rand()*256;
    ctx.strokeStyle=i%3?"#ffeab918":"#5e311409";
    ctx.lineWidth=i<140?rand()*6:.8;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+13,y-2,x+rand()*48,y+rand()*3);
    ctx.stroke();
  }
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// One batch per primitive per room. Each room keeps its own hit geometry.
export function workshop() {
  const shapes = {
    block:new RoundedBoxGeometry(1,1,1,1,.075),
    soft:new RoundedBoxGeometry(1,1,1,2,.23),
    ball:new T.IcosahedronGeometry(.5,1),
    pot:new T.CylinderGeometry(.5,.37,1,12),
    disk:new T.CylinderGeometry(.5,.5,1,24),
  };
  const map=brushTexture();
  const material=new T.MeshStandardMaterial({roughness:.89,map});
  const batches:T.InstancedMesh[]=[];
  let seed=27;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  function build(paint:(draw:ReturnType<typeof brushes>)=>void) {
    const group=new T.Group();
    const pens=brushes();
    paint(pens);
    for(const [key,parts] of pens.parts) {
      const batch=new T.InstancedMesh(shapes[key],material,parts.length);
      parts.forEach(({matrix,color},i)=>{
        batch.setMatrixAt(i,matrix);
        batch.setColorAt(i,color);
      });
      batch.castShadow=batch.receiveShadow=true;
      batches.push(batch);
      group.add(batch);
    }
    return group;
  }
  function brushes(){
    type Part={matrix:T.Matrix4;color:T.Color};
    const parts=new Map<keyof typeof shapes,Part[]>();
    const pen=(shape:keyof typeof shapes)=>(color:string,x:number,y:number,z:number,w:number,h:number,d:number,roll=0,yaw=0,pitch=0)=>{
      const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,"YXZ"));
      matrix.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
      if(!parts.has(shape))parts.set(shape,[]);
      parts.get(shape)!.push({matrix,color:new T.Color(color).multiplyScalar(.94+random()*.1)});
    };
    const box=pen("block"), ball=pen("ball"), soft=pen("soft"), disk=pen("disk"), pot=pen("pot");
    function plant(x:number,y:number,z:number,size=1,model="pilea",level=5,condition="",container="clay"){
      const slim=model==="sansevieria", wide=model.startsWith("monstera");
      const blue=container==="zee";
      pot(blue?"#457aa6":clay,x,y+.16*size,z,.4*size,.32*size,.4*size);
      disk(blue?"#84b7ce":"#ec8952",x,y+.31*size,z,.44*size,.07*size,.44*size);
      disk(timber,x,y+.35*size,z,.36*size,.02*size,.36*size);
      for(let i=0;i<[0,2,3,5,7,9][level];i++){
        const a=i*2.4, height=size*(.36+random()*.42)*(.42+.115*level);
        const radius=size*(slim?.07:.16);
        const green=model==="calathea" ? ["#35403f","#6d9367","#937481"] : leaves;
        const droop=["drooping","wilting","critical"].includes(condition);
        const color=["wilting","critical"].includes(condition)?"#b69552":green[i%green.length];
        ball(color,x+radius*Math.sin(a),y+.34*size+height*(droop?.22:.39),z+radius*Math.cos(a),
          size*(wide?.38:slim?.09:.24),height*(slim?1.6:1),size*.105,droop?1.14:slim?.18:.68,a);
      }
    }
    return {parts,box,ball,soft,pot,disk,plant};
  }

  function outside(value:string,night:boolean,season?:string){
    const paint=facadePaint(value);
    const modern=paint.shape==="rij", farm=paint.shape==="land", villa=paint.shape==="dertig";
    const frame=farm?"#734737":cream;
    const light=night?"#ffb53f":"#95c7cb";
    return build(({box,soft,ball,disk,pot,plant})=>{
      soft("#94734d",0,-.38,0,10.4,.72,8.6);
      soft("#8cb94e",0,-.12,0,10.55,.42,8.7);
      for(let i=0;i<7;i++)soft(i%2?"#edce97":"#ffdfa8",.08*i*i-.32*i,.1,1.8+i*.38,1.28,.1,.38,0,-.08*i);
      const tree=(x:number,z:number,s:number)=>{
        pot(timber,x,1*s,z,.24*s,2*s,.27*s);
        for(let j=0;j<19;j++){
          const angle=j*2.4,r=Math.sqrt(j/19);
          const colors=season==="herfst"?["#de7930","#ffa238","#efb348"]:leaves;
          ball(colors[j%3],x+Math.sin(angle)*r*s,(3.3-r*r*1.4+random()*.38)*s,z+Math.cos(angle)*r*s,1.36*s,1.5*s,1.36*s);
        }
      };
      tree(-3.6,-1.55,1.25);tree(3.65,-2.4,.94);tree(-4.2,.55,.65);
      for(let i=0;i<95;i++){
        const x=random()*9.6-4.8,z=random()*7.8-3.9;
        if(Math.abs(x)<2.85 && z<2.2 || z>1.8 && Math.abs(x-.08*(z-2)*5)<1.3)continue;
        const size=.3+random()*.65;
        ball(leaves[i%4],x,.23,z,size,size*.85,size);
        for(let j=0;j<3;j++)ball([cream,gold,"#f27670"][i%3],x+random()*.38-.2,.27+size*.38,z+random()*.3,.15,.14,.15);
      }
      // Pale stepping stones and two banks of hollyhocks flank the front door.
      for(let i=0;i<6;i++){
        const z=2.15+i*.37;
        soft(i%2?"#e8bd84":"#f3d39c",.08*i*i-.28*i,.157,z,.84,.058,.29,0,.12*Math.sin(i));
      }
      for(const side of [-1,1]){
        for(let n=0;n<5;n++){
          const x=side*(1.48+n*.25),h=.45+random()*.62,z=2.03+random()*.38;
          disk("#568344",x,h/2,z,.037,h,.037);
          for(let i=0;i<3;i++){
            ball(leaves[i],x+.09*Math.cos(i*3),h*(.35+.19*i),z,.27,.12,.17,.5*Math.cos(i*3));
          }
          ball(["#ff8060","#ffc74c","#fff3b6"][n%3],x,h,z,.21,.23,.2);
        }
      }
      for(let i=0;i<9;i++)box(cream,2.7+i*.24,.43,2.35,.17,.79,.12);
      box("#e7cc99",3.66,.55,2.3,2.19,.12,.15);
      box(paint.front,0,1.65,-.3,5.1,3.15,3.65);
      for(let row=0;row<3;row++)for(let i=0;i<10;i++)
        soft(["#bc9482","#d4ad8d","#b47f69"][(i+row)%3],i*.51-2.295,.19+row*.17,1.55,.5,.17,.19);
      for(let i=0;i<9;i++)for(let row=0;row<3;row++)
        box(row===1?"#b48466":"#c99772",2.56,.19+row*.17,-1.9+i*.4,.1,.16,.38);
      for(const x of [-2.48,-.69,.69,2.48])box(frame,x,1.78,1.57,.14,2.96,.16);
      box(frame,0,2.7,1.57,5.25,.14,.19);
      box(timber,0,1.18,1.64,1.27,2.2,.22);
      box(paint.door,0,1.16,1.77,1.02,2.05,.14);
      for(let i=0;i<4;i++)box(paint.door,i*.24-.36,.81,1.86,.21,1.16,.06);
      box(light,0,1.76,1.86,.7,.54,.07);
      ball(gold,.34,1.1,1.94,.15,.15,.15);
      for(const x of [-.73,.73]){
        box(timber,x,2.01,1.88,.22,.36,.23);
        box("#ffd580",x,2.01,1.91,.18,.24,.24);
        pot(timber,x,2.25,1.91,.32,.15,.31,0,0,Math.PI);
      }
      box("#c4a78a",0,.19,1.93,1.55,.22,.55);
      for(const x of [-1.58,1.58]){
        box(timber,x,1.71,1.62,1.23,1.5,.23);
        box(light,x,1.72,1.76,1.06,1.29,.1);
        for(const dx of [-.5,0,.5])box(cream,x+dx,1.72,1.84,.063,1.3,.08);
        for(const y of [1.09,1.78,2.35])box(cream,x,y,1.84,1.12,.068,.08);
        if(paint.curtain)for(const side of [-1,1])box(paint.curtain,x+side*.39,1.8,1.83,.17,1.1,.06);
        if(paint.box!=="vrij"){
          box("#965736",x,.9,1.86,1.49,.34,.47);
          for(let j=0;j<9;j++){
            ball(leaves[j%3],x-.61+j*.15,1.15,1.97,.34,.32,.39);
            if(paint.box==="bloei"||j%3===0)ball(j%2?gold:"#fc7975",x-.62+j*.15,1.29,2.06,.17,.17,.17);
          }
        }
      }
      for(const z of [-1.23,.49]){
        box(timber,2.56,1.68,z,.1,1.62,1.05);
        box(light,2.63,1.68,z,.1,1.4,.84);
        box(cream,2.7,1.68,z,.08,1.41,.075);
        box(cream,2.7,1.68,z,.08,.075,.92);
      }
      if(modern){
        box("#304959",0,3.33,-.3,5.7,.37,4.12);
        box(paint.side,-.73,3.92,-.66,3.35,1.1,2.87);
        box("#31465a",-.73,4.5,-.66,3.66,.2,3);
        for(let i=0;i<4;i++)box(light,-1.8+i*.7,3.92,.8,.55,.64,.12);
      }else{
        const rise=farm?2.46:villa?1.34:2.03;
        const slope=Math.atan(rise/2.96);
        for(let i=0;i<16;i++){
          const width=5.26*(1-i/16);
          box(paint.front,0,3.2+i*rise/16,-.3,width,.19,3.6);
        }
        for(const sign of [-1,1]){
          for(let row=0;row<9;row++){
            const x=(row+.6)*.33,y=3.16+rise*(1-x/2.96);
            for(let j=0;j<11;j++)box(farm?["#c28a42","#cf9d50"][j%2]:tile[(row*3+j)%5],
              sign*x,y,-2.52+j*.44,.53,.17,.45,-sign*slope);
          }
          for(const z of [-2.79,2.2])box(timber,sign*1.48,3.05+rise*.5,z,Math.hypot(2.96,rise)+.25,.24,.23,-sign*slope);
          box(frame,sign*1.48,3.14+rise*.5,2.33,Math.hypot(2.96,rise)+.28,.088,.1,-sign*slope);
        }
        for(let i=0;i<12;i++)soft(i%2?"#aa492e":"#b85839",0,3.28+rise,-2.55+i*.42,.41,.34,.46);
        for(const sign of [-1,1]){
          box(frame,sign*.87,3.24+rise*.23,1.63,.084,rise*.46,.13);
          box(timber,sign*1.32,2.95,1.69,.72,.12,.13,sign*.59);
        }
        box("#884e3c",1.65,4.06,-1.25,.63,2.06,.75);
        box("#ce8060",1.65,5.12,-1.25,.82,.27,.94);
        box(timber,0,3.17,1.57,5.45,.18,.24);
        for(const [radius,color,z] of [[.95,frame,1.65],[.74,light,1.76]] as const)
          disk(color,0,3.22+rise*.36,z,radius,.18,radius,0,0,Math.PI/2);
        box(cream,0,3.22+rise*.36,1.87,.06,.73,.06);
      }
      plant(-.96,.1,2.32,1.25);plant(2.86,.1,1.85,1.6);
    });
  }
  function room(index:number,value:string,objects:(HouseObject & ReturnType<typeof itemDisplay>)[]) {
    const p=interiors[interiorID(value)];
    const bath=index===2;
    const group=build(({box,soft,ball,disk,pot,plant})=>{
      if(index>=4){
        const garden=index===5;
        box(timber,0,-.2,0,4.8,.42,4);
        box(garden?"#88a95a":p.floor,0,.02,0,4.77,.09,3.97);
        if(garden){
          box("#845e45",-1.52,.13,-.74,1.23,.2,1.59);
          for(let i=0;i<8;i++)ball("#94af51",-1.91+i*.1,.24,-1.2+random(),.26,.33,.29);
          for(let i=0;i<5;i++)soft("#e1c18e",.11,.075,-1.6+i*.72,.83,.06,.56,0,i*.09);
        }else{
          for(const x of [-2.16,-1.45,-.74,.0,.74,1.45,2.16])box(p.wood,x,.48,-1.83,.12,.92,.12);
          for(const y of [.36,.95])box(p.wood,0,y,-1.83,4.48,.1,.15);
        }
        box(p.wood,-.98,.52,-.82,1.31,.15,.58);
        for(const x of [-1.54,-.43])box(timber,x,.28,-.82,.11,.52,.46);
        disk(p.wood,.89,.59,-.79,1.18,.14,1.01);
        disk(timber,.89,.31,-.79,.17,.57,.17);
        if(garden){
          for(let i=0;i<9;i++){
            const x=-2.1+i*.52;
            ball(leaves[i%3],x,.36,-1.75,.85,.64+random()*.6,.63);
            for(let k=0;k<4;k++) ball(k%2?cream:"#ef8159",x+random()*.31,.73+random()*.12,-1.5,.12,.16,.13);
          }
          for(const x of [-1.98,1.98])box(p.wood,x,1.13,-1.64,.1,2.23,.12);
          for(let i=0;i<7;i++)box(p.wood,0,2.24,-1.94+i*.14,4.4,.11,.083);
        }else if(index===6){
          for(let i=0;i<10;i++) {
            const x=-2.1+i*.46;
            box(i%2?"#987f79":"#797990",x,.32,-2.09,.42,.6+random()*1.7,.29);
            box("#ffe295",x,.68,-1.933,.14,.2,.015);
          }
          box(p.wood,-1.7,1.28,.65,.07,2.42,.07);
          for(let i=0;i<8;i++) soft(i%2?cream:p.accent,-1.7+.44*Math.sin(i*Math.PI/4),2.44,.65+.44*Math.cos(i*Math.PI/4),.39,.16,.91,0,i*Math.PI/4);
        }else{
          for(const x of [-2.13,2.13])box(p.wood,x,1.34,-1.8,.1,2.6,.12);
          for(let i=0;i<12;i++){
            const x=-2.09+i*.38;
            box(i%2?cream:p.accent,x,2.52,-1.15,.39,.1,1.47,0,0,.21);
            soft(i%2?cream:p.accent,x,2.25,-.43,.39,.26,.095);
          }
        }
        plant(-1.97,.07,-1.43,1.0);
        return;
      }
      box(timber,0,-.2,0,4.8,.42,4);
      for(let i=0;i<14;i++){
        const z=-1.88+i*.288;
        const joint=bath?0:-1.6+(i*1.32)%3.4;
        for(const [left,right] of [[-2.39,joint],[joint,2.39]])
          box(bath?"#acced0":p.floor,(left+right)/2,.015,z,right-left-.012,.09,.281);
        if(!bath)for(let j=0;j<3;j++)
          box(j===0?"#d89e6b":p.wood,random()*3.7-1.85,.062,z+random()*.19-.095,.22+random()*.6,.004,.009);
      }
      box(bath?"#bcdee1":p.wall,0,1.36,-1.94,4.8,2.74,.18);
      box(p.wall,-2.31,1.36,0,.18,2.74,4);
      box(p.wood,0,2.76,-1.94,4.86,.11,.23);
      box(p.wood,-2.31,2.76,0,.23,.11,4);
      box(p.wood,-2.31,1.37,1.97,.22,2.76,.16);
      box(p.wood,2.34,1.37,-1.94,.17,2.76,.22);
      box(p.wood,-2.19,.18,0,.1,.22,4);
      box(p.wood,0,.18,-1.81,4.7,.22,.12);
      const style=interiorID(value);
      // A rail, wallpaper and a small framed landscape on the return wall.
      box(p.wood,-2.196,1.12,0,.09,.065,3.77);
      for(let j=0;j<14;j++) {
        const z=-1.78+j*.27;
        box(p.wood,-2.21,.62,z,.035,.93,.021);
        if(style==="flora" || style==="hoeve")for(let k=0;k<4;k++)
          ball(style==="flora"?"#94b985":"#e4bca8",-2.215,1.43+k*.33,z,.024,.14,.064,0,0,j%2?.48:-.48);
      }
      const artZ=index===1?-.9:.18;
      box(p.wood,-2.16,2.02,artZ,.11,1.08,1.3);
      box(cream,-2.09,2.02,artZ,.055,.97,1.19);
      box("#91c1ba",-2.052,2.02,artZ,.032,.8,1.02);
      ball("#ffdc7c",-2.024,2.17,artZ-.17,.038,.28,.28);
      for(let i=0;i<3;i++)ball(i%2?p.deep:"#739355",-2.01+i*.014,1.798,artZ-.29+i*.29,.038,.33+i*.065,.49);
      const wx=index===3?1.31:0;
      box(p.wood,wx,1.83,-1.81,1.8,1.49,.15);
      box("#bce0dd",wx,1.83,-1.72,1.62,1.32,.06);
      for(const x of [-.82,0,.82])box(cream,wx+x,1.83,-1.65,.07,1.36,.09);
      box(cream,wx,2,-1.65,1.69,.07,.09);
      box(p.wood,wx,1.12,-1.6,2,.12,.47);
      for(const side of [-1,1])for(let i=0;i<3;i++)
        soft(p.fabric,wx+side*(.8+i*.1),1.86,-1.55,.15,1.47,.17);
      box(timber,wx,2.61,-1.53,2.48,.054,.056);
      for(const side of [-1,1]){
        ball(gold,wx+side*1.26,2.61,-1.53,.11,.11,.11);
        box(p.accent,wx+side*.916,1.59,-1.45,.36,.081,.124);
      }
      const rug=bath?"#548c99":p.accent;
      soft(rug,.2,.085,.94,2.72,.05,1.48);
      for(const x of [-.99,1.39])for(let j=0;j<2;j++)box(cream,x+j*.066,.115,.94,.03,.01,1.39);
      for(let i=0;i<14;i++)box(cream,.2,.12,.31+i*.093,.24,.01,.024,0,.5);
      for(const z of [.29,1.58])box(cream,.2,.117,z,2.48,.013,.026);
      for(let j=0;j<6;j++){
        const x=-.74+j*.381;
        if(style==="retro")disk(j%2?p.deep:p.fabric,x,.119,1.31,.29,.018,.28);
        else for(const z of [.48,1.4])box(cream,x,.118,z,.118,.009,.118,0,.785);
      }
      if(index===0){
        soft(p.deep,-1.48,.51,.25,1.22,.62,2.71);
        soft(p.fabric,-2,.95,.25,.32,1.06,2.67);
        for(const z of [-.32,.85]){
          soft(p.fabric,-1.37,.86,z,.9,.24,1.11);
          soft(z>0?p.accent:cream,-1.78,1.25,z,.28,.66,.67,-.22,.1,-.1);
        }
        for(const z of [-1,1.5])soft(p.deep,-1.43,.8,z,1.31,.77,.24);
        disk(p.wood,.17,.62,.69,1.4,.15,1.17);
        for(let i=0;i<3;i++)disk(timber,.17+Math.sin(i*2.1)*.48,.36,.69+Math.cos(i*2.1)*.38,.1,.55,.1);
        box(books[0],.1,.73,.67,.48,.06,.31,0,-.33);
        pot(cream,.52,.82,.77,.21,.26,.21);
        box(timber,1.66,1.16,-1.46,1.18,2.2,.61);
        for(let i=0;i<4;i++){
          box(p.wood,1.66,.25+i*.51,-1.17,1.23,.09,.42);
          for(let j=0;j<6;j++){
            const h=.25+random()*.18;
            box(books[(i+j)%5],1.2+j*.155,.3+h/2+i*.51,-1.11,.135,h,.24,j===5?-.15:0);
          }
        }
        for(const x of [-.35,-.23,-.11])box(cream,x,.761,.68,.024,.008,.21,0,-.33);
        for(const z of [1.11,1.21,1.31])box(p.accent,-1.32,.999,z,.87,.038,.068);
        if(style==="flora")for(let j=0;j<12;j++)ball(leaves[j%3],-2.08,2.6-j*.04,-1.35+j*.17,.19,.21,.32,0,.4);
        box(p.wood,.95,.265,-1.05,.58,.1,.45);
        if(objects.some(item=>item.Slot==="hanger"))disk(timber,-1.89,2.36,-1.4,.038,.8,.036);

      }else if(index===1){
        for(let i=0;i<5;i++){
          const x=-1.72+i*.89;
          box(p.deep,x,.54,-1.22,.89,.96,1.12);
          box(p.fabric,x,.54,-.65,.81,.78,.06);
          box(gold,x,.78,-.59,.29,.06,.06);
        }
        box(p.wood,.05,1.03,-1.18,4.59,.12,1.24);
        soft("#59818b",0,1.1,-1.08,.83,.08,.53);
        box(timber,.31,1.33,-1.34,.06,.42,.06);
        box(timber,.19,1.52,-1.34,.31,.06,.06);
        box("#37414c",-1.49,1.12,-1.14,1.08,.06,.85);
        disk(clay,-1.45,1.32,-1.12,.62,.38,.62);
        disk(cream,-1.45,1.52,-1.12,.68,.07,.68);
        ball(timber,-1.45,1.6,-1.12,.19,.13,.17);
        box(p.wood,1.67,1.79,-1.58,1.23,.09,.57);
        for(let j=0;j<2;j++){
          disk(books[j+1],1.32+j*.34,2.05,-1.53,.25,.4,.25);
          disk(timber,1.32+j*.34,2.27,-1.53,.29,.06,.29);
        }
        for(let i=0;i<3;i++){
          const x=-1.79+i*.29;
          disk(timber,x,2.07,-1.53,.043,.69,.043);
          ball(i===1?p.fabric:timber,x,1.85,-1.53,.16,.24,.067);
        }
        box(timber,-1.49,2.43,-1.57,1.1,.063,.09);
        box(p.deep,-1.83,1.18,.8,.7,2.26,1.26);
        for(const y of [.64,1.77]){
          soft("#b5cfb3",-1.45,y,.8,.24,1.06,1.22);
          box(cream,-1.3,y,.36,.09,.41,.08);
        }
        box(p.wood,.53,.92,.83,1.8,.15,.89);
        for(const x of [-.19,1.24])for(const z of [.51,1.15])box(timber,x,.51,z,.12,.85,.12);
        pot(cream,.62,1.08,.89,.59,.19,.59);
        for(let i=0;i<4;i++)ball(i%2?gold:clay,.62+.17*Math.sin(i*2),1.23,.89+.15*Math.cos(i*2),.26,.27,.26);
      }else if(bath){
        soft(cream,-.55,.55,-.91,2.91,1,1.35);
        soft("#81c6cc",-.55,1.02,-.91,2.57,.16,1.06);
        for(let j=0;j<12;j++)ball("#edffff",-.97+random()*1.35,1.1,-.68-random()*.52,.22,.19,.22);
        box(p.wood,1.72,.64,-1.23,1.07,1.12,1.12);
        pot(cream,1.72,1.32,-1.21,.82,.29,.82);
        for(const [radius,color,z] of [[1.05,gold,-1.78],[.89,"#a1c7d5",-1.72]] as const)
          disk(color,1.68,2.07,z,radius,.09,radius,0,0,Math.PI/2);
        for(const x of [-1.56,-1.17,-.78])disk(x===-1.17?cream:"#589e91",x,1.19,-1.43,.16,.31,.16);
        box(p.wood,-1.94,1.61,.88,.54,.1,1.35);
        for(let i=0;i<3;i++)soft(i%2?cream:p.fabric,-1.92,1.75+i*.16,.64,.49,.17,.61);
      }else{
        box(timber,-.71,.4,-.08,2.31,.67,3.14);
        soft(cream,-.71,.78,-.08,2.32,.47,3.09);
        soft(p.deep,-.71,1,-1.6,2.49,1.84,.22);
        for(const x of [-1.21,-.2])soft(cream,x,1.16,-1.07,.95,.39,.72,0,.06,.24);
        soft(p.fabric,-.71,1,.46,2.39,.44,2.17);
        soft(p.accent,-.71,1.2,.96,2.41,.13,.63);
        for(let j=0;j<4;j++)box(cream,-.71,1.272,.72+j*.052,2.37,.012,.023);
        box(p.wood,1.18,.51,-1.15,1.14,.9,1.02);
        box(gold,1.18,.67,-.62,.22,.09,.08);
        disk(timber,1.49,1.3,-1.1,.08,.74,.08);
        pot("#ffe3a3",1.49,1.69,-1.1,.64,.48,.64,0,0,Math.PI);
      }
    });
    group.userData.room=index;
    for(const item of objects){
      const point=anchors[item.Slot];
      if(!point) continue;
      const prop=build(({plant,box,disk,pot,ball})=>{
        if(item.Kind==="plant") plant(0,0,0,.88,item.Model,item.level,item.condition,item.pot);
        else if(["blue","clay","hanger"].includes(item.Model)){
          pot(item.Model==="blue"?"#457aa6":clay,0,.16,0,.42,.32,.42);
          if(item.Model==="hanger") for(const x of [-.15,.15])box(timber,x,.47,0,.028,.42,.028,x);
        } else if(item.Model==="chair" || item.Model==="shelf"){
          box(timber,0,.19,0,.64,.09,.33);
          for(const x of [-.24,.24])box(timber,x,.1,0,.06,.22,.3);
          if(item.Model==="chair")box(timber,0,.38,-.14,.63,.37,.05);
        } else if(item.Model==="can"){
          disk("#45887e",0,.16,0,.35,.31,.35);
          box("#45887e",.24,.22,0,.25,.072,.072,.34);
          ball(cream,.37,.28,0,.09,.12,.09);
        } else if(item.Model.includes("lantern") || item.Model.includes("light")){
          box("#cc9e53",0,.21,0,.24,.39,.24);
          box(gold,0,.44,0,.28,.07,.28);
        } else {
          // Small keepsake: distinct from a planted or empty pot.
          box(timber,0,.045,0,.42,.09,.29);
          for(let i=0;i<5;i++)ball(leaves[i%4],(i-2)*.08,.13+(i%2)*.10,0,.13,.17,.16);
          ball(item.Model.startsWith("project-")?gold:clay,0,.30,0,.19,.17,.18);
        }
      });
      prop.position.set(...point);
      prop.userData.item=item.ID;
      group.add(prop);
    }
    return group;
  }
  return {outside,room,dispose(){
    batches.forEach(batch=>batch.dispose());
    Object.values(shapes).forEach(geometry=>geometry.dispose());
    material.dispose();map.dispose();
  }};
}
