import { useLayoutEffect, useState, type RefObject } from "react";

/** The page in its own px, which are larger than those of the screen while the reader zooms the text. */
export interface PageRoom {
  readonly width: number;
  readonly height: number;
}

/** Follows the room of the page. The server and the first render in the browser assume a usual one. */
export function usePageRoom(page: RefObject<HTMLElement | null>, isWide: boolean): PageRoom {
  const [room, setRoom] = useState(isWide ? usualWindow : usualPhone);
  useLayoutEffect(() => {
    const element = page.current;
    if (element === null) return;
    const measure = () => {
      const width = element.offsetWidth;
      if (width === 0) return;
      const height = window.innerHeight / zoomOf(element);
      setRoom((last) =>
        last.width === width && last.height === height ? last : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [page]);
  return room;
}

/** How many px of the screen one px of the element is. */
export function zoomOf(element: HTMLElement): number {
  return element.getBoundingClientRect().width / element.offsetWidth;
}

const usualPhone: PageRoom = { width: 390, height: 844 };
const usualWindow: PageRoom = { width: 1280, height: 800 };
