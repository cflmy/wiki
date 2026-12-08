/**
 * Two prepared brand assets: black for light surfaces, white for dark
 * surfaces. The switch is CSS-only and works with Fumadocs' class/data-theme
 * dark mode, without loading both images in the wrong context.
 */
export function SiteLogo() {
  return (
    <span className="site-logo inline-flex items-center gap-2">
      <img
        src="/brand/logo-black.svg"
        alt=""
        width={710}
        height={552}
        className="site-logo-light h-7 w-auto"
        loading="eager"
      />
      <img
        src="/brand/logo-white.svg"
        alt=""
        width={710}
        height={552}
        className="site-logo-dark h-7 w-auto"
        loading="eager"
      />
      <span className="site-logo-text text-base font-semibold tracking-tight">CFLMY Wiki</span>
    </span>
  );
}
