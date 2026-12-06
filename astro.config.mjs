import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

// URL de production : à changer ici si un nom de domaine (ex. lejukebar.fr) est branché sur Vercel.
// Elle sert aux liens canoniques, aux images Open Graph, au sitemap et au robots.txt.
export default defineConfig({
  site: "https://juke-bar.vercel.app",
  integrations: [sitemap()],
  // CSS inliné dans le HTML : plus de feuille de style bloquante à télécharger avant l'affichage.
  build: { inlineStylesheets: "always" },
  // Polices auto-hébergées (téléchargées au build) avec polices de secours calibrées pour éviter les décalages.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Manrope",
      cssVariable: "--font-manrope",
      weights: [400, 500, 700, 800],
      subsets: ["latin"],
      fallbacks: ["system-ui", "sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "League Spartan",
      cssVariable: "--font-league-spartan",
      weights: [700, 800, 900],
      subsets: ["latin"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Instrument Serif",
      cssVariable: "--font-instrument-serif",
      weights: [400],
      styles: ["normal", "italic"],
      subsets: ["latin"],
      fallbacks: ["serif"],
    },
  ],
});
