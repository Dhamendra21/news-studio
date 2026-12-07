/**
 * Newspaper PDF Export & Download Utilities
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

export function getEditionPdfUrl(editionId, inline = false) {
  return `${API_BASE_URL}/newspaper/editions/${editionId}/export/pdf${inline ? "?inline=true" : ""}`;
}

export function getPagePdfUrl(editionId, pageNumber, inline = false) {
  return `${API_BASE_URL}/newspaper/editions/${editionId}/pages/${pageNumber}/export/pdf${inline ? "?inline=true" : ""}`;
}

export async function downloadNewspaperPdf(url, fallbackFilename = "newspaper.pdf") {
  try {
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) throw new Error(`Export failed with status ${res.status}`);
    const blob = await res.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fallbackFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(objectUrl);
  } catch (err) {
    // Fallback: direct window navigation
    window.open(url, "_blank");
  }
}
