import { useId } from "react";
import "./sceneWeather.css";

export function SceneWeather({ cloud, clip }: { cloud?: string; clip?: string }) {
  const light = useId();
  if (!cloud) return null;
  return <svg key={cloud} className="sceneWeather" viewBox="0 0 100 100" preserveAspectRatio="none"
    data-scene-weather={cloud} data-glass={clip ? true : undefined} style={clip ? {clipPath: clip} : undefined} aria-hidden="true">
    {cloud === "regen" || cloud === "storm" ? <>
      <path className="sceneOvercast" d="M7 19Q10 11 21 12Q33 4 46 13Q57 15 55 22Q49 26 32 24Q17 27 7 19Z"/>
      <path className="sceneOvercast" d="M41 17Q48 11 60 13Q73 5 82 11Q94 10 95 18Q94 26 82 24Q69 30 53 24Q45 25 41 17Z"/>
      <g className="sceneRain">
        {Array.from({length:16},(_,index)=>{
          const x = 2 + (index * 29) % 106;
          const y = 5 + (index * 17) % 89;
          return <path key={index} d={`M${x} ${y}l-3 6m-2 5-1 2`}/>;
        })}
      </g>
      {cloud === "storm" && <path className="sceneLightning" d="M73 15l-7 11h5l-7 10 13-14h-5l5-7Z"/>}
    </> : cloud === "zon" ? <>
      <defs><radialGradient id={light}>
        <stop stopColor="#ffe4a0"/><stop offset="1" stopColor="#ffe4a0" stopOpacity="0"/>
      </radialGradient></defs>
      <ellipse className="sceneSunwash" cx="29" cy="26" rx="25" ry="22" fill={`url(#${light})`}/>
    </> : <path className="sceneHighCloud" d={cloud === "stapel"
      ? "M9 19Q9 14 16 15Q20 8 28 10Q33 4 40 9Q44 10 46 14Q56 12 58 18Q57 22 48 22H20Q10 23 9 19Z"
      : "M7 14Q29 5 60 6Q34 9 12 17ZM42 26Q64 12 94 12Q71 16 51 28Z"}/>}
  </svg>;
}
