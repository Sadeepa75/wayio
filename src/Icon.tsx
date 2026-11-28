import type { CSSProperties } from "react"

const paths: Record<string, string> = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  bus: "M5 17H4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v11h-1M5 17h14M5 17v3h3v-3M16 17v3h3M4 10h16M8 3v7M16 3v7M7 14h1M16 14h1",
  route:
    "M6 6h10a4 4 0 0 1 0 8H8a4 4 0 0 0 0 8h10M8 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 20a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  card: "M3 5h18v14H3zM3 9h18M7 15h3",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  alert: "m12 3 10 18H2L12 3ZM12 9v5M12 17h.01",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z",
  chart: "M4 3v18h17M8 16v-5M13 16V6M18 16V9",
  settings:
    "m10 3-1 3-3 1-3 3v4l3 3 3 1 1 3h4l1-3 3-1 3-3v-4l-3-3-3-1-1-3h-4ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  logout: "M9 3H4v18h5M9 12h12m-4-4 4 4-4 4",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  down: "m6 9 6 6 6-6",
  plus: "M12 5v14M5 12h14",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M6 18 18 6",
  clock: "M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  calendar: "M4 5h16v16H4zM8 2v6M16 2v6M4 10h16M8 14h2M14 14h2",
  shield: "m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6l9-4Zm-4 10 3 3 5-6",
  help: "M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  phone: "m5 3 4 4-2 3a16 16 0 0 0 7 7l3-2 4 4-2 3C10 22 2 14 2 5l3-2Z",
  message: "M21 11a9 9 0 0 1-9 9H3l1-6a9 9 0 1 1 17-3ZM8 10h8M8 14h5",
  home: "m3 10 9-8 9 8M5 9v12h14V9M9 21v-8h6v8",
  school: "m2 8 10-6 10 6-10 6L2 8Zm4 3v7l6 3 6-3v-7M22 8v8",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  refresh: "M20 8a8 8 0 1 0 0 8M20 3v5h-5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  lock: "M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4",
  navigation: "m3 10 18-7-7 18-3-8-8-3Z",
  filter: "M3 5h18l-7 8v6l-4 2v-8L3 5Z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  wifi: "M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0M9 16a4 4 0 0 1 6 0M12 20h.01",
  menu: "M3 6h18M3 12h18M3 18h18",
}

export default function Icon({
  name,
  size = 20,
  style,
}: {
  name: string
  size?: number
  style?: CSSProperties
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name] || paths.grid} />
    </svg>
  )
}
