"use client";

import type { ComponentProps, MouseEvent } from "react";
import { Link, usePathname } from "@/i18n/navigation";

type SectionLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: `/#${string}`;
};

/**
 * Link to a home-page section that works from any page. Next.js treats a click
 * whose URL equals the current one (e.g. the hash left in the URL by an earlier
 * click or kept across a refresh) as a no-op, so that case scrolls here.
 */
export function SectionLink({ href, onClick, ...props }: SectionLinkProps) {
  const pathname = usePathname();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    const hash = href.slice(1);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      pathname !== "/" ||
      window.location.hash !== hash
    ) {
      return;
    }
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView();
  }

  return <Link href={href} onClick={handleClick} {...props} />;
}
