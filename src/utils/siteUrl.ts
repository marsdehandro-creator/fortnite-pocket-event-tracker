/**
 * URLs relative to the SITE ROOT, from any page. The build uses a relative base ("./") so it works at any
 * GitHub Pages path; nested pages (e.g. live-events/) declare where the root is with
 *   <meta name="site-root" content="../" />
 * and everything that loads data, the service worker or icons goes through `siteUrl()`.
 */
export function siteRoot(): string {
  if (typeof document === "undefined") return "./";
  const declared = document.querySelector<HTMLMetaElement>('meta[name="site-root"]')?.content || "./";
  return new URL(declared, document.baseURI).href;
}

export const siteUrl = (path: string): string => new URL(path, siteRoot()).href;
