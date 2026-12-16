export function AccessibilityEmblem() {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 190" className="size-full" fill="currentColor">
      <path opacity=".08" d="M3 130a108 108 0 0 1 217 0 109 109 0 0 0-217 0" />
      <path opacity=".09" d="M0 170Q43 94 97 126T220 121V75c-68 2-82 68-145 42Q33 98 0 170" />
      <path opacity=".06" d="M0 180c60-71 91 2 150-38 29-20 45-27 70-25v34c-51-10-67 28-122 15Q38 148 0 180" />
      <circle cx="109" cy="49" r="10" />
      <path d="M73 53a5 5 0 0 0-3 9l25 10q5 2 4 12l-8 41a5 5 0 0 0 10 2l8-30 8 30a5 5 0 0 0 10-2l-8-41q-1-10 4-12l25-10a5 5 0 0 0-3-9q-36 16-72 0Z" />
    </svg>
  )
}

export function OpenBook({ rays = false }: { rays?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox={rays ? "0 0 110 106" : "0 25 110 81"} className="size-full"
      fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={rays ? 6 : 7}>
      {rays && <path opacity=".7" d="M55 4v11M34 10l6 8M76 10l-6 8" />}
      <path d="M55 100V45Q45 27 15 31v52q27-3 40 17 13-20 40-17V31Q65 27 55 45" />
      <path d="M15 40H5v55q27-7 45 6h10q18-13 45-6V40H95" />
    </svg>
  )
}

export function DocumentIcon({ word }: { word: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 48" className="h-full" fill="currentColor">
      <path d="M3 5q0-3 3-3h17l14 14v27q0 3-3 3H6q-3 0-3-3Z" />
      <path d="M22 5v10q0 2 2 2h10Z" fill="white" opacity=".85" />
      <text x="20" y={word ? 37 : 33} textAnchor="middle" fontWeight="bold" fontSize={word ? 22 : 11} fill="white">
        {word ? "W" : "PDF"}
      </text>
    </svg>
  )
}

export function Lotus() {
  return (
    <svg aria-hidden="true" viewBox="0 0 180 98" className="size-full" fill="currentColor">
      <path d="M90 92Q51 42 90 2q39 40 0 90" />
      <path d="M84 92Q43 75 50 18q19 8 19 28 1 25 15 46M96 92q41-17 34-74-19 8-19 28-1 25-15 46" />
      <path d="M81 95Q29 94 20 43q28 4 32 22 11 20 29 30M99 95q52-1 61-52-28 4-32 22-11 20-29 30" />
      <path d="M0 98q34-30 76 0m28 0q42-30 76 0" />
    </svg>
  )
}
