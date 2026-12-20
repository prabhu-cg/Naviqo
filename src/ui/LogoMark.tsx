const DARK = 'M7.58376 120.013L44.3376 97.7411V47.1295L101.789 77.1215V40.8811L26.2944 2.00107C20.4716 -0.997723 13.4818 -0.603343 8.03276 3.03144C3.01434 6.37899 0 12.0146 0 18.0495V115.738C0 119.632 4.25434 122.031 7.58376 120.013Z';
const GOLD = 'M140.416 7.98669L103.662 30.2589V80.8705L46.211 50.8785V87.1189L121.706 125.999C127.528 128.998 134.518 128.603 139.967 124.969C144.986 121.621 148 115.985 148 109.951V12.2624C148 8.36769 143.746 5.9691 140.416 7.98669Z';

/** The Naviqo mark. Its dark half follows the theme's text colour so it stays visible in dark mode. */
export function LogoMark({ height = 32 }: { height?: number }) {
  return (
    <svg className="logo-mark" viewBox="0 0 148 128" height={height} width={(height * 148) / 128} aria-hidden="true" focusable="false">
      <path d={DARK} fill="var(--foreground, #353535)" />
      <path d={GOLD} fill="#D4A615" />
    </svg>
  );
}
