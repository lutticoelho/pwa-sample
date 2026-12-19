import React from 'react';
import { watchOrientation } from '../../examples/orientation';
import SensorDemo, { formatReading } from '../../ui/SensorDemo';

type Angles = Pick<DeviceOrientationEvent, 'alpha' | 'beta' | 'gamma'>;

function Dial({ value }: { value?: number | null }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="var(--field)" stroke="var(--line)" />
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          d={i % 6 === 0 ? 'M50 6v9' : 'M50 6v4'}
          stroke="currentColor"
          strokeWidth={i % 6 === 0 ? 2 : 1}
          transform={`rotate(${i * 15} 50 50)`}
        />
      ))}
      {value != null && Number.isFinite(value) && (
        <path
          d="M50 50V19"
          stroke="var(--accent)"
          strokeWidth="4"
          strokeLinecap="round"
          transform={`rotate(${value} 50 50)`}
        />
      )}
      <circle cx="50" cy="50" r="4" fill="currentColor" />
    </svg>
  );
}

const axes = [
  ['alpha', 'Turn'],
  ['beta', 'Front / back'],
  ['gamma', 'Left / right'],
] as const;

export default function DeviceOrientation() {
  return (
    <SensorDemo<Angles>
      watch={watchOrientation}
      hint="Start with the screen facing up. Lift one edge at a time and watch the dials."
    >
      {(angles) => (
        <dl className="angle-dials">
          {axes.map(([key, label]) => (
            <div key={key}>
              <dt>
                {label} <small>{key}</small>
              </dt>
              <dd>
                <Dial value={angles?.[key]} />
                {formatReading(angles?.[key], '°')}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </SensorDemo>
  );
}
