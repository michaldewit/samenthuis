import {depth, familyProjection, projector, camera} from "./projectie.mjs";

// The facade runs along x, y runs front to back and z is height, all in metres.
export const familyShell = {
  width:8.15, depth, floors:familyProjection.floors, eave:7.68,
  ridgeY:2.15,ridgeZ:9.16, cut:1.72, rearRoof:4.43, overhang:.15,
};

export function shellFaces(model=familyShell) {
  const {width,depth:d,eave,ridgeY,ridgeZ,rearRoof,overhang}=model;
  const left=-overhang,right=width+overhang;
  return {
    side:[[width,0,0],[width,d,0],[width,d,eave],[width,ridgeY,ridgeZ],[width,0,eave]],
    rearSlope:[[left,ridgeY,ridgeZ],[right,ridgeY,ridgeZ],[right,rearRoof,eave],[left,rearRoof,eave]],
    frontSlope:[[left,-overhang,eave],[right,-overhang,eave],[right,ridgeY,ridgeZ],[left,ridgeY,ridgeZ]],
  };
}

export function shellStage(point) {
  const projected=projector(camera)(point);
  return projected.map((value,axis)=>value*familyProjection.scale+familyProjection.origin[axis]);
}

export function drawFamilyShell({poly,line,box,oak,front=false}) {
  const m=familyShell;
  const faces=shellFaces(m);
  const {width,depth:d,eave,ridgeY,ridgeZ,cut,overhang}=m;
  const yz=(y,z,w,h)=>[[width+.006,y,z],[width+.006,y+w,z],[width+.006,y+w,z+h],[width+.006,y,z+h]];
  let edge=poly(faces.side,"#ad8870","#765744",1.4);
  const mortar="#d4b79b";
  for(let row=1;row<40;row++){
    const z=row*.19;
    edge+=line([[width+.013,0,z],[width+.013,d,z]],mortar,.68);
    for(let y=(row%2?.23:0)+.08;y<d;y+=.46)
      edge+=line([[width+.013,y,z-.19],[width+.013,y,z]],mortar,.55);
  }
  for(const base of m.floors){
    const y=.82,z=base+.83;
    edge+=poly(yz(y-.06,z-.085,1.38,1.35),"#c7a989");
    edge+=poly(yz(y,z,1.25,1.18),"#e5cfad","#745e50",.95);
    edge+=poly(yz(y+.075,z+.078,1.10,1.024),"#a7aea0","#8b8878",.8);
    edge+=line([[width+.011,y+.61,z+.08],[width+.011,y+.61,z+1.09]],"#e8d3b0",2.2);
    edge+=box(width-.015,y-.09,z-.11,.15,1.42,.09,oak);
  }
  edge+=poly(faces.rearSlope,"#a96e57","#774f42",1.5);
  const roofStart=front?-overhang:width-1.05;
  const frontSlope=[[roofStart,-overhang,eave],[width+overhang,-overhang,eave],
    [width+overhang,ridgeY,ridgeZ],[roofStart,ridgeY,ridgeZ]];
  edge+=poly(front?faces.frontSlope:frontSlope,"#be8165","#774f42",1.5);
  for(let row=1;row<=7;row++){
    const t=row/8;
    const z=ridgeZ-(ridgeZ-eave)*t;
    const rear=ridgeY+(m.rearRoof-ridgeY)*t;
    const near=ridgeY-(ridgeY+overhang)*t;
    edge+=line([[-overhang,rear,z],[width+overhang,rear,z]],"#8f5c4a",.82);
    edge+=line([[roofStart,near,z],[width+overhang,near,z]],"#955f4b",.78);
  }
  edge+=line([[-overhang,ridgeY,ridgeZ],[width+overhang,ridgeY,ridgeZ]],"#784e42",3);
  if(!front){
    // Exposed posts and slabs meet the same cut plane at both floor heights.
    edge+=box(.04,cut,0,.16,.13,eave-.16,oak);
    for(const floor of m.floors.slice(1)){
      edge+=box(.04,cut-.025,floor-.17,width-.08,.15,.17,oak);
    }
  }
  return edge;
}
