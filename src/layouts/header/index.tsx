import { Link } from "@tanstack/react-router";
import { AudioLines } from "lucide-react";
import { useState } from "react";

import { Links } from "~/components/links";
import { PODCASTS } from "~/features/podcast/podcasts";
import { MenuToggle, MOBILE_NAVIGATION_ID } from "~/layouts/header/menu";
import { cn } from "~/lib/utils";

import type { PodcastName } from "~/features/podcast/podcasts";

export default function Header({ podcast }: { podcast?: PodcastName }) {
  const [open, setOpen] = useState(false);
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
            <span className="site-brand-mark">
              <AudioLines size={22} aria-hidden="true" />
            </span>
          )}
          <span className="site-brand-name">
            {identity?.title ?? "הכפית"}
            <span>.</span>
          </span>
        </Link>
        <Links className="site-nav-desktop" />
        {(!podcast || podcast === "hakapit") && (
          <div className="site-header-signoff" dir="ltr" lang="en">
            YOU’LL NEVER WALK ALONE
          </div>
        )}
        <MenuToggle expanded={open} onClick={() => setOpen(!open)} />
      </div>
      <div
        id={MOBILE_NAVIGATION_ID}
        inert={!open}
        aria-hidden={!open}
        className={cn("site-nav-mobile", open && "site-nav-mobile-open")}
      >
        <Links onSelect={() => setOpen(false)} />
      </div>
    </header>
  );
}
