import { ImageResponse } from "next/og";
import { requireSite } from "@/lib/site";

/*
 * Default share card for links posted on WhatsApp, Facebook, X, etc.
 * Pages with their own photo (products, categories) override it.
 * Rendered once per site on first request, then cached.
 */
export const alt = "UK online pharmacy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Schibsted Grotesk (subset to the text used) from Google Fonts, fetched when the image is first rendered. Falls back to the default font offline. */
async function loadFont(weight: 400 | 800, text: string) {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const HEADLINE = "Your pharmacy, a message away.";
const SUBTITLE = "Genuine UK medicines. Order on WhatsApp, checked by our pharmacist.";

export default async function OpenGraphImage({ params }: { params: Promise<{ host: string }> }) {
  const site = await requireSite(params);
  const [bold, regular] = await Promise.all([loadFont(800, HEADLINE + site.name), loadFont(400, SUBTITLE)]);
  const font = bold && regular;
  return new ImageResponse(
    (
      <div
        style={{
          fontFamily: font ? "Schibsted" : undefined,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0B6B4F",
          color: "white",
          position: "relative",
        }}
      >
        {/* Oversized pharmacy cross, bottom right */}
        <svg
          viewBox="0 0 24 24"
          width="520"
          height="520"
          style={{ position: "absolute", right: -90, bottom: -110, opacity: 0.12 }}
        >
          <path
            fill="white"
            d="M9.5 3h5a1 1 0 0 1 1 1v4.5H20a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-4.5V20a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-4.5H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h4.5V4a1 1 0 0 1 1-1Z"
          />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 700 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg viewBox="0 0 24 24" width="44" height="44">
              <path
                fill="#0B6B4F"
                d="M9.5 3h5a1 1 0 0 1 1 1v4.5H20a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-4.5V20a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-4.5H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h4.5V4a1 1 0 0 1 1-1Z"
              />
            </svg>
          </div>
          <span style={{ fontWeight: 800 }}>{site.name}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 820 }}>
          <div style={{ fontSize: 88, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2}}>
            {HEADLINE}
          </div>
          <div style={{ fontSize: 32, opacity: 0.85, fontWeight: 400 }}>{SUBTITLE}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts:
        bold && regular
          ? [
              { name: "Schibsted", data: bold, weight: 800, style: "normal" },
              { name: "Schibsted", data: regular, weight: 400, style: "normal" },
            ]
          : undefined,
    },
  );
}
