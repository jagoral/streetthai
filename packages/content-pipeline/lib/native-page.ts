import { designTokensCss } from "@streetthai/ui";
import { nativePageCss, nativePageScript } from "./data/native-page-assets.ts";
import { nativePageWords } from "./data/native-page-words.ts";
import type { NativePageData } from "./native-page-data.ts";

/**
 * The page a native speaker works on, as one HTML file that opens from a disk. It shows one card at a
 * time, plays its recordings from their public address, and exports the file that `content:native` reads.
 * `fontCss` holds the fonts, so that every computer draws the marks of the Sound Spelling alike.
 */
export function renderNativePage(data: NativePageData, fontCss = ""): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Thai review</title>
<style>${fontCss}${designTokensCss}${nativePageCss}</style>
</head>
<body>
<noscript><p class="notice">This page does not work in a file preview. Please open the file in Chrome on a computer or an Android phone.<br><span lang="th">หน้านี้ใช้ในหน้าดูตัวอย่างไฟล์ไม่ได้ กรุณาเปิดไฟล์ด้วย Chrome บนคอมพิวเตอร์หรือมือถือแอนดรอยด์</span></p></noscript>
<div id="app"></div>
<audio id="player" preload="auto"></audio>
<script type="application/json" id="cards">${inScript(data)}</script>
<script type="application/json" id="words">${inScript(nativePageWords)}</script>
<script>${nativePageScript}</script>
</body>
</html>
`;
}

function inScript(value: object): string {
  return JSON.stringify(value).replaceAll("<", String.raw`\u003c`);
}
