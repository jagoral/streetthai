import { PublishError, type UploadClip } from "./publish.ts";

export interface R2Options {
  readonly accountId: string;
  readonly bucket: string;
  readonly jurisdiction: string;
  readonly apiToken: string;
  readonly fetch: typeof globalThis.fetch;
}

/** Uploads clips through the Cloudflare API, cached for good because their names never repeat. */
export function createR2Uploader(options: R2Options): UploadClip {
  const { accountId, bucket, jurisdiction, apiToken } = options;
  const objects = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects`;
  return async (key, mp3) => {
    const response = await options.fetch(`${objects}/${key}`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${apiToken}`,
        "cf-r2-jurisdiction": jurisdiction,
        "content-type": "audio/mpeg",
        "cache-control": "public, max-age=31536000, immutable",
      },
      body: new Uint8Array(mp3),
    });
    if (!response.ok) {
      throw new PublishError(
        `R2 answered ${response.status} for ${key}: ${(await response.text()).slice(0, 300)}`,
      );
    }
  };
}
