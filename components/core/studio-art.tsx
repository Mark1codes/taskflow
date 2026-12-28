type Scene = "mail" | "shared" | "calendar" | "assistant" | "plan"

export function StudioArt({scene}: {scene:Scene}) {
  return (
    <svg aria-hidden="true" className="mx-auto block w-52 max-w-full" viewBox="0 0 240 156" fill="none" stroke="#212822" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="120" cy="135" rx="79" ry="6" fill="#87968e" opacity=".15" stroke="none"/>
      <path d="M21 96Q3 56 59 60T164 30T217 97" stroke="#9faea6" strokeDasharray="2 6"/>
      <path d="M34 38v12m-6-6h12m165 57v12m-6-6h12" stroke="#278453"/>
      <g transform="rotate(-7 117 80)">
        {scene === "mail" && <>
          <path d="M60 66l58-45 62 45v60H60z" fill="#b8dcca"/>
          <rect x="78" y="32" width="84" height="79" rx="5" fill="#fff"/>
          <path d="M91 47h23m-23 9h39m-39 9h32" stroke="#9ca8a1"/>
          <path d="M60 66l60 35 60-35v60H60z" fill="#e4f3eb"/>
          <path d="M60 126l51-32q9-6 18 0l51 32z" fill="#f8faf7"/>
        </>}
        {scene === "shared" && [0,1].map(i=><g key={i} transform={i ? "translate(70 14) rotate(13 80 80)" : ""}>
          <rect x="49" y="35" width="77" height="83" rx="8" fill={i ? "#fff":"#dcf0e5"}/>
          <circle cx="87" cy="62" r="10" fill={i ? "#acd9bf":"#fff"}/>
          <path d="M69 87q3-15 18-15t18 15z" fill={i ? "#acd9bf":"#fff"}/>
          <path d="M68 101h38" stroke="#98a89f"/>
        </g>)}
        {scene === "calendar" && <>
          <rect x="61" y="33" width="119" height="94" rx="9" fill="#fff"/>
          <path d="M61 55h119M84 25v16m70-16v16" strokeWidth="3"/>
          {Array.from({length:15},(_,i)=><rect key={i} x={75+i%5*20} y={65+Math.floor(i/5)*19} width="11" height="10" rx="2" fill={i===7?"#278453":"#e5ede8"} stroke="none"/>)}
        </>}
        {scene === "assistant" && <>
          <path d="M66 29h87q10 0 10 10v39q0 10-10 10H84l-24 15V39q0-10 6-10z" fill="#fff"/>
          <path d="M77 48h57M77 60h33" stroke="#9faea6" strokeWidth="3"/>
          <path d="M109 68h70q10 0 10 10v55l-20-14h-60q-10 0-10-10V78q0-10 10-10z" fill="#c6e6d4"/>
          {[128,144,160].map(x=><circle key={x} cx={x} cy="94" r="3" fill="#212822"/>)}
        </>}
        {scene === "plan" && <>
          <rect x="68" y="21" width="92" height="103" rx="6" fill="#d1eadd"/>
          <rect x="79" y="31" width="92" height="103" rx="6" fill="#fff"/>
          {[54,80,106].map(y=><g key={y} transform={"translate(94 "+y+")"}>
            <rect width="12" height="12" y="-6" rx="3" fill="#e2f2e9"/><path d="M23-3h35m-35 7h24" stroke="#96a49c"/>
          </g>)}
          <path d="M96 53l4 4 9-11" stroke="#278453" strokeWidth="3"/>
        </>}
      </g>
      <circle cx="177" cy="39" r="18" fill="#21764d" stroke="#fff" strokeWidth="3"/>
      <path d={scene==="plan" || scene==="assistant" ? "M177 29q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10z":"M170 39l5 5 9-10"} stroke="white" strokeWidth="2.5"/>
    </svg>
  )
}

export function StudioEmpty({scene,title,children}: {scene:Scene; title:string; children:React.ReactNode}) {
  return <div className="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-10 text-center">
    <StudioArt scene={scene}/>
    <h2 className="text-xl text-foreground">{title}</h2>
    <div className="text-sm leading-6 text-muted-foreground">{children}</div>
  </div>
}
