import type { ReactNode } from "react";
import { Street } from "./Street";
import { WindowCat } from "./windowArt";
import type { Pose } from "./vitality";

export type Chapter = {
  ID: string;
  Name: string;
  Room: string;
  Scene: keyof typeof furniture;
  Cat: Pose;
  Completed: number;
  Mature: number;
  Unlocked: boolean;
  Slots: { ID: string; Label: string; X: number; Y: number }[];
};

const oak = "#ce9d72";
const furniture = {
  window: { color: "#fff8ec", shape: "M44 104H286V115H44Z", wood: oak },
  shelf: { color: "#f5e7d6", shape: "M62 94H266V106H62ZM73 106H80V136H73ZM250 106H257V136H250Z", wood: oak },
  sofa: { color: "#e2eee7", shape: "M90 80Q90 68 102 68H226Q239 68 239 80V111H90Z", wood: "#69978d" },
  counter: { color: "#edf2e8", shape: "M27 75H302V121H27Z", wood: "#7c9b87" },
  balcony: { color: "#e3edf5", shape: "M25 79H305V119H25ZM40 85V114H49V85ZM65 85V114H74V85ZM90 85V114H99V85ZM115 85V114H124V85ZM140 85V114H149V85ZM165 85V114H174V85ZM190 85V114H199V85ZM215 85V114H224V85ZM240 85V114H249V85ZM265 85V114H274V85Z", wood: "#647b8c" },
  garden: { color: "#e2efd9", shape: "M0 108Q91 58 171 109Q229 65 330 100V148H0Z", wood: "#88ac77" },
  roof: { color: "#dceaf6", shape: "M24 116V89H50V70H75V87H96V59H123V84H149V117Z M185 117V85H213V58H242V83H275V67H303V117Z", wood: "#8093ae" },
};

export function ChapterScene({ chapter, objectAt, pick }: {
  chapter: Chapter; pick:(slot:string)=>void;
  objectAt: (id: string) => ReactNode;
}) {
  const { color, shape, wood } = furniture[chapter.Scene];
  return <div className="chapterScene" style={{backgroundColor: color}}>
    <Street interior/>
    <svg viewBox="0 0 330 148" preserveAspectRatio="none">
      <path d="M0 103H330V148H0Z" fill={oak}/>
      <path d={shape} fill={wood} fillRule="evenodd"/>
      <path d="M0 132H330M0 141H330" fill="none" stroke="#674b36" opacity=".25"/>
    </svg>
    {chapter.Slots.map(slot => (
      <button className="chapterObject" onClick={()=>pick(slot.ID)} aria-label={slot.Label+" bekijken"} key={slot.ID} style={{left: slot.X+"%", top: slot.Y+"%"}}>
        {objectAt(slot.ID) ?? "+"}
      </button>
    ))}
    <WindowCat pose={chapter.Cat}/>
  </div>;
}
