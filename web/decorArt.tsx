import { seasonalArt, SeasonArt } from "./seasonArt";
import { BookOpen, Flower2, Lamp, PanelTop, Sprout } from "lucide-react";

export function DecorIcon({ item }: { item: string }) {
  if (seasonalArt.includes(item)) return <SeasonArt item={item}/>;
  if (["clay","blue","hanger"].includes(item)) return <svg viewBox="0 0 60 60" aria-hidden="true">
    {item==="hanger" && <path d="M9 31L30 3l21 28" fill="none" stroke="#a57a50" strokeWidth="3"/>}
    <path d="M10 27h40l-5 25q-14 6-30 0Z" fill={item==="blue"?"#5287ad":"#c97450"}/>
    <rect x="7" y="23" width="46" height="9" rx="4" fill={item==="blue"?"#84b7ce":"#e8a17b"}/>
    <path d="M14 37q8 9 16 0 8 9 16 0" stroke="#fff1dc" strokeWidth="3" fill="none"/>
  </svg>;
  if (item==="chair" || item==="zomerstoel") return <svg viewBox="0 0 64 60" aria-hidden="true">
    <ellipse cx="32" cy="54" rx="25" ry="4" fill="#67462c35"/>
    <path d="M16 37v15m29-17v14M27 41v13m28-22v12" stroke="#76543a" strokeWidth="3.5" strokeLinecap="round"/>
    <path d="M11 35l28-9 18 6-27 12Z" fill="#b78455" stroke="#674c3c" strokeWidth="1.5"/>
    <path d="M12 34L9 19l27-9 4 17-29 9Z" fill="#a77852" stroke="#72513d" strokeWidth="2"/>
    <path d="M12 23l26-9M13 28l26-8M18 36l18 6m-9-10l17 6m-9-9l17 6" stroke="#e4b481" strokeWidth="2" fill="none"/>
    <path d="M12 34l4-7 10 2m13-2l5-7 11 3" stroke="#654833" strokeWidth="2" strokeLinecap="round" fill="none"/>
  </svg>;
  if (item==="can") return <svg viewBox="0 0 64 60" aria-hidden="true">
    <ellipse cx="31" cy="54" rx="22" ry="4" fill="#68492f32"/>
    <path d="M33 33Q53 17 55 30q0 12-16 14" stroke="#587769" strokeWidth="4" fill="none"/>
    <path d="M22 42L9 26l4-3 15 10" fill="#719582" stroke="#405f55" strokeWidth="2"/>
    <path d="M6 23l5-5 6 6-6 6Z" fill="#c5895f" stroke="#7a5440" strokeWidth="1.5"/>
    <path d="M21 29h21l-1 22q-10 5-20 0Z" fill="#80a38c" stroke="#466759" strokeWidth="2"/>
    <ellipse cx="31" cy="29" rx="11" ry="4" fill="#526f64" stroke="#b0c2a4" strokeWidth="2"/>
  </svg>;
  if (item==="boeken") return <BookOpen aria-hidden="true"/>;
  const Icon = item==="lantern" || item==="vloerlamp" ? Lamp : item==="shelf" ? PanelTop : item==="garland" ? Flower2 : Sprout;
  return <Icon aria-hidden="true"/>;
}
