import {depth} from "./projectie.mjs";

export const compactShell = {
  width:8.15, depth, floors:[0,2.69], eave:5.29,
  ridge:[2.35,6.87], landing:2.37,
};

export function compactSide() {
  const {width:x,depth:y,eave:z,ridge:[ry,rz]}=compactShell;
  return [[x,0,0],[x,y,0],[x,y,z],[x,ry,rz],[x,0,z]];
}

// Exposed upper flight. Its last tread meets the landing at the same plane
// in the full cutaway, the isolated storey and the room camera.
export function compactUpperFlight() {
  const {floors:[,floor],landing}=compactShell;
  const start=.27,bottom=1.26,count=8;
  const run=(landing-start)/count, rise=(floor-bottom)/count;
  return Array.from({length:count},(_,i)=>[6,start+i*run,bottom+i*rise,1.04,run,rise]);
}
