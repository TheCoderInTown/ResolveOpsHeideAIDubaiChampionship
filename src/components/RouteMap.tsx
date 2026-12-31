type PortTone = "neutral" | "good" | "warn" | "bad";
const COLOUR: Record<PortTone, string> = { neutral: "#566a7f", good: "#0b7a6c", warn: "#c98b0a", bad: "#a93232" };

export type MapState = "before" | "fujairah" | "withdrawn";

/** Simplified coastline of the UAE and northern Oman. A diagram, not a navigational or live map. */
export function RouteMap({ state }: { state: MapState }) {
  const ports: Array<{ name: string; note: string; x: number; y: number; tone: PortTone; left?: boolean }> = [
    { name: "Khor Fakkan", note: state === "withdrawn" ? "Congested. Wait 24 days." : "Congested", x: 414, y: 196, tone: "warn" },
    {
      name: "Fujairah",
      note: state === "before" ? "Open" : state === "fujairah" ? "Recommended. 9 days." : "Quote withdrawn",
      x: 414, y: 254,
      tone: state === "before" ? "neutral" : state === "fujairah" ? "good" : "bad",
    },
    { name: "Sohar", note: "Paused by carrier", x: 462, y: 392, tone: "bad" },
  ];
  const [khorFakkan, fujairah, sohar] = ports;
  const road = (from: { x: number; y: number; tone: PortTone }, strong: boolean, bend: number) => (
    <path d={`M${from.x} ${from.y} Q${(from.x + 158) / 2} ${(from.y + 290) / 2 + bend} 158 290`} fill="none" stroke={COLOUR[from.tone]} strokeWidth={strong ? 5 : 2.5} strokeDasharray={strong ? undefined : "7 7"} strokeLinecap="round" />
  );
  const recommended = state === "fujairah" ? "Fujairah by bonded truck is recommended." : state === "withdrawn" ? "The Fujairah quote is withdrawn, so waiting at the current gateway is recommended." : "No route is recommended yet.";

  return (
    <svg className="map" viewBox="0 0 620 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Diagram of Gulf ports. Khor Fakkan is congested, Sohar is paused by the carrier. ${recommended} Simulated, not live tracking.`}>
      <rect width="620" height="460" fill="#e4edf3" />
      <path d="M-10 398 L40 366 L96 322 L158 290 L204 246 L234 222 L332 168 L356 124 L378 88 L418 66 L434 94 L420 142 L392 178 L414 196 L414 254 L418 300 L462 392 L520 470 L-10 470Z" fill="#fbfcfd" stroke="#b9c7d3" strokeWidth="2" strokeLinejoin="round" />
      <g fontFamily="var(--sans)" fontSize="15" fill="#566a7f">
        <text x="452" y="56">Strait of Hormuz</text>
        <text x="452" y="75">Extra USD 1,000 fee</text>
        <text x="60" y="180" fontStyle="italic">Arabian Gulf</text>
        <text x="490" y="330" fontStyle="italic">Gulf of Oman</text>
        <text x="16" y="444" fontSize="14">Diagram of simulated data, not live tracking</text>
      </g>
      {road(sohar, false, 26)}
      {road(khorFakkan, state === "withdrawn", -26)}
      {road(fujairah, state === "fujairah", 0)}
      {ports.map((port) => (
        <g key={port.name} fontFamily="var(--sans)">
          <circle cx={port.x} cy={port.y} r="9" fill={COLOUR[port.tone]} stroke="#fff" strokeWidth="3" />
          <text x={port.x + 18} y={port.y - 1} fontSize="17" fontWeight="600" fill="#10233a">{port.name}</text>
          <text x={port.x + 18} y={port.y + 18} fontSize="15" fill={port.tone === "warn" ? "#8a5a00" : COLOUR[port.tone]}>{port.note}</text>
        </g>
      ))}
      <circle cx="158" cy="290" r="11" fill="#10233a" stroke="#fff" strokeWidth="3" />
      <text x="140" y="280" textAnchor="end" fontFamily="var(--sans)" fontSize="17" fontWeight="600" fill="#10233a">Jebel Ali</text>
    </svg>
  );
}
