export interface Wardrobe {
  toggle(element: Element, name: string, isOn: boolean): void;
  style(element: StyledElement, property: string, value: string): void;
  attribute(element: Element, name: string, value: string): void;
  undress(): void;
}

export type StyledElement = HTMLElement | SVGElement;

export function createWardrobe(): Wardrobe {
  const worn = new Map<Element, Map<string, Worn>>();

  function change(element: Element, name: string, { now, was, giveBack }: Change): boolean {
    let changes = worn.get(element);
    if (changes === undefined) worn.set(element, (changes = new Map()));
    const known = changes.get(name);
    if (known?.now === now) return false;
    if (known === undefined) {
      const before = was();
      changes.set(name, { now, giveBack: () => giveBack(before) });
    } else known.now = now;
    return true;
  }

  return {
    toggle(element, name, isOn) {
      const { classList } = element;
      const isNew = change(element, `class ${name}`, {
        now: isOn ? "on" : "off",
        was: () => (classList.contains(name) ? "on" : "off"),
        giveBack: (before) => classList.toggle(name, before === "on"),
      });
      if (isNew) classList.toggle(name, isOn);
    },
    style(element, property, value) {
      const { style } = element;
      const isNew = change(element, `style ${property}`, {
        now: value,
        was: () => style.getPropertyValue(property),
        giveBack: (before) => style.setProperty(property, before),
      });
      if (isNew) style.setProperty(property, value);
    },
    attribute(target, name, value) {
      const isNew = change(target, `attribute ${name}`, {
        now: value,
        was: () => target.getAttribute(name),
        giveBack: (before) =>
          before === null ? target.removeAttribute(name) : target.setAttribute(name, before),
      });
      if (isNew) target.setAttribute(name, value);
    },
    undress() {
      for (const changes of worn.values()) for (const { giveBack } of changes.values()) giveBack();
      worn.clear();
    },
  };
}

interface Worn {
  now: string;
  readonly giveBack: () => void;
}

interface Change {
  readonly now: string;
  readonly was: () => string | null;
  readonly giveBack: (before: string | null) => void;
}
