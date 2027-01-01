import { AssistantMascot } from "../ai/assistant-mascot"
import styles from "./collaboration-art.module.css"

type Scene = "mail" | "shared" | "calendar" | "assistant" | "plan"

function InvitationArt() {
  return (
    <g transform="rotate(-6 130 105)">
      <path d="M71 84l55-44q6-5 12 0l55 44v60H71Z" fill="#87ceb1"/>
      <path d="M72 85l60 37 60-37" fill="#509e81" stroke="none"/>
      <g className={styles.letter}>
        <rect x="84" y="37" width="96" height="94" rx="8" fill="#fffef9"/>
        <AssistantMascot x={92} y={46} size={36}/>
        <path d="M136 57h29m-29 9h19M98 87h66" stroke="#a3ada8" strokeWidth="3"/>
      </g>
      <path d="M71 84l61 35 61-35v58q0 8-8 8H79q-8 0-8-8Z" fill="#bcebd6"/>
      <path d="M73 147l51-32q8-5 16 0l51 32q-2 3-7 3H80q-5 0-7-3Z" fill="#e2f8eb"/>
      <circle cx="132" cy="118" r="14" fill="#ff733c"/>
      <path d="M132 110v16m-7-12 14 8m-14 0 14-8" stroke="white" strokeWidth="3"/>
    </g>
  )
}

function SharedArt() {
  return (
    <>
      <path d="M62 139V65q0-9 9-9h36l13 12h66q9 0 9 9v62Z" fill="#70c4a2"/>
      <rect x="84" y="50" width="106" height="78" rx="8" transform="rotate(10 137 89)" fill="#ffbd93"/>
      <g className={styles.task}>
        <g transform="rotate(-7 130 85)">
          <rect x="78" y="32" width="106" height="90" rx="9" fill="#fffef9"/>
          {[53,76].map(y => <g key={y} transform={`translate(92 ${y})`}>
            <rect y="-6" width="12" height="12" rx="3" fill="#d4f2e2" stroke="#237959"/>
            <path d="M23-3h53m-53 7h33" stroke="#97a59e" strokeWidth="3"/>
          </g>)}
          <path d="M95 52l4 4 8-10" stroke="#217653" strokeWidth="3"/>
        </g>
      </g>
      <path d="M62 141l-6-46q-1-8 7-8h132q8 0 7 8l-6 46q-1 9-10 9H72q-9 0-10-9Z" fill="#c1efd9"/>
      {["#ffae7e","#adecce"].map((color,i) => <g key={color} transform={`translate(${116+i*26} 118)`}>
        <circle r="18" fill="#fffef9"/>
        <path d="M-12 10q12-19 24 0-12 13-24 0Z" fill={color}/>
        <circle cy="-4" r="6" fill={color}/>
      </g>)}
      <g className={styles.pointer}>
        <path d="M183 87l27 12-12 4-4 12Z" fill="#217653" stroke="white" strokeWidth="2.5"/>
      </g>
    </>
  )
}

export function StudioArt({scene}: {scene:Scene}) {
  if (scene === "mail" || scene === "shared") return (
    <svg aria-hidden="true" className="mx-auto block w-64 max-w-full" viewBox="0 0 260 180" fill="none" stroke="#183d31" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="130" cy="159" rx="78" ry="6" fill="#789787" opacity=".15" stroke="none"/>
      <path className={styles.trail} d="M48 126C-14 106 48 54 47 85S-4 59 97 62M181 62C239 24 254 103 211 128" stroke="#8eaa9c" strokeDasharray="2 6"/>
      <path className={styles.spark} d="M55 31q1 12 11 13-10 1-11 13-1-12-11-13 10-1 11-13Z" fill="#ff975c"/>
      <path d="M205 31v12m-6-6h12M42 135v8m-4-4h8" stroke="#278453" strokeWidth="2.5"/>
      {scene === "mail" ? <InvitationArt/> : <SharedArt/>}
    </svg>
  )
  return (
    <svg aria-hidden="true" className="mx-auto block w-52 max-w-full" viewBox="0 0 240 156" fill="none" stroke="#212822" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="120" cy="135" rx="79" ry="6" fill="#87968e" opacity=".15" stroke="none"/>
      <path d="M21 96Q3 56 59 60T164 30T217 97" stroke="#9faea6" strokeDasharray="2 6"/>
      <path d="M34 38v12m-6-6h12m165 57v12m-6-6h12" stroke="#278453"/>
      <g transform="rotate(-7 117 80)">
        {scene === "calendar" && <>
          <rect x="61" y="33" width="119" height="94" rx="9" fill="#fff"/>
          <path d="M61 55h119M84 25v16m70-16v16" strokeWidth="3"/>
          {Array.from({length:15},(_,i)=><rect key={i} x={75+i%5*20} y={65+Math.floor(i/5)*19} width="11" height="10" rx="2" fill={i===7?"#278453":"#e5ede8"} stroke="none"/>)}
        </>}
        {scene === "assistant" && <AssistantMascot x={57} y={8} size={126}/>}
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
