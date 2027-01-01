import {depth} from "./projectie.mjs";

export const compactShell = {
  width:8.15, depth, floors:[0,2.69], eave:5.29,
  ridge:[2.35,6.87], landing:2.37, sill:.21,
};

export function compactOpenSill() {
  const {width:x,depth:y,sill:z}=compactShell;
  return [[x,0,0],[x,y,0],[x,y,z],[x,0,z]];
}

export const stairTurn = {x:6,y:.99,z:1.26, width:1.04, depth:.82};

export function compactLowerFlight() {
  const {x,y,z,depth}=stairTurn;
  const count=7, run=.25, rise=z/count;
  return Array.from({length:count},(_,i)=>[x-(count-i)*run,y-depth,i*rise,run,depth,rise]);
}

// Exposed upper flight. Its last tread meets the landing at the same plane
// in the full cutaway, the isolated storey and the room camera.
export function compactUpperFlight() {
  const {floors:[,floor],landing}=compactShell;
  const {x,y:start,z:bottom,width}=stairTurn;
  const count=8;
  const run=(landing-start)/count, rise=(floor-bottom)/count;
  return Array.from({length:count},(_,i)=>[x,start+i*run,bottom+i*rise,width,run,rise]);
}
