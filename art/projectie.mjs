// Metres and an orthographic camera shared by the authored house and room layers.
const radians = degrees => degrees * Math.PI / 180;
const yaw = radians(30);
const pitch = radians(32);
export const camera = {yaw:30,pitch:32,scale:89,origin:[86,703],canvas:1000};
export const familyProjection = {scale:.88, origin:[25,80], floors:[0,2.55,5.10]};
export const axes = [
  [Math.cos(yaw), Math.sin(pitch)*Math.sin(yaw)],
  [Math.sin(yaw), -Math.sin(pitch)*Math.cos(yaw)],
  [0, -Math.cos(pitch)],
];
export function project([x,y,z]) {
  const {origin:[ox,oy],scale} = camera;
  return [ox+scale*(x*axes[0][0]+y*axes[1][0]),oy+scale*(x*axes[0][1]+y*axes[1][1]+z*axes[2][1])];
}
export const round = n => Number(n.toFixed(4));
export const percent = point => project(point).map(n=>round(n/10));
export const outline = points => "M"+points.map(p=>percent(p).join(" ")).join(" ")+"Z";
export const trace = points => "M"+points.map(p=>percent(p).join(" ")).join(" ");
export const room = {
  woonkamer:{x:0.18,width:4.0,plant:[.34,2.84,1.12],cat:[2.97,1.02,0.01],target:[2.2,1.15,0],places:{kamerplank:[1.07,3.95,1.03],boekenkasthoek:[.83,.67,.01]},objects:{zitbank:[2.4,3.07,.57],salontafel:[2.6,1.93,.43]}},
  keuken:{x:4.28,width:3.82,plant:[7.42,3.32,.92],target:[6.13,1.05,0],places:{keukenrek:[7.68,4.06,1.67]},objects:{vaatwasser:[4.96,3.38,.47],aanrecht:[6.9,3.43,.92],gootsteen:[5.91,3.49,.92]}},
};
export const upperRooms = {
  slaapkamer:{
    x:.18,width:3.98,plant:[3.56,3.83,3.39],target:[2.44,3.1,3.28],
    objects:{bed:[2.18,3.26,3.285],nachtkast:[3.59,3.68,3.12]},
  },
  hal:{
    x:4.16,width:3.94,plant:[7.5,3.98,3.31],target:[5.21,3.15,2.70],
    objects:{deurmat:[5.14,2.98,2.704]},
  },
};
export const depth = 4.3;
export const bounds = (points, padding=0) => {
  const projected = points.map(project);
  const xs=projected.map(p=>p[0]), ys=projected.map(p=>p[1]);
  return [Math.floor(Math.min(...xs)-padding),Math.floor(Math.min(...ys)-padding),
    Math.ceil(Math.max(...xs)+padding),Math.ceil(Math.max(...ys)+padding)];
};
