import { expect, test } from "vitest";
import { shorterPage } from "../src/shorter-pages.ts";

const link = (address: string) =>
  `<link rel="modulepreload" href="${address}" fetchPriority="low"/>`;
const script = (data: string) => `<script data-tsr-stream-part="">${data}</script>`;
const page = (links: string, data: string, rest = "") =>
  `<head>${links}</head><body>${script(data)}<p>$R[1]=[</p>${rest}</body>`;
/** The data of a page as the router writes it: the store of numbers, then the objects. */
const data = (routes: string, rest = "") =>
  `(self.$R=self.$R||{})["tsr"]=[];self.$_TSR={};$_TSR.router=($R=>$R[0]={manifest:$R[1]={routes:$R[2]={${routes}}}${rest}})($R["tsr"]);`;
const shortData = (routes: string, rest = "") =>
  data(routes, rest).replace("$R[1]=", "").replace("$R[2]=", "");
const oneList = 'a:$R[3]={preloads:$R[4]=["/assets/a.js"]}';
const linkToA = link("/assets/a.js");

test("a page names its code files once, as links, and numbers only the objects that stand twice", () => {
  const links = linkToA + link("/assets/b.js");
  const routes =
    'a:$R[3]={preloads:$R[4]=["/assets/a.js","/assets/b.js"]},b:$R[5]={preloads:$R[6]=[]}';
  const rest = ',words:$R[7]=["thank you"],again:$R[7],one:$R[17]=["[]"]';
  expect(shorterPage(page(links, data(routes, rest)), "index.html")).toBe(
    page(
      links,
      shortData(
        "a:{preloads:[]},b:{preloads:[]}",
        ',words:$R[7]=["thank you"],again:$R[7],one:["[]"]',
      ),
    ),
  );
});

test("an object that a later part of the data uses keeps its number", () => {
  const later = script('$R["tsr"];(($R)=>$R[5].push(2))($R["tsr"])');
  expect(
    shorterPage(page(linkToA, data(oneList, ",b:$R[5]=[1],c:$R[6]=[1]"), later), "hello"),
  ).toBe(page(linkToA, shortData("a:{preloads:[]}", ",b:$R[5]=[1],c:[1]"), later));
});

test("the build stops when a file would stand nowhere, or a page has no list", () => {
  expect(() => shorterPage(page("", data(oneList)), "food")).toThrow("no link to /assets/a.js");
  expect(() => shorterPage(page("", data("a:$R[3]={}")), "food")).toThrow("no list of its code");
  expect(() => shorterPage("<p>Food</p>", "food")).toThrow("no list of its code files");
});

test("the build stops when another script of the page uses the numbers", () => {
  const other = '<script>self.$R["tsr"][3].preloads</script>';
  expect(() => shorterPage(page(linkToA, data(oneList), other), "food")).toThrow(
    "uses the numbers in another script",
  );
});

test("the build stops when the router writes its data in a form that is only half known", () => {
  const other = [',b:$R[5]=[1],again:$R["5"]', ',text:"now preloads:[1]"', ',text:"$R[9]=[1]"'];
  for (const rest of other) {
    expect(() => shorterPage(page(linkToA, data(oneList, rest)), "food")).toThrow(
      "would give the router other data",
    );
  }
  expect(() => shorterPage(page(linkToA, data(oneList, ",b:unknownName")), "food")).toThrow(
    "has data that does not run",
  );
  const moved = data(oneList).replace("manifest:", "files:");
  expect(() => shorterPage(page(linkToA, moved), "food")).toThrow("has data that does not run");
});
