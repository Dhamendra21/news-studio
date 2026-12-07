import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root path to font storage
const FONTS_DIR = path.resolve(__dirname, "../../../../storage/fonts");

/**
 * Returns available font file paths with safe fallbacks
 */
export function getRegisteredFonts() {
  const checkFont = (filename) => {
    const fullPath = path.join(FONTS_DIR, filename);
    return fs.existsSync(fullPath) ? fullPath : null;
  };

  return {
    RozhaOne: checkFont("RozhaOne-Regular.ttf"),
    TiroHindi: checkFont("TiroDevanagariHindi-Regular.ttf"),
    NotoSansDevanagari: checkFont("NotoSansDevanagari-Regular.ttf"),
    NotoSansDevanagariBold: checkFont("NotoSansDevanagari-Bold.ttf"),
    Poppins: checkFont("Poppins-Regular.ttf"),
    PoppinsBold: checkFont("Poppins-Bold.ttf"),
    Gotu: checkFont("Gotu-Regular.ttf"),
  };
}

/**
 * Register all available Hindi Devanagari and Latin fonts onto a PDFKit document
 */
export function registerNewspaperFonts(doc) {
  const fonts = getRegisteredFonts();

  if (fonts.RozhaOne) doc.registerFont("RozhaOne", fonts.RozhaOne);
  if (fonts.TiroHindi) doc.registerFont("TiroHindi", fonts.TiroHindi);
  if (fonts.NotoSansDevanagari) doc.registerFont("NotoSansDevanagari", fonts.NotoSansDevanagari);
  if (fonts.NotoSansDevanagariBold) doc.registerFont("NotoSansDevanagariBold", fonts.NotoSansDevanagariBold);
  if (fonts.Poppins) doc.registerFont("Poppins", fonts.Poppins);
  if (fonts.PoppinsBold) doc.registerFont("PoppinsBold", fonts.PoppinsBold);
  if (fonts.Gotu) doc.registerFont("Gotu", fonts.Gotu);

  return fonts;
}
