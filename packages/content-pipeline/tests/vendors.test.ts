import { expect, test } from "vitest";
import {
  aiVoiceTags,
  CreditMeter,
  createElevenLabsAligner,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createCutter,
  createSoundReader,
  createMaster,
  ElevenLabsError,
  LoudnessReportError,
} from "../index.ts";

function answering(respond: () => Response) {
  const requests: Request[] = [];
  const fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => {
      requests.push(new Request(input, init));
      return respond();
    },
    { preconnect: () => {} },
  );
  return { fetch, requests };
}

function options(fetch: typeof globalThis.fetch) {
  return { apiKey: "key", fetch, meter: new CreditMeter({}, "taxi", async () => {}) };
}

test("speaks a female line as Bua with eleven_v4 and reads the credits it cost", async () => {
  const { fetch, requests } = answering(
    () => new Response(new Uint8Array([1, 2]), { headers: { "character-cost": "12" } }),
  );
  const speech = await createElevenLabsSpeaker(options(fetch))("จอดค่ะ", "female", 2);
  expect(speech).toEqual({ mp3: new Uint8Array([1, 2]), credits: 12 });
  const [request] = requests;
  expect(request?.url).toBe(
    "https://api.elevenlabs.io/v1/text-to-speech/wNftMm9mfNi0FgrxUWTC?output_format=mp3_44100_128",
  );
  expect(request?.headers.get("xi-api-key")).toBe("key");
  expect(await request?.json()).toEqual({
    text: "[slowly] จอดค่ะ",
    model_id: "eleven_v4",
    language_code: "th",
    seed: 2,
  });
});

test("speaks a male line as Kirin, just as slowly", async () => {
  const { fetch, requests } = answering(() => new Response(new Uint8Array([1])));
  const speech = await createElevenLabsSpeaker(options(fetch))("จอดครับ", "male", 1);
  expect(requests[0]?.url).toContain("/uI1epevl1X6hqrxEciKt?");
  expect(await requests[0]?.json()).toMatchObject({ text: "[slowly] จอดครับ" });
  expect(speech.credits).toBeNull();
});

test("transcribes a clip as Thai", async () => {
  const { fetch, requests } = answering(() => Response.json({ text: "จอดครับ" }));
  const transcribe = createElevenLabsTranscriber(options(fetch));
  expect(await transcribe(new Uint8Array([1]))).toBe("จอดครับ");
  expect((await requests[0]?.formData())?.get("language_code")).toBe("tha");
});

test("aligns a clip with its Thai and reads when each character is said", async () => {
  const characters = [
    { text: "น", start: 0.1, end: 0.2 },
    { text: "ะ", start: 0.2, end: 0.4 },
  ];
  const { fetch, requests } = answering(() => Response.json({ characters, words: [], loss: 0.5 }));
  const align = createElevenLabsAligner(options(fetch));
  expect(await align("นะ", new Uint8Array([1]))).toEqual(characters);
  expect(requests[0]?.url).toBe("https://api.elevenlabs.io/v1/forced-alignment");
  expect((await requests[0]?.formData())?.get("text")).toBe("นะ");
});

test("surfaces a refused ElevenLabs request with its status", async () => {
  const { fetch } = answering(() => new Response("paid_plan_required", { status: 402 }));
  const speak = createElevenLabsSpeaker(options(fetch));
  const error = await speak("จอดครับ", "male", 1).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ElevenLabsError);
  expect(error).toMatchObject({ status: 402 });
});

test("raises the gain until the limited clip measures -16 LUFS, and tags it as AI voice", async () => {
  const encodes: string[] = [];
  const limiterLoss = 0.8;
  const master = createMaster(async (args) => {
    if (args.includes("libmp3lame")) encodes.push(args.join(" "));
    const gain = Number(/volume=([-\d.]+)dB/.exec(encodes.at(-1) ?? "")?.[1] ?? Number.NaN);
    const lufs = encodes.length === 0 ? -21.5 : -21.5 + gain - limiterLoss;
    return args.includes("loudnorm=print_format=json")
      ? {
          stdout: new Uint8Array(0),
          stderr: `log {x\n{ "input_i" : "${lufs}", "input_tp" : "-3" }`,
        }
      : { stdout: new Uint8Array(88_200), stderr: "" };
  });
  const clip = await master(new Uint8Array([1]));
  expect(clip.lufs).toBeCloseTo(-16, 1);
  expect(clip.durationMs).toBe(1000);
  expect(encodes[0]).toContain("volume=5.50dB");
  expect(encodes).toHaveLength(2);
  expect(encodes[1]).toContain("-ac 1");
  for (const [key, value] of Object.entries(aiVoiceTags)) {
    expect(encodes[1]).toContain(`-metadata ${key}=${value}`);
  }
});

test("goes on raising a short, sharp word that the limiter holds back", async () => {
  const gains: number[] = [];
  const master = createMaster(async (args) => {
    const gain = /volume=([-\d.]+)dB/.exec(args.join(" "))?.[1];
    if (gain !== undefined) gains.push(Number(gain));
    const lufs = -21.5 + (gains.at(-1) ?? 0) * 0.5;
    return { stdout: new Uint8Array(88_200), stderr: `{ "input_i" : "${lufs}" }` };
  });
  expect(Math.abs((await master(new Uint8Array([1]))).lufs + 16)).toBeLessThan(0.1);
});

test("makes a very short word long enough to be measured", async () => {
  const trims: string[] = [];
  const master = createMaster(async (args) => {
    if (args.some((arg) => arg.includes("silenceremove"))) trims.push(args.join(" "));
    return { stdout: new Uint8Array(88_200), stderr: '{ "input_i" : "-16", "input_tp" : "-3" }' };
  });
  await master(new Uint8Array([1]));
  expect(trims).toEqual([expect.stringMatching(/areverse,apad=whole_dur=0\.6 /)]);
});

test("refuses a silent clip, which has no finite loudness", async () => {
  const master = createMaster(async () => ({
    stdout: new Uint8Array(2),
    stderr: '{ "input_i" : "-inf", "input_tp" : "-inf" }',
  }));
  await expect(master(new Uint8Array([1]))).rejects.toBeInstanceOf(LoudnessReportError);
});

test("cuts away what a clip says before a moment", async () => {
  const filters: string[] = [];
  const cutFrom = createCutter(async (args) => {
    filters.push(args[args.indexOf("-af") + 1] ?? "");
    return { stdout: new Uint8Array([7]), stderr: "" };
  });
  expect(await cutFrom(new Uint8Array([1]), 0.72)).toEqual(new Uint8Array([7]));
  expect(filters).toEqual(["atrim=start=0.720,asetpts=PTS-STARTPTS"]);
});

test("reads a clip as uncompressed sound", async () => {
  const readSound = createSoundReader(async (args) => {
    expect(args.join(" ")).toBe("-i pipe:0 -f s16le -ar 24000 -ac 1 pipe:1");
    return { stdout: new Uint8Array([1, 0, 255, 255]), stderr: "" };
  });
  expect(await readSound(new Uint8Array([1]))).toEqual(new Int16Array([1, -1]));
});
