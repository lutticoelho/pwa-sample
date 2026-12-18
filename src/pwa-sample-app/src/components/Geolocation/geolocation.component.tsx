import React, { useState } from 'react';
import { MapPin, Square } from 'lucide-react';
import { trackLocation } from '../../examples/location';
import { Feedback, problem, Unavailable } from '../../ui/Feedback';
import { useCapture } from '../../ui/useCapture';

export default function Geolocation() {
  const [coords, setCoords] = useState<GeolocationCoordinates>();
  const [map, setMap] = useState<string>();
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const reset = useCapture();
  if (!navigator.geolocation) return <Unavailable />;

  function start() {
    const session = reset();
    setError('');
    setCoords(undefined);
    setMap(undefined);
    try {
      const stop = trackLocation(
        (position: GeolocationPosition) => {
          if (session.active()) setCoords(position.coords);
        },
        (e: GeolocationPositionError) => {
          if (!session.active()) return;
          reset();
          setError(
            e.code === 1
              ? problem('not-allowed')
              : 'Could not get your location. Check location services and try again.'
          );
        }
      );
      session.own((mounted) => {
        stop();
        if (mounted) setActive(false);
      });
      setActive(true);
    } catch (e) {
      setError(problem(e));
    }
  }

  return (
    <>
      {active ? (
        <button onClick={() => reset()}>
          <Square /> Stop tracking
        </button>
      ) : (
        <button className="primary" onClick={start}>
          <MapPin /> Get location
        </button>
      )}
      {coords && (
        <>
          <dl>
            {(['latitude', 'longitude', 'accuracy', 'altitude', 'speed', 'heading'] as const).map(
              (name) => (
                <div className="line" key={name}>
                  <dt>{name}</dt>
                  <dd>
                    {coords[name] == null
                      ? '—'
                      : coords[name].toFixed(name === 'latitude' || name === 'longitude' ? 5 : 1) +
                        {
                          accuracy: ' m',
                          altitude: ' m',
                          speed: ' m/s',
                          heading: '°',
                          latitude: '°',
                          longitude: '°',
                        }[name]}
                  </dd>
                </div>
              )
            )}
          </dl>
          <button
            className="link"
            onClick={() => {
              const { longitude: x, latitude: y } = coords;
              const box = [x - 0.005, y - 0.005, x + 0.005, y + 0.005].join(',');
              setMap(
                map
                  ? undefined
                  : 'https://www.openstreetmap.org/export/embed.html?bbox=' +
                      box +
                      '&layer=mapnik&marker=' +
                      y +
                      ',' +
                      x
              );
            }}
          >
            {map ? 'Hide map' : 'Show map'}
          </button>
          <p className="hint">Opening the map shares these coordinates with OpenStreetMap.</p>
          {map && (
            <>
              <iframe src={map} title="Location on OpenStreetMap" referrerPolicy="no-referrer" />
              <a
                className="link"
                href={`https://www.openstreetmap.org/?mlat=${coords.latitude}&mlon=${coords.longitude}#map=16/${coords.latitude}/${coords.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                View on OpenStreetMap
              </a>
            </>
          )}
        </>
      )}
      <Feedback error={error}>
        {active
          ? coords
            ? 'Tracking your location.'
            : 'Waiting for your location…'
          : 'Allow location access to start. You can stop tracking at any time.'}
      </Feedback>
    </>
  );
}
