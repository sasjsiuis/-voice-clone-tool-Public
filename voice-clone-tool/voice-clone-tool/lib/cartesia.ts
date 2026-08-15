const CARTESIA_BASE = "https://api.cartesia.ai";
const API_VERSION = process.env.CARTESIA_API_VERSION || "2024-11-13";

function headers(extra: Record<string, string> = {}) {
  return {
    "X-API-Key": process.env.CARTESIA_API_KEY!,
    "Cartesia-Version": API_VERSION,
    ...extra,
  };
}

/**
 * Clone a voice from an uploaded audio clip.
 * Returns the Cartesia voice id to store against the user in our DB.
 */
export async function cloneVoice(opts: {
  file: File;
  name: string;
  description?: string;
  language: string;
}) {
  const form = new FormData();
  form.append("clip", opts.file);
  form.append("name", opts.name);
  form.append("description", opts.description || "");
  form.append("language", opts.language);
  form.append("mode", "similarity"); // Cartesia's instant-clone mode

  const res = await fetch(`${CARTESIA_BASE}/voices/clone`, {
    method: "POST",
    headers: headers(),
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Cartesia clone failed (${res.status}): ${err}`);
  }

  return res.json() as Promise<{ id: string; name: string }>;
}

/**
 * Generate speech from text using a previously cloned voice.
 * Returns raw audio bytes (wav) ready to store/stream.
 *
 * Notes on the optional knobs:
 * - speed: natively supported by Cartesia as one of the enum values below.
 * - volume: Cartesia's TTS endpoint has no direct gain parameter, so this
 *   is applied as a UI-only label for now (see README) — wire up client or
 *   ffmpeg-based post-processing if you need true loudness control.
 * - emotion: not exposed on current Cartesia models; kept as an optional
 *   passthrough field in case it's supported for the model_id you use.
 */
export async function generateSpeech(opts: {
  text: string;
  voiceId: string;
  language: string;
  modelId?: string;
  speed?: "slowest" | "slow" | "normal" | "fast" | "fastest";
}) {
  const body = {
    model_id: opts.modelId || "sonic-2",
    transcript: opts.text,
    voice: { mode: "id", id: opts.voiceId },
    language: opts.language,
    output_format: {
      container: "wav",
      encoding: "pcm_f32le",
      sample_rate: 44100,
    },
    ...(opts.speed ? { speed: opts.speed } : {}),
  };

  const res = await fetch(`${CARTESIA_BASE}/tts/bytes`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Cartesia TTS failed (${res.status}): ${err}`);
  }

  return Buffer.from(await res.arrayBuffer());
}
