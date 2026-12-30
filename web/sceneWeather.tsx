import "./sceneWeather.css";

export function SceneWeather({ cloud, clip }: { cloud?: string; clip?: string }) {
  if (!cloud) return null;
  return <svg className="sceneWeather" viewBox="0 0 100 100" preserveAspectRatio="none"
    data-scene-weather={cloud} style={clip ? {clipPath: clip} : undefined} aria-hidden="true">
    {cloud === "regen" || cloud === "storm" ? <>
      <path className="sceneOvercast" d="M0 0h100v23Q83 32 69 24T37 26Q20 34 0 21Z"/>
      <g className="sceneRain">
        {Array.from({length:16},(_,index)=>{
          const x = 2 + (index * 29) % 106;
          const y = 5 + (index * 17) % 89;
          return <path key={index} d={`M${x} ${y}l-3 6m-2 5-1 2`}/>;
        })}
      </g>
      {cloud === "storm" && <path className="sceneLightning" d="M73 15l-7 11h5l-7 10 13-14h-5l5-7Z"/>}
    </> : cloud === "zon" ? <path className="sceneSunwash" d="M0 0h62L0 75Z"/> :
      <path className="sceneHighCloud" d={cloud === "stapel"
        ? "M0 21Q6 14 12 17Q20 2 32 10Q39 11 42 17Q51 15 56 22H0Z"
        : "M3 14Q29 5 60 6Q34 9 10 17ZM42 26Q64 12 97 12Q71 16 51 28Z"}/>}
  </svg>;
}
