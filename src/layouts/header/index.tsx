import { Link } from "@tanstack/react-router";
import { AudioLines } from "lucide-react";
import { useState } from "react";

import { Links } from "~/components/links";
import { MenuToggle, MOBILE_NAVIGATION_ID } from "~/layouts/header/menu";
import { cn } from "~/lib/utils";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="site-brand" onClick={() => setOpen(false)}>
          <span className="site-brand-mark">
            <AudioLines size={22} aria-hidden="true" />
          </span>
          <span className="site-brand-name">
            הכפית<span>.</span>
          </span>
        </Link>
        <Links className="site-nav-desktop" />
        <div className="site-header-signoff" dir="ltr" lang="en">
          YOU’LL NEVER WALK ALONE
        </div>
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
