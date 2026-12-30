import { routes } from "@/resources";

/** Only App Router pages have an RSC transport; files and public HTML must navigate natively. */
export function isAppPageHref(href: string) {
  const pathname = href.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  if (/\.(?:xml|html?|json|txt|svg|png|jpe?g|gif|webp|avif|pdf|zip|gz|sh|ps1)$/i.test(pathname)) return false;
  return routes.some((route) =>
    pathname === route || (route !== "/" && pathname.startsWith(`${route}/`)));
}
