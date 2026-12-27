/**
 * The page as Cloudflare hands it on with its setting "Email Address Obfuscation", as staging had it on 27
 * December 2026: a link to an address loses it, an address in the text becomes "[email protected]", and a
 * script for both stands at the end. What stands between the comments `email_off`, in a tag or in a script stays.
 */
export function asCloudflareWrites(html: string): string {
  let changed = false;
  const hidden = (address: string) => {
    changed = true;
    return [key, ...Buffer.from(address).map((byte) => byte ^ key)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  };
  const parts = html.split(kept).map((part, index) => {
    if (index % 2 === 1 || !/[\w.+-]@[\w-]|mailto:/.test(part)) return part;
    return part
      .replace(
        /href="mailto:([^"?]+)"/g,
        (_, address: string) => `href="/cdn-cgi/l/email-protection#${hidden(address)}"`,
      )
      .replace(
        /(?<=>[^<>]*)[\w.+-]+@[\w-]+(?:\.\w+)+(?=[^<>]*<)/g,
        (address) =>
          `<span class="__cf_email__" data-cfemail="${hidden(address)}">[email&#160;protected]</span>`,
      );
  });
  const page = parts.join("");
  return changed ? page.replace("</body>", `${decoder}</body>`) : page;
}

const key = 0x2a;
const kept =
  /(<!--email_off-->.*?<!--\/email_off-->|<script\b.*?<\/script>|<style\b.*?<\/style>)/gs;
const decoder =
  '<script data-cfasync="false" src="/cdn-cgi/scripts/5c5dd728/cloudflare-static/email-decode.min.js"></script>';
