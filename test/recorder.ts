import { vi } from 'vitest';

class FakeRecorder {
  static isTypeSupported = () => true;
  static broken = false;
  state: RecordingState = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {
    if (FakeRecorder.broken) throw new DOMException('No device', 'NotSupportedError');
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['voice'], { type: this.mimeType }) });
    this.onstop?.();
  }
}

class FakeAudioContext {
  createAnalyser() {
    return { fftSize: 0, getByteTimeDomainData: () => {} };
  }
  createMediaStreamSource() {
    return { connect: () => {} };
  }
  close() {
    return Promise.resolve();
  }
}

interface Microphone {
  refused?: boolean;
  pending?: boolean;
  broken?: boolean;
  heard?: string;
  refusal?: { code: string; status: number };
}

export function fakeMicrophone({
  refused = false,
  pending = false,
  broken = false,
  heard = 'Are you available?',
  refusal,
}: Microphone = {}) {
  const track = { stop: vi.fn() };
  const getUserMedia = vi.fn(() =>
    pending
      ? new Promise<never>(() => {})
      : refused
        ? Promise.reject(new DOMException('Permission denied', 'NotAllowedError'))
        : Promise.resolve({ getTracks: () => [track] })
  );
  const fetch = vi.fn(async () =>
    refusal ? Response.json({ code: refusal.code }, { status: refusal.status }) : Response.json({ text: heard })
  );
  FakeRecorder.broken = broken;
  vi.stubGlobal('MediaRecorder', FakeRecorder);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia } });
  return { track, getUserMedia, fetch };
}
