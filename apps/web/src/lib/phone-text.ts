/**
 * Tells the styles how large the text of an iPhone is, as `--text-scale`: 1 is its usual size. Safari tells
 * it only through this font, which has 17px at the usual size. It runs before the page is painted, and again
 * when the Learner comes back to the page, perhaps from the settings of the phone. A new size counts as a
 * new size of the window, so that the lines which are fitted to their room are fitted again. Where it finds nothing,
 * the text keeps its usual size, and the styles hold every answer between 100% and 130%.
 */
export const phoneTextScript = `(function(){var d=document,e=d.documentElement,s;if(!("standalone"in navigator&&CSS.supports("font","-apple-system-body")))return;function f(){if(d.hidden)return;var p=d.createElement("p");p.style.font="-apple-system-body";e.append(p);var n=(parseFloat(getComputedStyle(p).fontSize)||17)/17,o=s;p.remove();if(n!=o){s=n;e.style.setProperty("--text-scale",n);o&&dispatchEvent(new Event("resize"))}}f();d.addEventListener("visibilitychange",f)})();`;
