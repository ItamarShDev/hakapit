import { Link } from "@tanstack/react-router";
import { ArrowDown, Headphones } from "lucide-react";

import type { PointerEvent } from "react";

function moveArtwork(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  const hero = event.currentTarget;
  const bounds = hero.getBoundingClientRect();
  hero.style.setProperty("--hero-x", `${(0.5 - (event.clientX - bounds.left) / bounds.width) * 18}px`);
  hero.style.setProperty("--hero-y", `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 12}px`);
}

export function MatchdayHero() {
  return (
    <section
      className="matchday-hero"
      aria-labelledby="matchday-title"
      onPointerMove={moveArtwork}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--hero-x");
        currentTarget.style.removeProperty("--hero-y");
      }}
    >
      <picture className="matchday-hero-art">
        <source media="(max-width: 600px)" srcSet="/matchday-hero-small.webp" />
        <img src="/matchday-hero.webp" alt="" width={1672} height={941} fetchPriority="high" />
      </picture>
      <div className="matchday-hero-content">
        <p className="matchday-kicker" lang="en" dir="ltr">
          FROM THE KOP, WITH LOVE
        </p>
        <h1 id="matchday-title">
          הכפית<span>.</span>
        </h1>
        <p className="matchday-hero-subtitle">ליברפול בעברית.</p>
        <p className="matchday-hero-description">הפודקאסט, המשחקים וכל מה שקורה סביב אנפילד.</p>
        <div className="matchday-actions">
          <Link className="matchday-button matchday-button-red" to="/$podcast" params={{ podcast: "hakapit" }}>
            <Headphones size={19} aria-hidden="true" />
            לכל הפרקים
          </Link>
          <a className="matchday-button matchday-button-outline" href="#matchday">
            <ArrowDown size={18} aria-hidden="true" />
            למרכז המשחקים
          </a>
        </div>
      </div>
      <div className="matchday-hero-caption" dir="ltr" lang="en">
        <span /> LIVERPOOL FC
      </div>
    </section>
  );
}
