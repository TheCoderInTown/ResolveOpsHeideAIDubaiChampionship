export function RouteMap() {
  return (
    <svg className="map" viewBox="0 0 760 240" role="img" aria-label="Schematic Gulf recovery map. Simulated, not live tracking.">
      <rect width="760" height="240" fill="#0b1c30" />
      <path d="M40 150 C 160 80, 280 70, 390 110 S 620 170, 720 90" fill="none" stroke="#23405f" strokeWidth="3" />
      <path d="M390 110 C 470 150, 540 168, 610 150" fill="none" stroke="#3ec6b0" strokeWidth="2" strokeDasharray="6 6" />
      <circle cx="90" cy="128" r="7" fill="#9bb0c7" />
      <circle cx="250" cy="86" r="7" fill="#9bb0c7" />
      <circle cx="390" cy="110" r="8" fill="#f0b429" />
      <circle cx="500" cy="156" r="8" fill="#f0b429" />
      <circle cx="610" cy="150" r="8" fill="#3ec6b0" />
      <circle cx="690" cy="96" r="8" fill="#ef6b6b" />
      <text x="70" y="158" fill="#e8eef7" fontSize="12">Shanghai / Kaohsiung / Houston</text>
      <text x="360" y="96" fill="#e8eef7" fontSize="12">Khor Fakkan</text>
      <text x="478" y="180" fill="#e8eef7" fontSize="12">Fujairah</text>
      <text x="586" y="136" fill="#e8eef7" fontSize="12">Jebel Ali</text>
      <text x="668" y="82" fill="#e8eef7" fontSize="12">Sohar paused</text>
      <text x="16" y="24" fill="#9bb0c7" fontSize="12">SIMULATED MAP · not live vessel tracking</text>
    </svg>
  );
}
