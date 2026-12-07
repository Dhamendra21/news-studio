import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filesToCheck = [
  "frontend/src/components/newspaper-editor/ArticleReadingModal.js",
  "frontend/src/app/newspaper/epaper/[editionId]/page.js",
  "frontend/src/app/newspaper/publishing/page.js",
  "frontend/src/app/newspaper/page.js",
  "frontend/src/app/newspaper/edition/[editionId]/page.js",
  "frontend/src/services/api/endpoints/newspaperApi.js",
  "newsroom-backend/src/modules/newspaper/newspaper.validation.js",
  "newsroom-backend/src/modules/newspaper/newspaper.service.js",
  "newsroom-backend/src/modules/newspaper/newspaper.controller.js",
  "newsroom-backend/src/modules/newspaper/newspaper.routes.js",
];

let hasErrors = false;

filesToCheck.forEach((relativePath) => {
  const fullPath = path.resolve(__dirname, "../../", relativePath);
  try {
    const content = fs.readFileSync(fullPath, "utf-8");
    const counts = { paren: 0, brace: 0, bracket: 0 };
    for (let char of content) {
      if (char === "(") counts.paren++;
      else if (char === ")") counts.paren--;
      else if (char === "{") counts.brace++;
      else if (char === "}") counts.brace--;
      else if (char === "[") counts.bracket++;
      else if (char === "]") counts.bracket--;
    }
    if (counts.paren !== 0 || counts.brace !== 0 || counts.bracket !== 0) {
      console.error(`Syntax delimiter imbalance in ${relativePath}:`, counts);
      hasErrors = true;
    } else {
      console.log(`✓ ${relativePath} is balanced (${content.length} bytes)`);
    }
  } catch (err) {
    console.error(`Failed to read ${relativePath}:`, err.message);
    hasErrors = true;
  }
});

if (hasErrors) {
  process.exit(1);
} else {
  console.log("\nAll Phase 7 modified files passed delimiter verification!");
}
