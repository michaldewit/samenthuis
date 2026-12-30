import { canPlace } from "./placement";
import { useContext, useEffect, useRef, useState } from "react";
import * as T from "three";
import { Neighbourhood, useLight } from "./facade";
import { confirmedOnDay, tasksInRoom, RoomTasks } from "./roomTasks";
import { Meadow } from "./Meadow";
import { Street } from "./Street";
import { workshop } from "./diorama";
import { anchors, corners, itemDisplay, roomViews } from "./miniatureLayout";
import type { House } from "./house";
import type { Garden, Tend } from "./features/growth";
import { Archive, Fence, Settings2, Undo2 } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import "./house.css";
import "./miniature.css";

type Task = Parameters<typeof tasksInRoom>[0][number];
type Props = {
  completion:(room:string)=>ReactNode;
  title:(name:string)=>void;
  worldBack:{current:(()=>void)|undefined};
  tasks:readonly Task[]; today:string; enter:(room:string)=>void; cloud?:string;
  house:House; garden:Garden; tend:Tend; pending:boolean; initialRoom:string; edit:()=>void; outside?:()=>void; waiting:ReadonlySet<string>; openTask:(id:string,room:string)=>void;
};
// -2 is the garden, -1 the cutaway, 0–3 are the furnished rooms.
export default function Miniature({completion,worldBack,title,tasks,today,enter,cloud,house,garden,tend,pending,initialRoom,edit,outside,waiting,openTask}:Props) {
  const home=useContext(Neighbourhood);
  const views=roomViews(house);
  const [view,show]=useState(()=>views.findIndex(room=>room.name===initialRoom) >= 0
    ? views.findIndex(room=>room.name===initialRoom) : -2);
  const [focus,pick]=useState("");
  const [moving,start]=useState<{ id:string; version:number }>();
  const [destination,choose]=useState("");
  const [storage,showStorage]=useState(false);
  const objects=house.Objects;
  const own=(seat:number)=>!seat || seat===garden.Seat;
  const item=objects.find(object=>object.ID===focus);
  const carried=objects.find(object=>object.ID===moving?.id);
  const occupied=objects.find(object=>object.Slot===destination);
  const roomsKey=JSON.stringify(views.map(room=>room.slots.map(slot=>slot.ID)));
  const stale=!!moving && moving.version!==house.Version;
  function selectItem(id:string){
    pick(id);
    start(undefined);
    choose("");
    showStorage(false);
  }
  function begin(id:string){
    pick(id);
    choose("");
    start({id,version:house.Version});
  }
  const propClick=useRef<(id:string,slot:string)=>void>(()=>{});
  propClick.current=(id,slot)=>{
    if(!moving)selectItem(id);
    else if(carried && !stale && canPlace(house,carried,slot))choose(slot);
  };
  const [failed,fail]=useState(false);
  const light=useLight();
  const host=useRef<HTMLDivElement>(null);
  const navigate=useRef<(target:number)=>void>(()=>{});
  const current=useRef(view);
  current.current=view;
  const layout=JSON.stringify(objects.map(object=>({...object,...itemDisplay(garden,object)})));
  useEffect(()=>{
    const node=host.current!;
    if(!node || failed || !home)return;
    let renderer:T.WebGLRenderer;
    try {renderer=new T.WebGLRenderer({antialias:true,alpha:true});}
    catch {fail(true);return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.domElement.setAttribute("aria-hidden","true");
    node.append(renderer.domElement);
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-6,6,6,-6,.1,80);
    const night=light==="nacht"||light==="avond";
    scene.add(new T.HemisphereLight(night?0xbac9ff:0xfff7ea,0xe6b499,night?1.12:1.75));
    const sun=new T.DirectionalLight(night?0xffcd8c:0xffebc7,night?1.8:2.36);
    sun.position.set(4,10,6);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:32});
    sun.shadow.normalBias=.023;
    sun.shadow.bias=-.00025;
    sun.shadow.radius=3;
    scene.add(sun);
    const model=workshop();
    const house=model.outside(home.facade,night,home.season);
    const slotsByRoom:string[][]=JSON.parse(roomsKey);
    const props:Parameters<typeof model.room>[2]=JSON.parse(layout);
    const interiors=slotsByRoom.map((slots,i)=>model.room(i,home.facade,props.filter((item)=>slots.includes(item.Slot))));
    scene.add(house,...interiors);
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,visible=true,progress=1;
    const eye=new T.Vector3();
    const target=new T.Vector3();
    const pose=(id:number)=>{
      const [x,z]=corners[id]??[0,0];
      return new T.Vector4(x,id===-2?1.95:id===-1?.86:1.06,z,id===-2?13.4:id===-1?13:7.35);
    };
    let position=pose(current.current);
    let angle=current.current===-2?.46:.76;
    function render(){
      node.dataset.paused=String(!visible || document.hidden);
      if(!visible || document.hidden || !node.clientWidth)return;
      const scale=position.w/2*Math.max(1,node.clientWidth/node.clientHeight*.99);
      camera.left=-scale;camera.right=scale;
      camera.top=scale*node.clientHeight/node.clientWidth;
      camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      target.set(position.x,position.y,position.z);
      eye.set(Math.sin(angle)*10,angle*14,Math.cos(angle)*10);
      camera.position.copy(target).add(eye);
      camera.lookAt(target);
      renderer.render(scene,camera);
      function project(key:string,point:number[]){
        const projected=new T.Vector3(point[0],point[1],point[2]).project(camera);
        node.style.setProperty("--x-"+key, (projected.x+1)*50+"%");
        node.style.setProperty("--y-"+key, (1-projected.y)*50+"%");
      }
      if(current.current===-1)corners.forEach(([x,z],i)=>project("room-"+i,[x,.7,z+.70]));
      else if(current.current>=0){
        const [x,z]=corners[current.current]??[0,0];
        for(const slot of slotsByRoom[current.current]??[]){
          const [a,b,c]=anchors[slot];
          project(slot,[x+a,b+.20,z+c]);
          const offset=slot==="raam-1"?-19:slot==="raam-2"?19:0;
          node.style.setProperty("--shift-"+slot,offset+"px");
        }
      }
    }
    function display(id:number){
      house.visible=id===-2;
      interiors.forEach((room,i)=>{
        room.visible=(id===-1 && i<4)||id===i;
        const [x,z]=corners[i]??[0,0];
        room.position.set(x,0,z);
      });
      renderer.shadowMap.needsUpdate=true;
    }
    let previous=current.current;
    display(previous);
    navigate.current=(id)=>{
      cancelAnimationFrame(frame);
      const start=performance.now(), from=position.clone(), to=pose(id);
      const before=previous,initialAngle=angle;
      previous=id;
      const crossing=before===-2||id===-2;
      house.position.y=0;
      for(const room of interiors)room.scale.setScalar(1);
      display(-1);
      if(crossing)house.visible=true;
      if(id>=4 || before>=4){
        const patio=interiors[id>=4?id:before];
        patio.visible=true;
      }
      function advance(now:number){
        progress=motion.matches||!visible||document.hidden||before===id?1:Math.min(1,(now-start)/500);
        node.dataset.moving=String(progress<1);
        const t=progress*progress*(3-2*progress);
        position.lerpVectors(from,to,t);
        angle=T.MathUtils.lerp(initialAngle,id===-2?.46:.76,t);
        if(crossing){
          const inside=id===-2?1-t:t;
          // Slide the shell up and unveil the furnished floor below.
          house.position.y=inside*inside*14;
          house.visible=inside<.88;
          position.w-=Math.sin(t*Math.PI)*2.6;
          for(const room of interiors.slice(0,4)){
            room.scale.setScalar(.5+.5*inside);
            room.position.y=-2.5*(1-inside);
          }
          renderer.shadowMap.needsUpdate=true;
        }else if(id>=4 || before>=4){
          const patio=id>=4?id:before;
          const entered=id>=4?t:1-t;
          interiors[patio].position.y=12*(1-entered);
          for(const room of interiors.slice(0,4))room.position.y=-12*entered;
        }else{
          // Keep adjacent walls outside the chosen room as the camera closes in.
          const focus=id>=0?id:before;
          for(const [i,room] of interiors.slice(0,4).entries()){
            if(i!==focus)room.position.y=-6*(id>=0?t:1-t);
          }
        }
        if(progress===1){
          house.position.y=0;
          for(const room of interiors)room.scale.setScalar(1);
          display(id);
        }
        render();
        if(progress<1)frame=requestAnimationFrame(advance);
      }
      advance(start);
    };
    const ray=new T.Raycaster();
    const tap=(event:MouseEvent)=>{
      if(event.target!==renderer.domElement || progress<1)return;
      const rect=node.getBoundingClientRect();
      const pointer=new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(pointer,camera);
      const id=current.current;
      const hit=ray.intersectObjects(id===-2?[house]:interiors.filter(r=>r.visible),true)[0];
      if(id===-2){
        if(hit)show(-1);
      } else if(id===-1){
        const room=hit?.object.parent?.userData.room ?? hit?.object.parent?.parent?.userData.room;
        if(typeof room==="number")show(room);
      } else {
        const prop=hit?.object.parent?.userData.item;
        let picked=props.find(object=>object.ID===prop);
        if(!picked){
          // Small plants can be narrower than a fingertip. Use the nearest
          // projected occupied anchor within the same 44 px touch area.
          let nearest=22;
          for(const object of props){
            if(!slotsByRoom[id]?.includes(object.Slot))continue;
            const point=new T.Vector3(...anchors[object.Slot]);
            point.y+=.20;
            interiors[id].localToWorld(point).project(camera);
            const distance=Math.hypot((pointer.x-point.x)*rect.width/2,(pointer.y-point.y)*rect.height/2);
            if(distance<nearest){
              nearest=distance;
              picked=object;
            }
          }
        }
        if(picked)propClick.current(picked.ID,picked.Slot);
      }
    };
    const resize=new ResizeObserver(()=>{
      renderer.setSize(node.clientWidth,node.clientHeight);
      render();
    });
    const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;render()});
    const lost=(event:Event)=>{event.preventDefault();fail(true)};
    node.addEventListener("click",tap);
    renderer.domElement.addEventListener("webglcontextlost",lost);
    document.addEventListener("visibilitychange",render);
    resize.observe(node);intersection.observe(node);
    render();
    return ()=>{
      cancelAnimationFrame(frame);
      resize.disconnect();intersection.disconnect();
      node.removeEventListener("click",tap);
      renderer.domElement.removeEventListener("webglcontextlost",lost);
      document.removeEventListener("visibilitychange",render);
      navigate.current=()=>{};
      model.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();
    };
  },[home?.facade,home?.season,failed,layout,light,roomsKey]);
  useEffect(()=>navigate.current(view),[view]);
  const selected=views[view];
  useEffect(()=>{
    title(selected?.name??(view===-1?"Kamers":"Ons huis"));
    worldBack.current=view===-2?undefined:()=>{
      if(view===-1)selectItem("");
      show(view===-1?-2:-1);
    };
    return ()=>{worldBack.current=undefined};
  },[view,selected?.name,title,worldBack]);
  const position=(key:string):CSSProperties=>({left:`var(--x-${key},50%)`,top:`var(--y-${key},50%)`});
  function progressFor(taskRoom:string){
    const relevant=tasksInRoom(tasks,taskRoom);
    return {
      done:relevant.filter(task=>task.status==="done" && confirmedOnDay(task.confirmedAt,today)).length,
      open:relevant.filter(task=>task.status==="open" || task.status==="review").length,
    };
  }
  function visit(index:number){
    if(failed){
      enter(views[index].name==="Daktuin"?"Balkon":views[index].name);
      return;
    }
    if(!moving)pick("");
    show(index);
  }
  return <div className="miniature" data-placement={!!moving} data-scene={view<0?"wide":"room"} data-light={light}>
    {failed?<div className="miniatureCanvas miniatureFallback"><Street/></div>:
      <div className="miniatureCanvas" ref={host} data-weather={view===-2?cloud:undefined}
        data-view={view===-2?"outside":selected?.name??"inside"}>
        {view===-2 && <Meadow autumn={home?.season==="herfst"}/>}
        {view===-1 && views.slice(0,4).map((room,index)=>{
          const {done,open}=progressFor(room.taskRoom);
          return <button key={room.name} className="roomMarker" style={position("room-"+index)}
            aria-label={`${room.name} · ${done} klaar vandaag · ${open} open`} onClick={()=>visit(index)}>
            {done+open>0?<span aria-hidden="true" className="roomRing" style={{"--completed":`${100*done/(done+open)}%`} as CSSProperties}/>:null}
            {room.name}
          </button>;
        })}
        {item && !moving && selected?.slots.some(slot=>slot.ID===item.Slot) &&
          <span aria-hidden="true" className="propFocus" style={position(item.Slot)}/>}
        {carried && !stale && selected?.slots.filter(slot=>canPlace(house,carried,slot.ID)).map(slot=>
          <button key={slot.ID} className="placementMarker" style={{...position(slot.ID),marginLeft:`var(--shift-${slot.ID},0px)`}} aria-pressed={destination===slot.ID}
            title={slot.Label} aria-label={"Kies plek in 3D · "+slot.Label} onClick={()=>choose(slot.ID)}>
            {objects.some(object=>object.Slot===slot.ID)?"⇄":"+"}
          </button>)}
      </div>}
    {view<0 && <div role="navigation" aria-label="Huis verkennen" className="miniatureNav">
      {view===-2 && <button className="primary" onClick={()=>show(-1)}>Bekijk de kamers</button>}
      {view===-1 && <select aria-label="Ruimte kiezen" value="" onChange={e=>visit(Number(e.target.value))}>
        <option value="">Kies een ruimte</option>
        {views.map((room,index)=><option key={room.name} value={index}>{room.name}</option>)}
      </select>}
      {view===-2 && <button aria-label="Uiterlijk" onClick={edit}><Settings2/></button>}
      {view===-2 && outside && <button title="Tuin en herinneringen" aria-label="Tuin en herinneringen" onClick={outside}><Fence/></button>}
    </div>}
    {failed && view===-1 && <ul>{views.map((room,index)=>{
      const {done,open}=progressFor(room.taskRoom);
      return <li key={room.name}><button onClick={()=>visit(index)}>
        {room.name} · {done} klaar vandaag · {open} open
      </button></li>;
    })}</ul>}
    {selected && !failed && <>
      {!moving && <div className="roomTools">
        <button aria-expanded={storage} onClick={()=>showStorage(!storage)}><Archive/>Opslag</button>
        {house.Undo && <button disabled={pending} aria-label="Verplaatsing ongedaan maken"
          onClick={()=>void tend("homeUndo",house.Undo,house.Version,{})}><Undo2/></button>}
      </div>}
      {pending && <p role="status">Je ziet de laatst bevestigde inrichting.</p>}
      {storage && <section className="roomPanel"><strong>Opslag</strong>
        {objects.filter(object=>own(object.Seat)&&!object.Slot).map(object=>
          <button className="option" key={object.ID} onClick={()=>begin(object.ID)}>{object.Name} verplaatsen</button>)}
      </section>}
      {!moving && <>
        <select aria-label="Voorwerp bekijken" value={item?.ID??""} onChange={event=>selectItem(event.target.value)}>
          <option value="">Bekijk een voorwerp</option>
          {objects.filter(object=>selected.slots.some(slot=>slot.ID===object.Slot)).map(object=>
            <option key={object.ID} value={object.ID}>{object.Name}</option>)}
        </select>
        {item && selected.slots.some(slot=>slot.ID===item.Slot) && <section className="roomPanel" aria-label="Voorwerp">
          <strong>{item.Name}</strong><p>{selected.slots.find(slot=>slot.ID===item.Slot)?.Label}</p><p>{itemDisplay(garden,item).summary} · {garden.Plants.find(plant=>plant.Seat===item.Seat && item.Seat)?.Resident ?? "Samen"}</p>
          {own(item.Seat) && <button disabled={pending} className="option" onClick={()=>begin(item.ID)}>Verplaatsen</button>}
        </section>}
      </>}
      {!moving && <RoomTasks room={selected.taskRoom} tasks={tasks} waiting={waiting} openTask={id=>openTask(id,selected.name)} expanded={selected.name===initialRoom}/>}
      {!moving && completion(selected.taskRoom)}
    </>}
    {carried && moving && !failed && view!==-2 && <form className="roomPanel houseMove" onSubmit={e=>{
      e.preventDefault();
      if(!destination||stale||pending||!canPlace(house,carried,destination))return;
      void tend("homeMove",carried.ID,moving.version,{Title:destination});
      start(undefined);
      choose("");
      showStorage(false);
    }}>
      <label>Verplaats {carried.Name} naar
        <select aria-label="Bestemming" value={destination} onChange={e=>choose(e.target.value)} disabled={stale}>
          <option value="">Kies een plek</option>
          {carried.Slot && <option value="opslag">Opslag</option>}
          {views.map(room=><optgroup label={room.name} key={room.name}>
            {room.slots.filter(slot=>canPlace(house,carried,slot.ID)).map(slot=><option key={slot.ID} value={slot.ID}>{slot.Label}</option>)}
          </optgroup>)}
        </select>
      </label>
      {stale && <p role="status">De inrichting is gewijzigd. Kies het voorwerp opnieuw.</p>}
      {occupied && <p>{occupied.Name} gaat naar {carried.Slot?"de oude plek":"opslag"}.</p>}
      <button disabled={stale || pending || !destination || !canPlace(house,carried,destination)}>Verplaats bevestigen</button>
      <button type="button" className="option" onClick={()=>{start(undefined);choose("")}}>Annuleren</button>
    </form>}
  </div>;
}
