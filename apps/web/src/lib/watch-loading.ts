const boxStyle =
  "position:fixed;z-index:99;inset:12px 12px auto;max-width:30rem;margin:auto;padding:16px 20px;border-radius:24px;background:var(--card,#fff);color:var(--foreground,#000);font:1rem/1.5 system-ui;box-shadow:0 4px 24px #0004";
const buttonStyle =
  "display:block;margin-top:12px;padding:10px 20px;border:0;border-radius:24px;background:var(--primary,#000);color:var(--primary-foreground,#fff);font:inherit";

/** Puts the sentence over the page. The words after "completely" say why, and what to do. */
const tell = `function t(w){l&&l.remove();d.body.insertAdjacentHTML("beforeend",'<div role=alert style="${boxStyle}">StreetThai did not load completely'+w+'<button onclick=location.reload() style="${buttonStyle}">Reload</button></div>')}`;

/** Asks the server first: without an answer the page stays, because a reload would lose it. */
const help = `function h(){if(e.dataset.hydrated=="true"||n++)return;fetch(location,{method:"HEAD",cache:"no-store"}).then(function(r){var v=performance.getEntriesByType("navigation")[0];r.ok&&v&&v.type!="reload"?location.reload():t(". Please reload the page.")},function(){t(", because there is no connection. Please reload the page when you are online again.")})}`;

/**
 * A script of the app or the styles did not come. The browser runs this script only once the styles in the head
 * have come or failed. It may tell of the failure before that, and a failed `link.sheet` looks like a good one,
 * so the script also asks for a colour that only the styles know.
 */
const watch = `addEventListener("error",function(f){f=f.target;(f.type=="module"||f.rel=="stylesheet")&&h()},!0);getComputedStyle(e).getPropertyValue("--card")||h()`;

/**
 * A tap on a button that cannot work yet brings a line after a second, and advice after eight. The line
 * stands at the top, or above the player when the button itself is at the top. More taps only move it. The
 * button stays in `document.tapped`, so that Save and More can still do what it asked for (`takeEarlyTap`).
 */
const wait = `addEventListener("click",function(f){f=f.target.closest("button:not([data-early])");if(!f||n||e.dataset.hydrated=="true")return;d.tapped=f;if(!l){d.body.insertAdjacentHTML("beforeend","<p id=late role=status aria-atomic=false></p>");l=d.getElementById("late");setTimeout(function(){l.append("This page is still loading.")},1e3);setTimeout(function(){l.append(" If nothing changes, close it and open it again.")},8e3)}l.dataset.low=f.getBoundingClientRect().top<100})`;

/**
 * Helps a page whose app never starts because one of its files is missing, as while a new version replaces
 * the old one. It loads the page again once. A page that was already loaded again says that it is incomplete,
 * with a button, and so does one without a connection. The browser itself knows whether a page is a reload, so
 * there is no circle, also where storage is blocked. Once the app runs, the app speaks about its own errors.
 * While it waits for the app, a tap on a button brings a line.
 *
 * It stands in the HTML of every page and runs without the app, so each letter of it counts. Its place is the
 * body: a script in the head waits for the styles, and until then Chromium asks for no more code files.
 */
export const loadingScript = `(function(){var d=document,e=d.documentElement,n=0,l;${tell}${help}${watch};${wait}})()`;
