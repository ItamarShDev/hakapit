import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { Links } from "~/components/links";
import { PODCASTS } from "~/features/podcast/podcasts";
import { MenuToggle, MOBILE_NAVIGATION_ID } from "~/layouts/header/menu";
import { cn } from "~/lib/utils";

import type { PodcastName } from "~/features/podcast/podcasts";

export default function Header({ podcast }: { podcast?: PodcastName }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const identity = podcast ? PODCASTS[podcast] : undefined;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          {...(podcast ? { to: "/$podcast", params: { podcast } } : { to: "/" })}
          className="site-brand"
          onClick={() => setOpen(false)}
        >
          {identity ? (
            <img className="site-brand-cover" src={identity.imageUrl} width={40} height={40} alt="" />
          ) : (
            <img className="site-crest" src="/liverpool-logo.webp" width={34} height={46} alt="" />
          )}
          <span className="site-brand-name">{identity?.title ?? "הכפית"}</span>
        </Link>
        <Links className="site-nav-desktop" />
        <div className="site-header-signoff" dir="ltr" lang="en">
          <span>YOU’LL NEVER WALK ALONE</span>
          <abbr title="You’ll Never Walk Alone">YNWA</abbr>
        </div>
        <MenuToggle ref={menuButton} expanded={open} onClick={() => setOpen(!open)} />
      </div>
      <div id={MOBILE_NAVIGATION_ID} inert={!open} className={cn("site-nav-mobile", open && "site-nav-mobile-open")}>
        <Links
          onSelect={() => {
            menuButton.current?.focus({ preventScroll: true });
            setOpen(false);
          }}
        />
      </div>
    </header>
  );
}
