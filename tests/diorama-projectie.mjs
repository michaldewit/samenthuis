import {compactShell, compactOpenSill, compactLowerFlight, stairTurn, compactUpperFlight} from "../art/compact-casco.mjs";
import assert from "node:assert/strict";
import {familyShell, shellFaces, shellStage} from "../art/gezinswoning-casco.mjs";
import {readFileSync} from "node:fs";
import {axes, camera, depth, familyProjection, percent, room, round, upperRooms, detailCamera, detailLandmarks, projector, project} from "../art/projectie.mjs";
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"));
const survey=read("../art/warme-woning-meetpunten.json");
const catalogue=read("../web/proefwoning-camera.json").rooms;
const floors=read("../web/verdiepingscamera.json");
const angled=projector(detailCamera);
const angledPercent=point=>angled(point).map(n=>round(n/10));

function verifyStoreys() {
  assert.notEqual(detailCamera.pitch,camera.pitch);
  for (const [kind,source] of Object.entries(room)) {
    const {detail,landmarks,target}=floors.beneden.rooms[kind];
    assert.deepEqual(target,project(source.target).map(round));
    assert.deepEqual(detail.objects,Object.fromEntries(Object.entries(source.objects).map(([id,p])=>[id,angledPercent(p)])));
    assert.deepEqual(detail.plant,angledPercent(source.plant));
    assert.ok(Math.abs(detail.detail.width/detail.detail.height-detail.frame[2]/detail.frame[3])<.005);
    const [left,top,width,height]=detail.frame;
    for (const [id,position] of Object.entries(detailLandmarks[kind])) {
      assert.deepEqual(landmarks[id].overview,project(position).map(round));
      assert.deepEqual(landmarks[id].detail,angledPercent(position));
      const [x,y]=landmarks[id].detail;
      assert.ok(x>left && y>top && x<left+width && y<top+height,id);
    }
  }
  const family=read("../web/gezinswoning-beelden.json");
  const survey=read("../art/gezinswoning-meetpunten.json");
  const faces=shellFaces();
  assert.deepEqual(family.shell,Object.fromEntries(Object.entries(faces).map(([id,points])=>[
    id,points.map(point=>shellStage(point).map(round)),
  ])));
  assert.equal(faces.side[0][1],0);
  assert.equal(faces.side[1][1],familyShell.depth);
  assert.ok(familyShell.ridgeZ-familyShell.eave>1);
  assert.ok(faces.rearSlope[0][2]>faces.rearSlope[3][2]);
  assert.ok(Object.values(family.shell).flat().every(point=>point.every(value=>value>=0 && value<=1000)));

  assert.deepEqual(family.origin,familyProjection.origin);
  assert.equal(family.scale,familyProjection.scale);
  assert.deepEqual(family.offsets,familyProjection.floors.map((height,level)=>
    level===0?0:round(project([0,0,height+.01-2.69])[1]-project([0,0,0])[1])));
  for (const [kind,{offset,width,marks}] of Object.entries(survey)) {
    const {frame:[x,y,w,h]}=floors.beneden.rooms[kind].detail;
    assert.deepEqual(family.details[kind],{
      asset:`gezin-detail-${kind}`,width,height:Math.round(width*h/w),
    });
    for (const {name,world,pixel} of marks) {
      const projected=angled(world).map((n,i)=>(n/10-[x,y][i])*width/w+(i===0?offset:0));
      assert.ok(Math.hypot(pixel[0]-projected[0],pixel[1]-projected[1])<=9,`${kind}: ${name}`);
    }
  }
  const levels=[floors.beneden,floors.boven];
  assert.ok(levels.every(({frame})=>frame[2]>700 && frame[3]>350));
}

export async function markDetailLandmarks(art,kind) {
  const {landmarks,detail:{frame}}=floors.beneden.rooms[kind];
  return art.evaluate((node,{landmarks,frame})=>{
    const marks=[];
    const canvas=document.createElementNS("http://www.w3.org/2000/svg","svg");
    canvas.dataset.projectionDebug="";
    canvas.setAttribute("viewBox",frame.join(" "));
    canvas.setAttribute("aria-hidden","true");
    Object.assign(canvas.style,{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:9});
    for(const [id,{detail:[x,y]}] of Object.entries(landmarks)){
      const dot=document.createElementNS(canvas.namespaceURI,"circle");
      for(const [key,value] of Object.entries({cx:x,cy:y,r:.36,fill:"#144c91",stroke:"#fff2d1","stroke-width":.14})) dot.setAttribute(key,value);
      canvas.append(dot);
      marks.push(id);
    }
    node.append(canvas);
    return marks;
  },{landmarks,frame});
}
const familyPoint = point=>percent(point).map((coordinate,index)=>
  round(coordinate*familyProjection.scale+familyProjection.origin[index]/10));

export function verifyCamera() {
  const side=compactOpenSill();
  assert.ok(side.every(point=>point[0]===compactShell.width));
  assert.equal(side[1][1],compactShell.depth);
  assert.ok(side.every(([, ,height])=>height<=compactShell.sill));
  const lower=compactLowerFlight();
  const [x0,,z0]=lower[0];
  const [x1,y1,z1,run1,depth1,rise1]=lower.at(-1);
  assert.equal(z0,0);
  assert.ok(x0<x1);
  assert.ok(Math.abs(x1+run1-stairTurn.x)<1e-9);
  assert.ok(Math.abs(y1+depth1-stairTurn.y)<1e-9);
  assert.ok(Math.abs(z1+rise1-stairTurn.z)<1e-9);
  const [,start,bottom]=compactUpperFlight()[0];
  assert.equal(start,stairTurn.y);
  assert.equal(bottom,stairTurn.z);
  const [,y,z,,run,rise]=compactUpperFlight().at(-1);
  assert.ok(Math.abs(y+run-compactShell.landing)<1e-9);
  assert.ok(Math.abs(z+rise-compactShell.floors[1])<1e-9);
  verifyStoreys();
  const [horizontal, vertical] = [0,1].map(axis=>axes.map(vector=>vector[axis]));
  const dot = (a,b)=>a.reduce((total,item,i)=>total+item*b[i],0);
  assert.ok(Math.abs(dot(horizontal,horizontal)-1)<1e-12);
  assert.ok(Math.abs(dot(vertical,vertical)-1)<1e-12);
  assert.ok(Math.abs(dot(horizontal,vertical))<1e-12);
  for (const point of survey.series) {
    const projected=percent(point.world).map(value=>value*survey.referenceWidth/100);
    for(const state of ["open","closed"]) {
      const observed=point[state];
      if (!observed) continue;
      const error=Math.hypot(observed[0]-projected[0],observed[1]-projected[1]);
      assert.ok(error<=14,`${point.name} (${state}): ${error.toFixed(1)} px afwijking bij ${survey.referenceWidth}px`);
    }
  }
  for(const [kind,model] of Object.entries({...room,...upperRooms})) {
    const scene=catalogue[kind];
    assert.deepEqual(scene.plant,percent(model.plant));
    assert.deepEqual(scene.objects,Object.fromEntries(Object.entries(model.objects).map(([id,p])=>[id,percent(p)])));
    if (model.cat) assert.deepEqual(scene.cat,percent(model.cat));
    assert.ok(scene.detail.width>=640 && scene.detail.width/camera.canvas<1);
    if (kind in room) {
      const family=catalogue["gezinsrijhuis-"+kind];
      assert.deepEqual(family.plant,familyPoint(model.plant));
      assert.deepEqual(family.objects,Object.fromEntries(Object.entries(model.objects).map(([id,p])=>[id,familyPoint(p)])));
    }
  }
}

export async function addGeometryGrid(node,kind) {
  const lines=[];
  const markers=[];
  const family=kind?.startsWith("gezinsrijhuis-");
  const selected=family ? kind.split("-").at(-1) : kind;
  const map=family ? familyPoint : percent;
  for(const [name,model] of Object.entries({...room,...upperRooms})) {
    if (selected && selected!==name) continue;
    const end=model.x+model.width;
    const front=name in upperRooms ? 2.36 : 0;
    const floor=name in upperRooms ? 2.69 : 0;
    for(let x=model.x;x<end+.01;x+=.5) lines.push([[x,front,floor],[x,depth,floor]]);
    for(let y=front;y<=depth;y+=.5) lines.push([[model.x,y,floor],[end,y,floor]]);
    lines.push([[model.x,depth,floor],[model.x,depth,floor+2.62]]);
    markers.push(model.plant,...Object.values(model.places ?? {}),...Object.values(model.objects));
    if(model.cat) markers.push(model.cat);
  }
  return node.evaluate((container,{frame,grid,points})=>{
    const ns="http://www.w3.org/2000/svg";
    const overlay=document.createElementNS(ns,"svg");
    overlay.dataset.projectionDebug="";
    overlay.setAttribute("viewBox",frame.join(" "));
    overlay.setAttribute("aria-hidden","true");
    Object.assign(overlay.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"9"});
    for(const [from,to] of grid){
      const line=document.createElementNS(ns,"path");
      line.setAttribute("d",`M${from.join(" ")}L${to.join(" ")}`);
      line.setAttribute("stroke","#107796");
      line.setAttribute("stroke-width",".15");
      line.setAttribute("opacity",".68");
      overlay.append(line);
    }
    for(const [x,y] of points){
      const marker=document.createElementNS(ns,"circle");
      marker.setAttribute("cx",x);
      marker.setAttribute("cy",y);
      marker.setAttribute("r",".4");
      marker.setAttribute("fill","#f3d586");
      marker.setAttribute("stroke","#18364d");
      marker.setAttribute("stroke-width",".13");
      overlay.append(marker);
    }
    const height=container.getBoundingClientRect().height;
    container.append(overlay);
    if (getComputedStyle(overlay).position!=="absolute" || Math.abs(height-container.getBoundingClientRect().height)>.5) {
      throw new Error("Het tijdelijke raster verandert het getoonde kader");
    }
  },{frame:kind?(catalogue[kind].full?.frame ?? catalogue[kind].frame):[0,0,100,100],grid:lines.map(line=>line.map(map)),points:markers.map(map)});
}
