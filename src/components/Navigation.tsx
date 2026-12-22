import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";

// Only move the artwork. The anchor stays still for hit testing and focus.
function followMouse(event: React.PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== "mouse" ||
      !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
  const link = event.currentTarget;
  const box = link.getBoundingClientRect();
  link.style.setProperty("--pull-x", `${(event.clientX - box.left - box.width / 2) * 0.065}px`);
  link.style.setProperty("--pull-y", `${(event.clientY - box.top - box.height / 2) * 0.1}px`);
}

function resetPull(event: React.SyntheticEvent<HTMLAnchorElement>) {
  event.currentTarget.style.removeProperty("--pull-x");
  event.currentTarget.style.removeProperty("--pull-y");
}

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [
    { label: "About", href: "/#about" },
    { label: "Projects", href: "/#projects" },
    { label: "Free tools", href: "/#tools" },
    { label: "Services", href: "/#services" },
    { label: "Private lab", href: "/lab" },
  ];
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-20 focus:z-[60] focus:rounded focus:bg-primary focus:p-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          #mobile-navigation {
            transform-origin: calc(100% - 2.5rem) -2rem;
            animation: nav-reveal 215ms cubic-bezier(.2,.75,.25,1);
          }
          @media (min-width: 640px) {
            #mobile-navigation { transform-origin: calc(100% - 3.25rem) -2rem; }
          }
          @keyframes nav-reveal {
            from { opacity: 0; transform: scale(.94, .85); }
            to { opacity: 1; transform: scale(1); }
          }
        }
        @media (hover: hover) and (prefers-reduced-motion: no-preference) {
          .nav-chat span {
            translate: var(--pull-x, 0px) var(--pull-y, 0px);
            transition: translate 240ms cubic-bezier(.2,.75,.25,1), background-color 180ms, color 180ms;
          }
          .nav-chat:hover span { transition-duration: 110ms, 180ms, 180ms; }
          .nav-chat span span { translate: calc(var(--pull-x, 0px) * .55) calc(var(--pull-y, 0px) * .55); }
        }
      `}</style>
      <nav
        onKeyDown={(event) => {
          if (open && event.key === "Escape") {
            setOpen(false);
            toggle.current?.focus();
          }
        }}
        aria-label="Main navigation"
        className="fixed inset-x-0 top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <a
            href="/"
            className="text-2xl font-bold text-gradient-primary"
            aria-label="Max Lobel home"
          >
            Max Lobel
          </a>
          <div className="hidden items-center gap-4 md:flex lg:gap-7">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                {l.label}
              </a>
            ))}
            <a
              href="/#request-info"
              className="nav-chat group inline-flex rounded-md"
              onPointerMove={followMouse}
              onPointerLeave={resetPull}
              onPointerCancel={resetPull}
              onBlur={resetPull}
            >
              <span className="btn-hero pointer-events-none inline-flex h-10 items-center rounded-md px-4 text-sm font-medium group-hover:bg-primary group-hover:text-primary-foreground">
                <span>Let's Chat</span>
              </span>
            </a>
          </div>
          <button
            ref={toggle}
            type="button"
            className="rounded-lg p-2 md:hidden"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
        <div
          id="mobile-navigation"
          hidden={!open}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-border bg-background px-5 py-5 md:hidden"
        >
          <div className="flex flex-col gap-5">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
            <a
              className="font-semibold text-primary"
              href="/#request-info"
              onClick={() => setOpen(false)}
            >
              Request information
            </a>
          </div>
        </div>
      </nav>
    </>
  );
}
