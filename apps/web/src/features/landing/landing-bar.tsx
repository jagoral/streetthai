import { LogoMark } from "../../components/logo-mark.tsx";
import { LegalLinks } from "./landing-frame.tsx";

/** The bar over the choice of the polite word. The street has a bar of its own, and loads without this one. */
export function LandingBar() {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between lg:h-22">
      <div className="flex items-center gap-2.5 lg:gap-3">
        <LogoMark className="h-7 w-auto" />
        <p className="text-[1.0625rem] leading-[1.5rem] font-medium lg:text-[1.25rem] lg:leading-[1.75rem]">
          StreetThai
        </p>
      </div>
      <LegalLinks className="hidden gap-6 text-[0.9375rem] leading-[1.375rem] lg:flex" />
    </header>
  );
}
