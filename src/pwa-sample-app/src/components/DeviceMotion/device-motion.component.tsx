import React from 'react';
import { watchMotion } from '../../examples/motion';
import SensorDemo, { formatReading } from '../../ui/SensorDemo';

interface Motion {
  acceleration: DeviceMotionEvent['acceleration'];
  withGravity: boolean;
  rotation: DeviceMotionEvent['rotationRate'];
}

function Axes({
  labels,
  values,
  scale,
}: {
  labels: string[];
  values: (number | null | undefined)[];
  scale: number;
}) {
  return (
    <dl className="motion-axes">
      {labels.map((label, i) => {
        const value = values[i];
        const offset =
          value != null && Number.isFinite(value)
            ? Math.max(-50, Math.min(50, (50 * value) / scale))
            : 0;
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span className="motion-track" aria-hidden="true">
                <span
                  style={{ width: Math.abs(offset) + '%', left: Math.min(50, 50 + offset) + '%' }}
                />
              </span>
              {formatReading(value)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function DeviceMotion() {
  return (
    <SensorDemo<Motion>
      watch={watchMotion}
      hint="Slide your phone gently, then turn it in place. Compare the two sets of readings."
    >
      {(data) => {
        const a = data?.acceleration;
        const r = data?.rotation;
        return (
          <>
            <h3>
              Acceleration <small>m/s²</small>
            </h3>
            {data?.withGravity && <small>Includes gravity</small>}
            <Axes labels={['X', 'Y', 'Z']} values={[a?.x, a?.y, a?.z]} scale={20} />
            <h3>
              Rotation speed <small>°/s</small>
            </h3>
            <Axes
              labels={['Alpha', 'Beta', 'Gamma']}
              values={[r?.alpha, r?.beta, r?.gamma]}
              scale={180}
            />
          </>
        );
      }}
    </SensorDemo>
  );
}
