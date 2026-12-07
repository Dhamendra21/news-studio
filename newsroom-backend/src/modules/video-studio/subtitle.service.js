import fs from "node:fs/promises";
import path from "node:path";

export class SubtitleService {
  /**
   * Format seconds to ASS timestamp format: H:MM:SS.cs
   * @param {number} seconds
   * @returns {string}
   */
  static formatAssTime(seconds) {
    const s = Math.max(0, seconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const cs = Math.floor((s - Math.floor(s)) * 100);

    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  }

  /**
   * Format seconds to SRT timestamp format: HH:MM:SS,mmm
   * @param {number} seconds
   * @returns {string}
   */
  static formatSrtTime(seconds) {
    const s = Math.max(0, seconds);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = Math.floor(s % 60);
    const ms = Math.floor((s - Math.floor(s)) * 1000);

    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  }

  /**
   * Convert hex (#RRGGBB) or rgba(...) to ASS color format: &HAABBGGRR&
   * In ASS: Alpha 00 is opaque, FF is transparent. Color order is BGR.
   * @param {string} color
   * @param {string} defaultAss
   * @returns {string}
   */
  static colorToAss(color, defaultAss = "&H0000FFFF") {
    if (!color || typeof color !== "string") return defaultAss;
    const clean = color.trim().toLowerCase();

    // Check hex #RRGGBB or #RGB
    if (clean.startsWith("#")) {
      let hex = clean.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length === 6) {
        const r = hex.slice(0, 2);
        const g = hex.slice(2, 4);
        const b = hex.slice(4, 6);
        return `&H00${b}${g}${r}&`.toUpperCase();
      }
    }

    // Check rgba(r, g, b, a) or rgb(r, g, b)
    const rgbaMatch = clean.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (rgbaMatch) {
      const r = Math.min(255, parseInt(rgbaMatch[1], 10)).toString(16).padStart(2, "0");
      const g = Math.min(255, parseInt(rgbaMatch[2], 10)).toString(16).padStart(2, "0");
      const b = Math.min(255, parseInt(rgbaMatch[3], 10)).toString(16).padStart(2, "0");
      const aFloat = rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1.0;
      // In ASS: 00 = completely opaque, FF = completely transparent
      const aInt = Math.max(0, Math.min(255, Math.round((1 - aFloat) * 255)));
      const a = aInt.toString(16).padStart(2, "0");
      return `&H${a}${b}${g}${r}&`.toUpperCase();
    }

    return defaultAss;
  }

  /**
   * Split Hindi / Hinglish text into readable phrase chunks (6 to 11 words)
   * Avoids single-word orphan fragments at the end of sentences (e.g. "है").
   * @param {string} text
   * @returns {Array<string>}
   */
  static splitIntoPhrases(text) {
    if (!text || typeof text !== "string") return [];

    // Split on full stops, question marks, exclamation, or newlines
    const clean = text.trim();
    const sentences = clean.split(/[।|?!\n]+/).filter(Boolean);
    const phrases = [];

    for (const sent of sentences) {
      const words = sent.trim().split(/\s+/).filter(Boolean);
      let currentChunk = [];

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        currentChunk.push(word);

        const remainingInSentence = words.length - (i + 1);
        // Break on punctuation pause (comma/dash/semicolon) after at least 5 words,
        // or break after 7-9 words if at least 4 words remain, or break at 11 words max.
        const isPunctuationPause = (word.endsWith(",") || word.endsWith("—") || word.endsWith(";")) && currentChunk.length >= 5;
        const isIdealLength = currentChunk.length >= 8 && remainingInSentence >= 4;
        const isMaxLength = currentChunk.length >= 11;

        if (isPunctuationPause || isIdealLength || isMaxLength) {
          phrases.push(currentChunk.join(" "));
          currentChunk = [];
        }
      }

      if (currentChunk.length > 0) {
        // If remaining fragment is too short (<= 3 words) and we already have phrases, merge it to prevent lonely orphan fragments
        if (currentChunk.length <= 3 && phrases.length > 0) {
          phrases[phrases.length - 1] += " " + currentChunk.join(" ");
        } else {
          phrases.push(currentChunk.join(" "));
        }
      }
    }

    return phrases.length > 0 ? phrases : [clean];
  }

  /**
   * Generate an Advanced SubStation Alpha (.ass) subtitle file tailored for vertical 9:16 Shorts/Reels.
   * Uses clear Devanagari styling, background outline/box, safe-area margins, and bold yellow/white palette.
   * @param {Object} options
   * @param {Array<Object>} options.scenes - Video project scenes
   * @param {string} options.outputPath - Destination path for .ass file
   * @param {number} [options.videoWidth=1080]
   * @param {number} [options.videoHeight=1920]
   * @returns {Promise<string>} Path to written .ass file
   */
  static async generateAssSubtitles({
    scenes,
    outputPath,
    videoWidth = 1080,
    videoHeight = 1920,
    headlineH = 0,
    bannerH = 0,
    mediaAreaH = null,
    mediaAreaW = null,
    totalBorderW = 0,
    bottomMargin = null,
    positionX = 50,
    positionY = 78,
    boxWidthPercent = 88,
    fontSize = 14,
    fontFamily = null,
    textColor = "#FDE047",
    bgColor = "rgba(0,0,0,0.85)",
    bgEnabled = true,
    headlineSettings = null,
    projectTitle = "",
  }) {
    const isWindows = process.platform === "win32";
    // Prefer Mangal / Nirmala UI on Windows; Noto Sans Devanagari on Linux
    const subFont = fontFamily || "Noto Sans Devanagari";
    const headFont = headlineSettings?.fontFamily || subFont;
    const baseSize = fontSize || 14;
    const scaledFontSize = Math.round((videoWidth / 240) * baseSize);
    const safeMarginV = bottomMargin ?? Math.round(videoHeight * 0.22);
    const marginH = Math.max(20, Math.round((videoWidth * (100 - Math.min(96, Math.max(30, boxWidthPercent)))) / 200));

    const isBgEnabled = bgEnabled !== false && bgColor !== "transparent";
    const primaryColorAss = this.colorToAss(textColor, "&H0000FFFF");
    const backColorAss = isBgEnabled ? this.colorToAss(bgColor, "&H80000000") : "&H80000000";
    const borderStyle = isBgEnabled ? 3 : 1;
    // When no background box is used, use a bold 5px stroke outline + 3px shadow for crisp broadcast TV look
    const outlineThickness = isBgEnabled ? 4 : 5;
    const shadowDistance = isBgEnabled ? 0 : 3;

    // Calculate exact subtitle coordinate relative to Central News Media Area (matching preview canvas)
    const effMediaAreaH = mediaAreaH || (videoHeight - headlineH - bannerH);
    const effMediaAreaW = mediaAreaW || (videoWidth - totalBorderW * 2);
    const targetX = Math.round(totalBorderW + (effMediaAreaW * Math.max(5, Math.min(95, positionX))) / 100);
    const targetY = Math.round(headlineH + (effMediaAreaH * Math.max(5, Math.min(95, positionY))) / 100);

    // Resolve the actual news headline: prefer headlineSettings.text (if not generic placeholder), else projectTitle, else fallback
    let resolvedHeadlineText = "";
    if (headlineSettings?.text && headlineSettings.text.trim() !== "RED NEWS BHARAT" && headlineSettings.text.trim() !== "") {
      resolvedHeadlineText = headlineSettings.text.trim();
    } else if (projectTitle && projectTitle.trim() !== "") {
      resolvedHeadlineText = projectTitle.trim();
    } else {
      resolvedHeadlineText = headlineSettings?.text || "ताज़ा समाचार";
    }
    // Clean spaces and standardize punctuation without converting commas to colons
    resolvedHeadlineText = resolvedHeadlineText.replace(/\n+/g, " ").trim();

    // Auto-wrap into 2 balanced lines if longer than 28 characters
    let formattedHeadline = resolvedHeadlineText;
    if (!formattedHeadline.includes("\\N") && formattedHeadline.length > 28) {
      const mid = Math.floor(formattedHeadline.length / 2);
      let bestSplitIdx = -1;
      let minDistance = Infinity;

      // Look for natural punctuation (: , । -) within 16 chars of middle
      const punctRegex = /[:।,–—]/g;
      let match;
      while ((match = punctRegex.exec(formattedHeadline)) !== null) {
        const dist = Math.abs(match.index - mid);
        if (dist < minDistance && dist < 16) {
          minDistance = dist;
          bestSplitIdx = match.index + 1;
        }
      }

      if (bestSplitIdx !== -1) {
        formattedHeadline = `${formattedHeadline.slice(0, bestSplitIdx).trim()}\\N${formattedHeadline.slice(bestSplitIdx).trim()}`;
      } else {
        const words = formattedHeadline.split(/\s+/);
        const half = Math.ceil(words.length / 2);
        formattedHeadline = `${words.slice(0, half).join(" ")}\\N${words.slice(half).join(" ")}`;
      }
    }

    // Scale headline font size proportionally (user setting 10-36 -> 70px-130px on 1080w)
    const userHeadlineSize = Number(headlineSettings?.fontSize) || 16;
    const effHeadlineH = headlineH || Math.round((videoHeight * (headlineSettings?.heightPercent || 13)) / 100);
    const showBreaking = headlineSettings?.showBreakingLabel !== false;

    // Available vertical height for the headline text
    const availableTextH = showBreaking ? Math.max(90, effHeadlineH - 65) : effHeadlineH;
    const isMultiLineHeadline = formattedHeadline.includes("\\N");

    // Dynamic sizing: scale relative to videoWidth and user slider setting, with intelligent clamp fitting effHeadlineH
    const baseHeadlineSize = Math.round((videoWidth / 175) * userHeadlineSize);
    const maxMultiLineSize = Math.max(70, Math.min(115, Math.floor((availableTextH * 0.88) / (2 * 1.20))));
    const maxSingleLineSize = Math.max(80, Math.min(135, Math.floor(availableTextH * 0.72)));

    const headlineFontSize = isMultiLineHeadline
      ? Math.max(68, Math.min(maxMultiLineSize, Math.round(baseHeadlineSize * 0.92)))
      : Math.max(76, Math.min(maxSingleLineSize, baseHeadlineSize));

    const userBreakingSize = headlineSettings?.breakingFontSize || 10;
    const breakingFontSize = Math.max(28, Math.min(56, Math.round((videoWidth / 240) * userBreakingSize)));
    const headlineColor = this.colorToAss(headlineSettings?.textColor || "#FFD700", "&H0000D7FF");

    let content = `[Script Info]
Title: AI Newsroom Vertical Subtitles
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.601
PlayResX: ${videoWidth}
PlayResY: ${videoHeight}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: NewsSubtitles,${subFont},${scaledFontSize},${primaryColorAss},&H000000FF,&H00000000,${backColorAss},-1,0,0,0,100,100,0,0,${borderStyle},${outlineThickness},${shadowDistance},2,${marginH},${marginH},${safeMarginV},1
Style: HeadlineText,${headFont},${headlineFontSize},${headlineColor},&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,8,44,44,15,1
Style: BreakingTag,${headFont},${breakingFontSize},&H00FFFFFF,&H000000FF,&H00000000,&H001515D0,-1,0,0,0,100,100,0,0,3,4,0,8,44,44,15,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

    // Calculate total duration for persistent top headline
    const totalDuration = scenes.reduce((sum, s) => sum + (s.duration || 5), 0);
    const totalEndTime = this.formatAssTime(totalDuration);

    // Persistent Headline & Breaking Tag on top banner: dynamically centered vertically
    if (headlineSettings?.enabled !== false) {
      const showBreaking = headlineSettings?.showBreakingLabel !== false;
      const headlineLines = isMultiLineHeadline ? formattedHeadline.split("\\N").length : 1;
      const headlineLineH = Math.round(headlineFontSize * 1.22);
      const totalHeadlineH = headlineLines * headlineLineH;
      const breakingBlockH = showBreaking ? breakingFontSize + 14 : 0;
      const gap = showBreaking ? 8 : 0;
      const totalBlockH = breakingBlockH + gap + totalHeadlineH;

      // Center the block vertically inside effHeadlineH
      const startY = Math.max(12, Math.round((effHeadlineH - totalBlockH) / 2));
      const breakingY = startY;
      const headlineY = showBreaking ? startY + breakingBlockH + gap : startY;

      if (showBreaking) {
        const rawBreaking = (headlineSettings?.breakingText || "BREAKING").trim();
        // Add double space padding so libass opaque box has horizontal breathing room
        const paddedBreaking = `  ${rawBreaking}  `;
        content += `Dialogue: 1,0:00:00.00,${totalEndTime},BreakingTag,,0,0,0,,{\\an8\\pos(${Math.round(videoWidth / 2)},${breakingY})}${paddedBreaking}\n`;
      }
      content += `Dialogue: 1,0:00:00.00,${totalEndTime},HeadlineText,,0,0,0,,{\\an8\\pos(${Math.round(videoWidth / 2)},${headlineY})}${formattedHeadline}\n`;
    }

    for (const scene of scenes) {
      const text = scene.subtitleText || scene.narrationText;
      if (!text) continue;

      const sceneStart = scene.startTime || 0;
      const sceneDuration = scene.duration || 5;
      const phrases = this.splitIntoPhrases(text);

      if (phrases.length === 0) continue;

      const phraseDuration = sceneDuration / phrases.length;

      phrases.forEach((phrase, idx) => {
        const start = sceneStart + idx * phraseDuration;
        const end = Math.min(sceneStart + sceneDuration, start + phraseDuration);

        const assStart = this.formatAssTime(start);
        const assEnd = this.formatAssTime(end);

        // Clean any stray newlines, quotes, or trailing space before full stops/commas
        let safePhrase = phrase
          .replace(/\s+([।!?.,])/g, "$1")
          .replace(/\n+/g, " ")
          .trim();

        // Format clauses with >= 6 words into balanced 2-line layout
        if (!safePhrase.includes("\\N")) {
          const pWords = safePhrase.split(/\s+/);
          if (pWords.length >= 6) {
            const half = Math.ceil(pWords.length / 2);
            safePhrase = `${pWords.slice(0, half).join(" ")}\\N${pWords.slice(half).join(" ")}`;
          }
        }

        content += `Dialogue: 0,${assStart},${assEnd},NewsSubtitles,,0,0,0,,{\\an5\\pos(${targetX},${targetY})}${safePhrase}\n`;
      });
    }

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, content, "utf-8");
    return outputPath;
  }

  /**
   * Generate standard SRT file
   * @param {Object} options
   * @param {Array<Object>} options.scenes
   * @param {string} options.outputPath
   * @returns {Promise<string>}
   */
  static async generateSrtSubtitles({ scenes, outputPath }) {
    let srtContent = "";
    let counter = 1;

    for (const scene of scenes) {
      const text = scene.subtitleText || scene.narrationText;
      if (!text) continue;

      const sceneStart = scene.startTime || 0;
      const sceneDuration = scene.duration || 5;
      const phrases = this.splitIntoPhrases(text);

      if (phrases.length === 0) continue;

      const phraseDuration = sceneDuration / phrases.length;

      phrases.forEach((phrase, idx) => {
        const start = sceneStart + idx * phraseDuration;
        const end = Math.min(sceneStart + sceneDuration, start + phraseDuration);

        srtContent += `${counter}\n`;
        srtContent += `${this.formatSrtTime(start)} --> ${this.formatSrtTime(end)}\n`;
        srtContent += `${phrase.trim()}\n\n`;
        counter++;
      });
    }

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, srtContent, "utf-8");
    return outputPath;
  }
}

