import { afterEach, expect, test, vi } from 'vitest';
import { Script } from 'node:vm';
import { features } from './features';
import { recordClip } from './examples/microphone';
import { takePhoto } from './examples/camera';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test.each(features)('$path copies valid standalone JavaScript', ({ code }) => {
  // Parse as a classic script, without running the example or requesting permissions.
  expect(() => new Script(code)).not.toThrow();
});

test('photo capture waits for valid video dimensions and draws a frame', () => {
  const context = { drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg,test');
  expect(() => takePhoto({ videoWidth: 0, videoHeight: 0 })).toThrow();
  const frame = { videoWidth: 640, videoHeight: 480 };
  expect(takePhoto(frame)).toBe('data:image/jpeg,test');
  expect(context.drawImage).toHaveBeenCalledWith(frame, 0, 0);
});

test('a recording combines its chunks and discards callbacks on cancellation', () => {
  class Recorder {
    state = 'inactive';
    ondataavailable?: (event: { data: Blob }) => void;
    onstop?: () => void;
    start() {
      this.state = 'recording';
      const data = new Blob(['sample'], { type: 'audio/ogg' });
      this.ondataavailable?.({ data });
      this.ondataavailable?.({ data });
    }
    stop() {
      this.state = 'inactive';
      this.onstop?.();
    }
  }
  vi.stubGlobal('MediaRecorder', Recorder);
  const save = vi.fn();
  const error = vi.fn();
  const stop = recordClip({}, save, error);
  stop();
  stop();
  const cancel = recordClip({}, save, error);
  cancel(true);
  expect(save).toHaveBeenCalledOnce();
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ size: 12, type: 'audio/ogg' }));
  expect(error).not.toHaveBeenCalled();
});
