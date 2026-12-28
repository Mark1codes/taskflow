import type { SVGProps } from "react"

type MascotProps = SVGProps<SVGSVGElement> & { size?: number }

// Pip's compact silhouette keeps the eyes and crest legible in the navigation.
export function AssistantMascot({ size = 32, ...props }: MascotProps) {
  const compact = size <= 22
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none"
      aria-hidden="true" {...props} stroke="none" data-mascot="pip">
      <path d="M7 23Q2 14 5 5Q6 3 9 5L21 11Q30 7 41 10L55 3Q60 1 59 7L56 22Q63 36 57 48Q51 60 32 60Q13 60 7 49Q1 39 7 23Z"
        fill="#96EAC0" stroke="#153F35" strokeWidth={compact ? 1 : 2.3} strokeLinejoin="round"/>
      <path d="M6 34Q13 40 20 56Q5 52 6 34M58 34Q51 40 44 56Q59 52 58 34" fill="#278564"/>
      <path d="M32 23C19 10 5 19 9 33C11 42 22 43 32 49C42 43 53 42 55 33C59 19 45 10 32 23Z" fill="#FFFDF3"/>
      <path d="M22 11L30 16L44 5" stroke="#153F35" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"/>
      {[21,43].map(x => (
        <g key={x}>
          <circle cx={x} cy="30" r={compact ? 9 : 8} fill="#102C29"/>
          <circle cx={x+2.3} cy="27.5" r="2.5" fill="white"/>
          {!compact && <circle cx={x-2} cy="33.5" r="1.1" fill="#96EAC0"/>}
        </g>
      ))}
      <path d="M27 38Q32 34 37 38L32 44Z" fill="#F5A33D"/>
      {!compact && <>
        <path d="M24 48l3 2 3-2m4 0 3 2 3-2m-11 6 3 2 3-2" stroke="#308363" strokeWidth="1.8" strokeLinecap="round"/>
        <path d="M19 59h6m14 0h6" stroke="#EDA13D" strokeWidth="5" strokeLinecap="round"/>
      </>}
    </svg>
  )
}
