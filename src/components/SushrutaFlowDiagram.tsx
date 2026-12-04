import React from "react";

export function SushrutaFlowDiagram() {
  const stacks = [
    { x: 24, y: 128, layers: 4 }, { x: 46, y: 131, layers: 6 }, { x: 68, y: 134, layers: 3 },
    { x: 90, y: 137, layers: 7 }, { x: 112, y: 140, layers: 5 }, { x: 134, y: 143, layers: 8 },
    { x: 156, y: 146, layers: 4 }, { x: 178, y: 149, layers: 6 }, { x: 200, y: 152, layers: 3 },
    { x: 38, y: 116, layers: 6 }, { x: 60, y: 119, layers: 9 }, { x: 82, y: 122, layers: 5 },
    { x: 104, y: 125, layers: 8 }, { x: 126, y: 128, layers: 10 }, { x: 148, y: 131, layers: 6 },
    { x: 170, y: 134, layers: 9 }, { x: 192, y: 137, layers: 5 }, { x: 214, y: 140, layers: 7 },
    { x: 52, y: 104, layers: 5 }, { x: 74, y: 107, layers: 8 }, { x: 96, y: 110, layers: 11 },
    { x: 118, y: 113, layers: 7 }, { x: 140, y: 116, layers: 9 }, { x: 162, y: 119, layers: 6 },
    { x: 184, y: 122, layers: 8 }, { x: 206, y: 125, layers: 5 }, { x: 228, y: 128, layers: 6 },
    { x: 66, y: 92, layers: 4 }, { x: 88, y: 95, layers: 7 }, { x: 110, y: 98, layers: 6 },
    { x: 132, y: 101, layers: 8 }, { x: 154, y: 104, layers: 5 }, { x: 176, y: 107, layers: 7 },
    { x: 198, y: 110, layers: 4 }, { x: 220, y: 113, layers: 5 },
  ];

  const floatingNodes = [
    { x: 72, y: 46, anchorY: 96, delay: "0s" },
    { x: 88, y: 78, anchorY: 118, delay: "0.6s" },
    { x: 128, y: 36, anchorY: 92, delay: "1.2s" },
    { x: 168, y: 48, anchorY: 102, delay: "0.4s" },
    { x: 178, y: 58, anchorY: 112, delay: "1.5s" },
    { x: 204, y: 38, anchorY: 98, delay: "0.9s" },
  ];

  return (
    <div className="w-full max-w-5xl mx-auto mt-10 mb-6 select-none bg-transparent">
      <svg
        viewBox="0 0 1000 215"
        className="w-full h-auto overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="fadeLeft" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="fadeRight" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
          </linearGradient>
        </defs>

        <style>{`
          @media (prefers-reduced-motion: reduce) {
            .floating-tile, .in-packet, .out-packet {
              animation: none !important;
            }
          }
          @keyframes floatTile {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-2.5px); }
          }
          @keyframes slideRight {
            0% { transform: translateX(0px); opacity: 0; }
            12% { opacity: 1; }
            88% { opacity: 1; }
            100% { transform: translateX(300px); opacity: 0; }
          }
          @keyframes driftIn {
            0% { transform: translateX(0px); opacity: 0; }
            15% { opacity: 1; }
            90% { opacity: 1; }
            100% { transform: translateX(195px); opacity: 0; }
          }
          .floating-tile {
            animation: floatTile 3.2s ease-in-out infinite;
          }
          .in-packet {
            animation: driftIn 4.2s linear infinite;
          }
          .out-packet {
            animation: slideRight 4.5s linear infinite;
          }
        `}</style>

        {/* 1. INPUT STREAM: voice · text · docs */}
        <g id="stage-input">
          {Array.from({ length: 18 }).map((_, i) => {
            const yStart = 52 + i * 5.2;
            const yEnd = 48 + i * 5.8;
            const d = `M 15 ${yStart} C 95 ${yStart + (i - 8.5) * 1.6}, 155 ${yEnd}, 224 ${yEnd}`;
            return <path key={i} d={d} stroke="#D4D4D8" strokeWidth="0.65" />;
          })}

          {[
            { x: 35, y: 64, w: 7, h: 3.5, blue: false, delay: "0s" },
            { x: 55, y: 82, w: 9, h: 4, blue: false, delay: "1.1s" },
            { x: 42, y: 102, w: 6, h: 3, blue: true, delay: "2.3s" },
            { x: 70, y: 118, w: 10, h: 4, blue: false, delay: "0.7s" },
            { x: 30, y: 132, w: 8, h: 3.5, blue: true, delay: "1.8s" },
            { x: 65, y: 74, w: 7, h: 3, blue: false, delay: "2.9s" },
            { x: 50, y: 110, w: 9, h: 3.5, blue: false, delay: "3.4s" },
            { x: 80, y: 92, w: 6, h: 3, blue: true, delay: "1.4s" },
          ].map((p, idx) => (
            <rect
              key={idx}
              x={p.x}
              y={p.y}
              width={p.w}
              height={p.h}
              fill={p.blue ? "#DBEAFE" : "#FFFFFF"}
              stroke={p.blue ? "#2563EB" : "#71717A"}
              strokeWidth="0.75"
              className="in-packet"
              style={{ animationDelay: p.delay }}
            />
          ))}

          <rect x="10" y="40" width="90" height="125" fill="url(#fadeLeft)" />
          <text x="105" y="182" fill="#A1A1AA" fontSize="7.5" fontFamily="monospace">
            voice · text · docs
          </text>
        </g>

        {/* 2. CORE MONOLITH: sushruta-core */}
        <g id="stage-core" transform="translate(224, 18)">
          <polygon points="0,22 92,22 92,142 0,142" fill="#FAFAFA" stroke="#3F3F46" strokeWidth="0.9" />
          <polygon points="0,22 44,2 136,2 92,22" fill="#F4F4F5" stroke="#3F3F46" strokeWidth="0.9" />
          <polygon points="92,22 136,2 136,122 92,142" fill="#F4F4F5" stroke="#3F3F46" strokeWidth="0.9" />

          <polygon points="14,15 106,15 112,12 20,12" fill="#93C5FD" opacity="0.65" />
          <polygon points="106,15 112,12 112,132 106,135" fill="#93C5FD" opacity="0.55" />

          {Array.from({ length: 16 }).map((_, s) => {
            const sx = 95 + s * 2.5;
            const syTop = 20.6 - s * 1.15;
            const syBot = 140.6 - s * 1.15;
            return (
              <line
                key={s}
                x1={sx}
                y1={syTop}
                x2={sx}
                y2={syBot}
                stroke="#A1A1AA"
                strokeWidth="0.45"
              />
            );
          })}

          {Array.from({ length: 24 }).map((_, r) =>
            Array.from({ length: 20 }).map((__, c) => {
              const dist = Math.hypot(c - 8, r - 12);
              const isBlue = c === 1 && r % 2 === 0 && r < 14;
              const size = dist < 6 ? 2.4 : dist < 10 ? 1.7 : 1.1;
              const opacity = dist < 6 ? 0.85 : dist < 10 ? 0.55 : 0.3;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={5 + c * 4.2 - size / 2}
                  y={27 + r * 4.7 - size / 2}
                  width={size}
                  height={size}
                  fill={isBlue ? "#2563EB" : "#52525B"}
                  opacity={isBlue ? 0.95 : opacity}
                />
              );
            })
          )}

          <text x="0" y="164" fill="#A1A1AA" fontSize="7.5" fontFamily="monospace">
            sushruta-core
          </text>
        </g>

        {/* 3. STACKED TERRAIN & FLOATING NODES: self-awareness */}
        <g id="stage-awareness" transform="translate(368, 22)">
          <polygon
            points="0,136 226,136 276,94 50,94"
            fill="#FAFAFA"
            stroke="#52525B"
            strokeWidth="0.85"
          />
          <polygon
            points="0,136 226,136 226,140 0,140"
            fill="#E4E4E7"
            stroke="#52525B"
            strokeWidth="0.75"
          />
          <polygon
            points="226,136 276,94 276,98 226,140"
            fill="#D4D4D8"
            stroke="#52525B"
            strokeWidth="0.75"
          />

          {stacks.map((st, idx) => (
            <g key={idx}>
              {Array.from({ length: st.layers }).map((__, l) => {
                const ly = st.y - l * 3.1;
                return (
                  <polygon
                    key={l}
                    points={`${st.x},${ly} ${st.x + 18},${ly} ${st.x + 25},${ly - 5.5} ${st.x + 7},${ly - 5.5}`}
                    fill="#FFFFFF"
                    stroke="#71717A"
                    strokeWidth="0.6"
                  />
                );
              })}
            </g>
          ))}

          <path d="M 75 110 Q 105 76, 138 106" stroke="#3B82F6" strokeWidth="0.7" fill="none" />
          <path d="M 112 118 Q 145 72, 182 104" stroke="#3B82F6" strokeWidth="0.7" fill="none" />
          <path d="M 148 112 Q 178 82, 212 108" stroke="#3B82F6" strokeWidth="0.7" fill="none" />

          {floatingNodes.map((node, idx) => (
            <g key={idx}>
              <line
                x1={node.x + 11}
                y1={node.y + 2}
                x2={node.x + 11}
                y2={node.anchorY}
                stroke="#2563EB"
                strokeWidth="0.8"
                strokeDasharray="1.8 1.8"
              />
              <path
                d={`M ${node.x + 18} ${node.y - 2} C ${node.x + 65} ${node.y - 4}, 235 34, 276 34`}
                stroke="#2563EB"
                strokeWidth="0.85"
                fill="none"
              />
              <g className="floating-tile" style={{ animationDelay: node.delay }}>
                <polygon
                  points={`${node.x},${node.y} ${node.x + 17},${node.y} ${node.x + 24},${node.y - 5} ${node.x + 7},${node.y - 5}`}
                  fill="#2563EB"
                  stroke="#1D4ED8"
                  strokeWidth="0.7"
                />
                <polygon
                  points={`${node.x},${node.y} ${node.x + 17},${node.y} ${node.x + 17},${node.y + 3} ${node.x},${node.y + 3}`}
                  fill="#1D4ED8"
                />
                <polygon
                  points={`${node.x + 17},${node.y} ${node.x + 24},${node.y - 5} ${node.x + 24},${node.y - 2} ${node.x + 17},${node.y + 3}`}
                  fill="#1E40AF"
                />
              </g>
            </g>
          ))}

          <text x="0" y="160" fill="#A1A1AA" fontSize="7.5" fontFamily="monospace">
            self-awareness
          </text>
        </g>

        {/* 4. GATE & OUTPUT RAIL: guidance & care */}
        <g id="stage-guidance" transform="translate(644, 22)">
          <line x1="0" y1="32" x2="335" y2="32" stroke="#D4D4D8" strokeWidth="0.7" />
          <line x1="0" y1="36" x2="335" y2="36" stroke="#D4D4D8" strokeWidth="0.7" />

          <polygon
            points="-5,22 6,13 6,49 -5,58"
            fill="#FFFFFF"
            fillOpacity="0.85"
            stroke="#3F3F46"
            strokeWidth="0.85"
          />

          {[
            { blue: true, delay: "0s" },
            { blue: true, delay: "0.9s" },
            { blue: false, delay: "1.8s" },
            { blue: true, delay: "2.7s" },
            { blue: true, delay: "3.6s" },
          ].map((pkt, idx) => (
            <g key={idx} className="out-packet" style={{ animationDelay: pkt.delay }}>
              <polygon
                points="6,35 22,35 27,31 11,31"
                fill={pkt.blue ? "#2563EB" : "#FFFFFF"}
                stroke={pkt.blue ? "#1D4ED8" : "#71717A"}
                strokeWidth="0.75"
              />
              <polygon
                points="6,35 22,35 22,38.5 6,38.5"
                fill={pkt.blue ? "#1D4ED8" : "#E4E4E7"}
                stroke={pkt.blue ? "#1D4ED8" : "#71717A"}
                strokeWidth="0.6"
              />
              <polygon
                points="22,35 27,31 27,34.5 22,38.5"
                fill={pkt.blue ? "#1E40AF" : "#D4D4D8"}
                stroke={pkt.blue ? "#1D4ED8" : "#71717A"}
                strokeWidth="0.6"
              />
            </g>
          ))}

          <rect x="260" y="15" width="80" height="45" fill="url(#fadeRight)" />

          <text x="-8" y="160" fill="#A1A1AA" fontSize="7.5" fontFamily="monospace">
            guidance & care
          </text>
        </g>
      </svg>
    </div>
  );
}
