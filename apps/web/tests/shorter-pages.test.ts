import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { shorterPage } from "../src/shorter-pages.ts";

const link = (address: string) =>
  `<link rel="modulepreload" href="${address}" fetchPriority="low"/>`;
const page = (links: string, data: string) =>
  `<head>${links}</head><body><script data-tsr-stream-part="">${data}</script><p>$R[1]=[</p></body>`;

test("a page names its code files once, as links, and numbers only the objects that stand twice", () => {
  const data =
    '($R=>$R[0]={routes:$R[1]={a:$R[2]={preloads:$R[3]=["/assets/a.js","/assets/b.js"]},b:$R[4]={preloads:$R[5]=[]}},words:$R[6]=["thank you"],again:$R[6],one:$R[16]=["[]"]})($R["tsr"])';
  const links = link("/assets/a.js") + link("/assets/b.js");
  expect(shorterPage(page(links, data), "index.html")).toBe(
    page(
      links,
      '($R=>$R[0]={routes:{a:{preloads:[]},b:{preloads:[]}},words:$R[6]=["thank you"],again:$R[6],one:["[]"]})($R["tsr"])',
    ),
  );
});

test("an object that a later part of the data uses keeps its number", () => {
  const later = '<script data-tsr-stream-part="">$R[1].push(2)</script>';
  const data = "($R=>$R[0]={preloads:[],a:$R[1]=[1],b:$R[2]=[1]})([])";
  expect(shorterPage(page("", data) + later, "hello")).toBe(
    page("", "($R=>$R[0]={preloads:[],a:$R[1]=[1],b:[1]})([])") + later,
  );
});

test("the shorter data gives the router the same objects, without the lists", () => {
  const data =
    '($R=>$R[0]={a:$R[1]={preloads:$R[2]=[]},words:$R[3]=["one"],again:$R[3],late:$R[4]=[2]})([])';
  const shorter = shorterPage(page("", data), "index.html");
  const [, written = ""] = /<script[^>]*>(.*?)<\/script>/.exec(shorter) ?? [];
  expect(written).not.toBe(data);
  expect(runInNewContext(written)).toEqual(runInNewContext(data));
});

test("the build stops when a file would stand nowhere, or the router writes its data in a new way", () => {
  const data = '($R=>$R[0]={preloads:$R[1]=["/assets/a.js"]})($R["tsr"])';
  expect(() => shorterPage(page("", data), "food")).toThrow("no link to /assets/a.js");
  expect(() => shorterPage(page("", "($R=>({}))"), "food")).toThrow("no list of its code files");
  expect(() => shorterPage("<p>Food</p>", "food")).toThrow("no list of its code files");
});
