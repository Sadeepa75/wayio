import { useState } from "react"
import Icon from "./Icon"

export default function RouteMap({
  full = false,
  onVan,
  multiple = false,
  unavailable = false,
}: {
  full?: boolean
  onVan?: () => void
  multiple?: boolean
  unavailable?: boolean
}) {
  const [zoom, setZoom] = useState(1)
  const [selected, setSelected] = useState("VAN-012")
  return (
    <div className={`route-map ${full ? "full-map" : ""}`}>
      <div className="map-artwork" style={{ transform: `scale(${zoom})` }}>
        <svg
          viewBox="0 0 900 420"
          preserveAspectRatio="xMidYMid slice"
          className="city-map"
          aria-label="Illustrated demonstration map of Green Valley"
        >
          <defs>
            <pattern
              id="blocks"
              width="155"
              height="112"
              patternTransform="rotate(-19)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="155" height="112" fill="#edf0ed" />
              <rect
                x="10"
                y="10"
                width="60"
                height="38"
                rx="5"
                fill="#e3e8e1"
              />
              <rect
                x="81"
                y="10"
                width="63"
                height="38"
                rx="5"
                fill="#e5e8e2"
              />
              <rect
                x="10"
                y="59"
                width="133"
                height="42"
                rx="5"
                fill="#e3e7e1"
              />
              <path d="M0 0h155M0 0v112" stroke="white" strokeWidth="9" />
            </pattern>
            <filter id="mapshadow">
              <feDropShadow dx="0" dy="3" stdDeviation="5" floodOpacity=".15" />
            </filter>
          </defs>
          <rect width="900" height="420" fill="url(#blocks)" />
          <path
            d="M670-40C600 50 770 91 691 170s-46 156 29 186 94 42 57 100"
            fill="none"
            stroke="#bedde5"
            strokeWidth="50"
          />
          <path
            d="M671-40C601 50 771 91 692 170s-46 156 29 186 94 42 57 100"
            fill="none"
            stroke="#d0e9ed"
            strokeWidth="35"
          />
          <path
            d="m-30 120 950 110M230-30l100 500M-50 370 930-320"
            stroke="#d7dcd5"
            strokeWidth="23"
            fill="none"
          />
          <path
            d="m-30 120 950 110M230-30l100 500M-50 370 930-320"
            stroke="#fff"
            strokeWidth="17"
            fill="none"
          />
          <path
            d="m-30 120 950 110M230-30l100 500"
            stroke="#f3ead4"
            strokeWidth="5"
            fill="none"
          />
          <path d="m442 22 93-16 45 72-53 42-80-23Z" fill="#cfe0c5" />
          <path d="m62 211 100-32 37 90-107 39Z" fill="#cfe0c5" />
          <path d="m778 256 98-4 14 101-119 13Z" fill="#cfdfc5" />
          <g
            fill="#8d988c"
            fontFamily="Inter, sans-serif"
            fontSize="10"
            fontWeight="500"
          >
            <text x="88" y="72">
              MAPLEWOOD
            </text>
            <text x="391" y="169">
              GREEN VALLEY
            </text>
            <text x="731" y="91">
              OAKRIDGE
            </text>
            <text x="96" y="255">
              Cedar Park
            </text>
            <text x="471" y="65">
              Valley Park
            </text>
            <text x="766" y="306">
              Oakridge Park
            </text>
            <text x="379" y="349">
              LAKESIDE
            </text>
            <text x="43" y="406">
              RIVERSIDE
            </text>
          </g>
          <g fill="#9ba29b" fontFamily="Inter, sans-serif" fontSize="8">
            <text x="350" y="120" transform="rotate(7 350 120)">
              Green Valley Avenue
            </text>
            <text x="324" y="292" transform="rotate(-20 324 292)">
              Maple Avenue
            </text>
            <text x="549" y="275">
              Lake Road
            </text>
          </g>
          <path
            d="M185 319 290 283 273 208 397 164 464 183 508 130 601 140"
            fill="none"
            stroke="#fff"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M185 319 290 283 273 208 397 164 464 183 508 130 601 140"
            fill="none"
            stroke="#2563eb"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m397 164 67 19 44-53 93 10"
            fill="none"
            stroke="#8db1fb"
            strokeWidth="5"
            strokeDasharray="5 8"
          />
          {multiple && (
            <>
              <path
                d="m103 114 163 20 123-43 70 2"
                stroke="white"
                strokeWidth="8"
                fill="none"
              />
              <path
                d="m103 114 163 20 123-43 70 2"
                stroke="#0d9488"
                strokeWidth="4"
                fill="none"
              />
              <path
                d="m475 353 108-34-22-95 132-48"
                stroke="white"
                strokeWidth="8"
                fill="none"
              />
              <path
                d="m475 353 108-34-22-95 132-48"
                stroke="#a78bfa"
                strokeWidth="4"
                fill="none"
              />
            </>
          )}
          {[
            [185, 319],
            [290, 283],
            [273, 208],
            [508, 130],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r="7"
                fill="white"
                stroke="#2563eb"
                strokeWidth="3"
              />
            </g>
          ))}
          <g transform="translate(594 117)" filter="url(#mapshadow)">
            <rect width="34" height="34" rx="10" fill="white" />
            <path
              d="m7 13 10-6 10 6-10 6-10-6Zm4 5v6h12v-6"
              fill="none"
              stroke="#0d9488"
              strokeWidth="2"
            />
          </g>
          <g fontFamily="Inter" fontSize="9" fontWeight="600">
            <rect x="616" y="106" width="120" height="25" rx="5" fill="white" />
            <text x="624" y="122" fill="#334155">
              Green Valley School
            </text>
          </g>
        </svg>
        {!unavailable && (
          <>
            <button
              className="van-marker main-van"
              onClick={() => {
                setSelected("VAN-012")
                onVan?.()
              }}
              aria-label="View VAN-012 driver"
            >
              <Icon name="bus" size={19} />
              <span>VAN-012</span>
            </button>
            {multiple && (
              <>
                <button
                  className="van-marker teal-van"
                  onClick={() => {
                    setSelected("VAN-008")
                    onVan?.()
                  }}
                  aria-label="View VAN-008"
                >
                  <Icon name="bus" size={17} />
                  <span>VAN-008</span>
                </button>
                <button
                  className="van-marker purple-van"
                  onClick={() => {
                    setSelected("VAN-016")
                    onVan?.()
                  }}
                  aria-label="View VAN-016"
                >
                  <Icon name="bus" size={17} />
                  <span>VAN-016</span>
                </button>
              </>
            )}
          </>
        )}
      </div>
      <span className="map-mock-label">
        <i className="live-dot" />{" "}
        {unavailable ? "Location unavailable" : "Simulated live map"}
      </span>
      {unavailable && (
        <div className="map-error">
          <Icon name="pin" size={28} />
          <strong>GPS location unavailable</strong>
          <p>Waiting for the next location update.</p>
        </div>
      )}
      <div className="map-controls">
        <button
          aria-label="Zoom in"
          onClick={() => setZoom(Math.min(zoom + 0.2, 1.8))}
        >
          <Icon name="plus" size={17} />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => setZoom(Math.max(zoom - 0.2, 0.8))}
        >
          −
        </button>
        <button aria-label="Recenter map" onClick={() => setZoom(1)}>
          <Icon name="navigation" size={16} />
        </button>
      </div>
      {multiple && (
        <div className="map-key">
          <span>
            <i className="key-dot blue" /> Green Valley
          </span>
          <span>
            <i className="key-dot teal" /> Maplewood
          </span>
          <span>
            <i className="key-dot purple" /> Oakridge
          </span>
          <small>{selected} selected</small>
        </div>
      )}
      <span className="map-attribution">Waylo Maps · Demonstration only</span>
    </div>
  )
}
