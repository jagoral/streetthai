import { expect, test } from "vitest";
import {
  aiVoiceTags,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createGeminiWriter,
  createMaster,
  ElevenLabsError,
  LoudnessReportError,
} from "../index.ts";
import { generated } from "./builders.ts";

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

test("speaks a female line as Bua with eleven_v4 and reads the credits it cost", async () => {
  const { fetch, requests } = answering(
    () => new Response(new Uint8Array([1, 2]), { headers: { "character-cost": "12" } }),
  );
  const speech = await createElevenLabsSpeaker({ apiKey: "key", fetch })("จอดค่ะ", "female", 2);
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
  const speech = await createElevenLabsSpeaker({ apiKey: "key", fetch })("จอดครับ", "male", 1);
  expect(requests[0]?.url).toContain("/uI1epevl1X6hqrxEciKt?");
  expect(await requests[0]?.json()).toMatchObject({ text: "[slowly] จอดครับ" });
  expect(speech.credits).toBeNull();
});

test("transcribes a clip as Thai", async () => {
  const { fetch, requests } = answering(() => Response.json({ text: "จอดครับ" }));
  const transcribe = createElevenLabsTranscriber({ apiKey: "key", fetch });
  expect(await transcribe(new Uint8Array([1]))).toBe("จอดครับ");
  expect((await requests[0]?.formData())?.get("language_code")).toBe("tha");
});

test("surfaces a refused ElevenLabs request with its status", async () => {
  const { fetch } = answering(() => new Response("paid_plan_required", { status: 402 }));
  const speak = createElevenLabsSpeaker({ apiKey: "key", fetch });
  const error = await speak("จอดครับ", "male", 1).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ElevenLabsError);
  expect(error).toMatchObject({ status: 402 });
});

test("asks Gemini Helium for an item with the instructions of its kind and returns the raw text with its token use", async () => {
  const { fetch, requests } = answering(() =>
    Response.json({
      candidates: [
        { content: { role: "model", parts: [{ text: generated() }] }, finishReason: "STOP" },
      ],
      usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 7, totalTokenCount: 12 },
    }),
  );
  const write = createGeminiWriter({ apiKey: "key", fetch });
  const generation = await write("price", "Amount: 40 baht", ["male: too long."]);
  expect(generation).toEqual({ text: generated(), inputTokens: 5, outputTokens: 7 });
  expect(requests[0]?.url).toContain("/models/gemini-helium:generateContent");
  const body = await requests[0]?.text();
  expect(body).toContain("Amount: 40 baht");
  expect(body).toContain("for a listening drill");
  expect(body).toContain("male: too long.");
});

test("returns Gemini output that breaks the schema instead of throwing", async () => {
  const { fetch } = answering(() =>
    Response.json({
      candidates: [{ content: { role: "model", parts: [{ text: "{}" }] }, finishReason: "STOP" }],
    }),
  );
  const write = createGeminiWriter({ apiKey: "key", fetch });
  expect((await write("dish", "Dish: Joke", [])).text).toBe("{}");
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

test("refuses a silent clip, which has no finite loudness", async () => {
  const master = createMaster(async () => ({
    stdout: new Uint8Array(2),
    stderr: '{ "input_i" : "-inf", "input_tp" : "-inf" }',
  }));
  await expect(master(new Uint8Array([1]))).rejects.toBeInstanceOf(LoudnessReportError);
});
