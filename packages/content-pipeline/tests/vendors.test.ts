import { expect, test } from "vitest";
import {
  aiVoiceTags,
  batched,
  createElevenLabsAligner,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createGeminiWriter,
  createMaster,
  ElevenLabsError,
  LoudnessReportError,
} from "../index.ts";
import { generatedPrice } from "./builders.ts";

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

test("aligns a clip with its Thai and reads when each character is said", async () => {
  const characters = [
    { text: "น", start: 0.1, end: 0.2 },
    { text: "ะ", start: 0.2, end: 0.4 },
  ];
  const { fetch, requests } = answering(() => Response.json({ characters, words: [], loss: 0.5 }));
  const align = createElevenLabsAligner({ apiKey: "key", fetch });
  expect(await align("นะ", new Uint8Array([1]))).toEqual(characters);
  expect(requests[0]?.url).toBe("https://api.elevenlabs.io/v1/forced-alignment");
  expect((await requests[0]?.formData())?.get("text")).toBe("นะ");
});

test("surfaces a refused ElevenLabs request with its status", async () => {
  const { fetch } = answering(() => new Response("paid_plan_required", { status: 402 }));
  const speak = createElevenLabsSpeaker({ apiKey: "key", fetch });
  const error = await speak("จอดครับ", "male", 1).catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ElevenLabsError);
  expect(error).toMatchObject({ status: 402 });
});

test("asks Gemini Helium for a batch in one call with the rules of its kind and minimal reasoning", async () => {
  const { fetch, requests } = answering(() => geminiAnswer([generatedPrice(), generatedPrice()]));
  const write = createGeminiWriter({ apiKey: "key", fetch });
  const generations = await write("price", [
    { prompt: "Amount: 40 baht", problems: ["male: too long."] },
    { prompt: "Amount: 14 baht", problems: [] },
  ]);
  expect(generations).toEqual([
    { text: generatedPrice(), inputTokens: 5, outputTokens: 7 },
    { text: generatedPrice(), inputTokens: 5, outputTokens: 7 },
  ]);
  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toContain("/models/gemini-helium:generateContent");
  const body = (await requests[0]?.text()) ?? "";
  for (const part of ["Amount: 40 baht", "Amount: 14 baht", "male: too long.", "listening drill"]) {
    expect(body).toContain(part);
  }
  expect(JSON.parse(body).generationConfig.thinkingConfig).toEqual({ thinkingLevel: "minimal" });
});

test("keeps the sound items of a batch when another breaks the schema", async () => {
  const { fetch } = answering(() => geminiAnswer(['{"line":"nonsense"}', generatedPrice()]));
  const write = createGeminiWriter({ apiKey: "key", fetch });
  const request = { prompt: "Dish: Joke", problems: [] };
  const texts = (await write("dish", [request, request])).map(({ text }) => text);
  expect(texts).toEqual(['{"line":"nonsense"}', generatedPrice()]);
});

test("trusts no item of a batch that came back with the wrong number of items", async () => {
  const { fetch } = answering(() => geminiAnswer([generatedPrice()]));
  const write = createGeminiWriter({ apiKey: "key", fetch });
  const request = { prompt: "Dish: Joke", problems: [] };
  const texts = (await write("dish", [request, request])).map(({ text }) => text);
  expect(texts).toEqual(["", ""]);
});

test("batched sends items asked for together in one call per kind, split by size", async () => {
  const calls: string[] = [];
  const write = batched(2, async (kind, requests) => {
    calls.push(`${kind} ${requests.map(({ prompt }) => prompt).join(",")}`);
    if (kind === "dish") throw new TypeError("refused");
    return requests.map(({ prompt }) => ({ text: prompt, inputTokens: 1, outputTokens: 1 }));
  });
  const results = await Promise.allSettled([
    write("price", "a", []),
    write("dish", "d", []),
    write("price", "b", []),
    write("price", "c", []),
  ]);
  expect(calls).toEqual(["price a,b", "price c", "dish d"]);
  expect(results.map((result) => (result.status === "fulfilled" ? result.value.text : ""))).toEqual(
    ["a", "", "b", "c"],
  );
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

function geminiAnswer(items: readonly string[]): Response {
  const text = `{"items":[${items.join(",")}]}`;
  return Response.json({
    candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 14, totalTokenCount: 24 },
  });
}
