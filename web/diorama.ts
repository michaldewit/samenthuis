import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { facadePaint, interiors, interiorID } from "./facade";
import { anchors, type itemDisplay } from "./miniatureLayout";
import type { HouseObject } from "./house";


const cream="#fff1ce", timber="#794932", gold="#ffb83d", clay="#cb593b";
const leaves=["#386e48","#589a45","#94bd42","#c3d752"];
const books=["#414e65","#b45436","#f2af4b","#478e83","#efe3bb"];
const tile=["#be4934","#d25c39","#b44030","#df7046","#aa3826"];

// One batch per primitive per room. Each room keeps its own hit geometry.
export function workshop() {
  const shapes = {
    block:new RoundedBoxGeometry(1,1,1,1,.075),
    soft:new RoundedBoxGeometry(1,1,1,2,.23),
    ball:new T.IcosahedronGeometry(.5,1),
    pot:new T.CylinderGeometry(.5,.37,1,12),
    disk:new T.CylinderGeometry(.5,.5,1,24),
  };
  const material=new T.MeshStandardMaterial({roughness:.89});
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
      for(let i=0;i<9;i++)box(cream,2.7+i*.24,.43,2.35,.17,.79,.12);
      box("#e7cc99",3.66,.55,2.3,2.19,.12,.15);
      box(paint.front,0,1.65,-.3,5.1,3.15,3.65);
      for(let row=0;row<3;row++)for(let i=0;i<10;i++)
        soft(["#bc9482","#d4ad8d","#b47f69"][(i+row)%3],i*.51-2.295,.19+row*.17,1.55,.5,.17,.19);
      for(const x of [-2.48,-.69,.69,2.48])box(frame,x,1.78,1.57,.14,2.96,.16);
      box(frame,0,2.7,1.57,5.25,.14,.19);
      box(timber,0,1.18,1.64,1.27,2.2,.22);
      box(paint.door,0,1.16,1.77,1.02,2.05,.14);
      for(let i=0;i<4;i++)box(paint.door,i*.24-.36,.81,1.86,.21,1.16,.06);
      box(light,0,1.76,1.86,.7,.54,.07);
      ball(gold,.34,1.1,1.94,.15,.15,.15);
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
        box("#914128",0,3.22+rise,-.27,.36,.3,5);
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
        plant(-1.97,.07,-1.43,1.0);
        return;
      }
      box(timber,0,-.2,0,4.8,.42,4);
      for(let i=0;i<14;i++)box(bath?"#acced0":p.floor,0,.015,-1.88+i*.288,4.79,.09,.281);
      box(bath?"#bcdee1":p.wall,0,1.36,-1.94,4.8,2.74,.18);
      box(p.wall,-2.31,1.36,0,.18,2.74,4);
      box(p.wood,0,2.76,-1.94,4.86,.11,.23);
      box(p.wood,-2.31,2.76,0,.23,.11,4);
      box(p.wood,-2.31,1.37,1.97,.22,2.76,.16);
      box(p.wood,2.34,1.37,-1.94,.17,2.76,.22);
      box(p.wood,-2.19,.18,0,.1,.22,4);
      box(p.wood,0,.18,-1.81,4.7,.22,.12);
      const wx=index===3?1.31:0;
      box(p.wood,wx,1.83,-1.81,1.8,1.49,.15);
      box("#bce0dd",wx,1.83,-1.72,1.62,1.32,.06);
      for(const x of [-.82,0,.82])box(cream,wx+x,1.83,-1.65,.07,1.36,.09);
      box(cream,wx,2,-1.65,1.69,.07,.09);
      box(p.wood,wx,1.12,-1.6,2,.12,.47);
      for(const side of [-1,1])for(let i=0;i<3;i++)
        soft(p.fabric,wx+side*(.8+i*.1),1.86,-1.55,.15,1.47,.17);
      const rug=bath?"#548c99":p.accent;
      soft(rug,.2,.085,.94,2.72,.05,1.48);
      for(const x of [-.99,1.39])for(let j=0;j<2;j++)box(cream,x+j*.066,.115,.94,.03,.01,1.39);
      for(let i=0;i<14;i++)box(cream,.2,.12,.31+i*.093,.24,.01,.024,0,.5);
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
        plant(1.59,2.27,-1.4,.78);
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
        box(p.wood,-1.94,1.61,.88,.54,.1,1.35);
        for(let i=0;i<3;i++)soft(i%2?cream:p.fabric,-1.92,1.75+i*.16,.64,.49,.17,.61);
      }else{
        box(timber,-.71,.4,-.08,2.31,.67,3.14);
        soft(cream,-.71,.78,-.08,2.32,.47,3.09);
        soft(p.deep,-.71,1,-1.6,2.49,1.84,.22);
        for(const x of [-1.21,-.2])soft(cream,x,1.16,-1.07,.95,.39,.72,0,.06,.24);
        soft(p.fabric,-.71,1,.46,2.39,.44,2.17);
        soft(p.accent,-.71,1.2,.96,2.41,.13,.63);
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
    material.dispose();
  }};
}
