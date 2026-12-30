import { useContext } from "react";
import { Neighbourhood, interiorID, interiors } from "./facade";

export { SceneTabby as WindowCat } from "./tabby";

export function WindowFrame() {
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const p = style === "basis" ? undefined : interiors[style];
  return <svg className="sillFrame" data-interior={style} viewBox="0 0 360 205" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0H360V168H0Z" fill="#ffefd1" opacity=".19"/>
    <path d="M0 50H360M116 0V175M244 0V175" stroke="#718898" opacity=".3" strokeWidth="10"/>
    <path d="M0 48H360M114 0V175M242 0V175" stroke={p?.frame ?? "#fffdf5"} strokeWidth="7"/>
    <path d="M5 0V170H355V0Z" fill="none" stroke={p?.frame ?? "#fffdf5"} strokeWidth="11"/>
    {[0,1].map(i=><g key={i} transform={i?"translate(360) scale(-1 1)":""}>
      <path d="M0 0H52Q43 74 13 111Q29 137 27 173H0" fill={p?.fabric ?? "#eac2a2"}/>
      <path d="M0 0H31Q29 58 10 109Q20 144 16 174H0" fill={p?.wall ?? "#f5d7b6"}/>
      <path d="M12 0Q12 65 4 110Q11 150 8 174M41 0Q39 54 13 106" fill="none" stroke={p?.deep ?? "#cb9276"} strokeWidth="3"/>
      <path d="M0 107L17 103L19 111L0 116" fill={p?.accent ?? "#98674d"}/>
    </g>)}
    <path d="M0 164H360V205H0" fill={p?.floor ?? "#edc69a"}/>
    <path d="M0 185H360V205H0" fill={p?.wood ?? "#cb8e64"}/>
    <path d="M0 186H360M10 175Q42 171 76 174T150 174M195 180Q231 177 262 180T349 178M24 198Q89 192 166 198T347 196" fill="none" stroke="#ac684b" opacity=".5" strokeWidth="1.4"/>
    <path d="M0 186H360" stroke="#ffe1b6" strokeWidth="3"/>
  </svg>;
}
