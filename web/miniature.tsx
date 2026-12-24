import { useContext, useEffect, useRef, useState } from "react";
import * as T from "three";
import { Neighbourhood, useLight } from "./facade";
import { tasksInRoom, RoomTasks } from "./roomTasks";
import { Street } from "./Street";
import { corners, rooms, workshop } from "./diorama";
import type { HouseObject } from "./house";
import "./house.css";
import "./miniature.css";

type Task = Parameters<typeof tasksInRoom>[0][number] & { day:string };
type Props = {
  tasks:readonly Task[]; today:string; enter:(room:string)=>void; cloud?:string;
  objects:HouseObject[]; waiting:ReadonlySet<string>; openTask:(id:string,room:string)=>void;
};
// -2 is the garden, -1 the cutaway, 0–3 are the furnished rooms.
export default function Miniature({tasks,today,enter,cloud,objects,waiting,openTask}:Props) {
  const home=useContext(Neighbourhood);
  const [view,show]=useState(-2);
  const [failed,fail]=useState(false);
  const light=useLight();
  const host=useRef<HTMLDivElement>(null);
  const navigate=useRef<(target:number)=>void>(()=>{});
  const current=useRef(view);
  current.current=view;
  const layout=JSON.stringify(objects.map(({Slot,Model,Kind})=>({Slot,Model,Kind})));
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
    const interiors=rooms.map((_,i)=>model.room(i,home.facade,JSON.parse(layout)));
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
      const scale=position.w/2;
      camera.left=-scale;camera.right=scale;
      camera.top=scale*node.clientHeight/node.clientWidth;
      camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      target.set(position.x,position.y,position.z);
      eye.set(Math.sin(angle)*10,angle*14,Math.cos(angle)*10);
      camera.position.copy(target).add(eye);
      camera.lookAt(target);
      renderer.render(scene,camera);
    }
    function display(id:number){
      house.visible=id===-2;
      interiors.forEach((room,i)=>{
        room.visible=id===-1||id===i;
        room.position.set(corners[i][0],0,corners[i][1]);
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
      let switched=false;
      if(!crossing)display(-1);
      function advance(now:number){
        progress=motion.matches||!visible||document.hidden||before===id?1:Math.min(1,(now-start)/500);
        node.dataset.moving=String(progress<1);
        const t=progress*progress*(3-2*progress);
        position.lerpVectors(from,to,t);
        angle=T.MathUtils.lerp(initialAngle,id===-2?.46:.76,t);
        if(crossing){
          position.w-=Math.sin(t*Math.PI)*3;
          if(!switched && t>=.5){display(id);switched=true;}
        }
        if(progress===1)display(id);
        render();
        if(progress<1)frame=requestAnimationFrame(advance);
      }
      advance(start);
    };
    const ray=new T.Raycaster();
    const tap=(event:MouseEvent)=>{
      const rect=node.getBoundingClientRect();
      const pointer=new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
      ray.setFromCamera(pointer,camera);
      const id=current.current;
      const hit=ray.intersectObjects(id===-2?[house]:interiors.filter(r=>r.visible),true)[0];
      if(!hit)return;
      if(id===-2)show(-1);
      else if(id===-1)show(rooms.indexOf(hit.object.parent?.userData.room));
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
  },[home?.facade,home?.season,failed,layout,light]);
  useEffect(()=>navigate.current(view),[view]);
  const selected=rooms[view];
  return <div className="miniature" data-light={light}>
    {failed?<div className="miniatureCanvas miniatureFallback"><Street/></div>:
      <div className="miniatureCanvas" ref={host} aria-hidden="true" data-weather={view===-2?cloud:undefined}
        data-view={view===-2?"outside":selected??"inside"}/>}
    <button className="primary full" onClick={()=>show(view===-1?-2:-1)}>
      {view===-2?"Bekijk de kamers":selected?"Alle kamers":"Naar buiten"}
    </button>
    {view===-1 && <ul>{rooms.map((room,i)=>{
      const relevant=tasksInRoom(tasks,room);
      const done=relevant.filter(t=>t.status==="done" && t.day===today).length;
      const remaining=relevant.filter(t=>t.status==="open"||t.status==="review").length;
      return <li key={room}><button onClick={()=>failed?enter(room):show(i)}>
        <strong>{room}</strong><small>{done} klaar vandaag · {remaining} open</small>
        <span aria-hidden="true"><i style={{width:100*done/(done+remaining||1)+"%"}}/></span>
      </button></li>;
    })}</ul>}
    {selected && <>
      <button className="option" onClick={()=>enter(selected)}>{selected} inrichten</button>
      <RoomTasks room={selected} tasks={tasks} waiting={waiting} openTask={id=>openTask(id,selected)} expanded/>
    </>}
  </div>;
}
