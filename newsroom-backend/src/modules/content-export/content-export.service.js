import ContentPackage from "../content-packages/content-package.model.js";

export const exportContentPackage = async (packageId, format = "json") => {
  const pkg = await ContentPackage.findById(packageId)
    .populate("researchTopicId")
    .populate("approvedBy", "name email")
    .lean();

  if (!pkg) throw new Error("Content package not found");

  const isShorts = pkg.format === "SHORTS";

  if (format === "txt") {
    let txt = `=====================================================\n`;
    txt += `AI NEWSROOM & GROWTH OS - EDITORIAL SCRIPT EXPORT\n`;
    txt += `=====================================================\n\n`;
    txt += `TITLE: ${pkg.selectedTitle}\n`;
    txt += `FORMAT: ${pkg.format} (${pkg.durationTarget})\n`;
    txt += `LANGUAGE: ${pkg.language}\n`;
    txt += `STATUS: ${pkg.status} (v${pkg.version})\n`;
    txt += `APPROVED BY: ${pkg.approvedBy?.name || "Editorial Staff"}\n\n`;
    txt += `-----------------------------------------------------\n`;
    txt += `VOICEOVER NARRATION & SCENE DIRECTIONS\n`;
    txt += `-----------------------------------------------------\n\n`;

    pkg.scenes.forEach((s) => {
      txt += `[SCENE ${s.sceneNumber}: ${s.sectionTitle || "Scene"}] (~${s.estimatedDurationSeconds}s)\n`;
      txt += `VO: "${s.narration}"\n`;
      if (s.onScreenText) txt += `TEXT: [${s.onScreenText}]\n`;
      if (s.visualSuggestions) txt += `VISUAL: ${s.visualSuggestions}\n`;
      if (s.bRollSuggestions) txt += `B-ROLL: ${s.bRollSuggestions}\n`;
      txt += `\n`;
    });

    txt += `-----------------------------------------------------\n`;
    txt += `METADATA & SEO ASSETS\n`;
    txt += `-----------------------------------------------------\n`;
    txt += `DESCRIPTION:\n${pkg.description}\n\n`;
    txt += `TAGS: ${pkg.tags.join(", ")}\n`;
    txt += `HASHTAGS: ${pkg.hashtags.join(" ")}\n`;
    if (pkg.thumbnailTextOptions?.length) {
      txt += `THUMBNAIL TEXT OPTIONS: ${pkg.thumbnailTextOptions.join(" | ")}\n`;
    }
    if (pkg.pinnedComment) {
      txt += `PINNED COMMENT: "${pkg.pinnedComment}"\n`;
    }

    return { contentType: "text/plain", data: txt, filename: `${pkg._id}_script.txt` };
  }

  if (format === "md") {
    let md = `# ${pkg.selectedTitle}\n\n`;
    md += `> **Format:** ${pkg.format} • **Duration:** ${pkg.durationTarget} • **Language:** ${pkg.language} • **Status:** ${pkg.status}\n\n`;
    md += `## Complete Script\n\n`;

    pkg.scenes.forEach((s) => {
      md += `### Scene ${s.sceneNumber}: ${s.sectionTitle || "Sequence"}\n`;
      md += `- **Voiceover (VO):** ${s.narration}\n`;
      if (s.onScreenText) md += `- **On-Screen Text:** \`${s.onScreenText}\`\n`;
      if (s.visualSuggestions) md += `- **Visual Direction:** *${s.visualSuggestions}*\n`;
      if (s.bRollSuggestions) md += `- **B-Roll:** *${s.bRollSuggestions}*\n`;
      md += `\n`;
    });

    md += `---\n\n## YouTube SEO & Packaging\n\n`;
    md += `### Description\n\`\`\`\n${pkg.description}\n\`\`\`\n\n`;
    md += `### Tags\n${pkg.tags.map((t) => `\`${t}\``).join(" ")}\n\n`;
    md += `### Hashtags\n${pkg.hashtags.join(" ")}\n\n`;

    return { contentType: "text/markdown", data: md, filename: `${pkg._id}_script.md` };
  }

  // Default JSON
  return {
    contentType: "application/json",
    data: JSON.stringify(pkg, null, 2),
    filename: `${pkg._id}_package.json`,
  };
};

