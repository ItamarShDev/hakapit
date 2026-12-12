import { Link, linkOptions } from "@tanstack/react-router";

import { cn } from "~/lib/utils";

export function Links({ className, onSelect }: { className?: string; onSelect?: () => void }) {
  const links = linkOptions([
    {
      to: "/",
      label: "בית",
      activeOptions: { exact: true },
    },
    {
      to: "/$podcast",
      params: { podcast: "hakapit" },
      label: "פרקי הכפית",
    },
    {
      to: "/$podcast",
      params: { podcast: "nitk" },
      label: "שכונה בממלכה",
    },
    {
      to: "/$podcast",
      params: { podcast: "balcony-albums" },
      label: "אלבומים במרפסת",
    },
  ]);
  return (
    <nav className={cn("site-nav", className)} aria-label="ניווט ראשי">
      {links.map(({ label, ...link }) => (
        <Link key={label} {...link} onClick={onSelect}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
