import React from 'react';

// A shared signal passing through a browser window and a phone.
export default function Diagram() {
  const bars = [6, 16, 9, 32, 50, 22, 11, 39, 70, 51, 16, 31, 15, 9, 27, 41, 61, 33, 14, 8];
  return (
    <svg className="diagram" viewBox="0 0 390 224" fill="none" aria-hidden="true">
      <defs>
        <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".9" fill="currentColor" opacity=".25" />
        </pattern>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L5 0" stroke="currentColor" strokeWidth=".8" />
        </pattern>
      </defs>
      <path fill="url(#dots)" d="M0 0h390v224H0z" />
      <g stroke="currentColor" strokeWidth="1.7">
        <rect x="31" y="41" width="236" height="143" rx="9" fill="url(#hatch)" />
        <rect x="24" y="34" width="236" height="143" rx="9" fill="var(--bg)" />
        <path d="M24 59H260M36 166h91" />
        <path d="M39 47h1m7 0h1m7 0h1" strokeWidth="4" strokeLinecap="round" />
        <rect x="222" y="25" width="102" height="183" rx="15" fill="url(#hatch)" />
        <rect x="216" y="19" width="102" height="183" rx="15" fill="var(--bg)" />
        <path d="M254 30h25M254 191h25" strokeWidth="3" strokeLinecap="round" />
        <path d="M43 106v-9h9m0 39h-9v-9M192 97h9v9m0 21v9h-9" strokeWidth="1.3" />
      </g>
      <g stroke="var(--accent)" strokeLinecap="round" strokeWidth="4">
        {bars.map((height, i) => (
          <path key={i} d={`M${56 + i * 7} ${116 - height / 2}v${height}`} />
        ))}
        <path d="M241 100v6a26 26 0 0 0 52 0v-6m-26 32v14m-11 0h22" />
        <rect x="254" y="71" width="26" height="48" rx="13" fill="var(--accent)" />
        <path d="M332 73q25 32 0 64m11-77q38 46 0 90m12-103q50 58 0 116" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
