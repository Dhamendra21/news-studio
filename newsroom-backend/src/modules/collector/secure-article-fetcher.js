
import dns from "node:dns/promises";
import net from "node:net";
import http from "node:http";
import https from "node:https";
import ipaddr from "ipaddr.js";

const MAX_HTML_SIZE = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT = 15000;

const REDIRECT_CODES = new Set([301, 302, 303, 307, 308]);

const validateArticleUrl = (url) => {
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  if (url.username || url.password) {
    throw new Error("URL credentials are not allowed");
  }

  // Only standard web ports are allowed.
  if (
    url.port &&
    !(
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    )
  ) {
    throw new Error("Non-standard ports are not allowed");
  }

  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Local network hostnames are not allowed");
  }

  if (net.isIP(hostname)) {
    throw new Error("Direct IP URLs are not allowed");
  }

  return hostname;
};

const resolvePublicAddress = async (hostname) => {
  const addresses = await dns.lookup(hostname, {
    all: true,
    verbatim: true,
  });

  if (!addresses.length) {
    throw new Error("Hostname did not resolve to an IP address");
  }

  // Reject the entire hostname if even one answer is non-public.
  for (const entry of addresses) {
    let parsed;

    try {
      parsed = ipaddr.parse(entry.address);
    } catch {
      throw new Error("Invalid DNS address");
    }

    if (parsed.range() !== "unicast") {
      throw new Error("Hostname resolves to a restricted IP address");
    }
  }

  // Pin one validated address for the actual connection.
  return addresses[0];
};

const createPinnedLookup = (hostname, address) => {
  return (requestedHostname, options, callback) => {
    if (
      requestedHostname.toLowerCase() !== hostname.toLowerCase()
    ) {
      return callback(new Error("Unexpected DNS hostname"));
    }

    if (options?.all) {
      return callback(null, [
        {
          address: address.address,
          family: address.family,
        },
      ]);
    }

    return callback(
      null,
      address.address,
      address.family
    );
  };
};

const performPinnedRequest = (url, hostname, address) => {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http;

    let settled = false;
    let timer;

    const finish = (error, result) => {
      if (settled) return;

      settled = true;
      clearTimeout(timer);

      if (error) {
        reject(error);
      } else {
        resolve(result);
      }
    };

    const request = transport.request(
      url,
      {
        method: "GET",
        agent: false,

        lookup: createPinnedLookup(hostname, address),

        ...(url.protocol === "https:"
          ? { servername: hostname }
          : {}),

        headers: {
          "User-Agent": "NewsroomCollector/1.0",
          Accept: "text/html, application/xhtml+xml",
          "Accept-Encoding": "identity",
        },
      },
      (response) => {
        const statusCode = response.statusCode || 0;
        const headers = response.headers;

        if (REDIRECT_CODES.has(statusCode)) {
          const location = headers.location;

          response.resume();

          finish(null, {
            statusCode,
            location,
          });

          return;
        }

        if (statusCode !== 200) {
          response.resume();

          finish(
            new Error(`Article server returned HTTP ${statusCode}`)
          );

          return;
        }

        const contentType = String(
          headers["content-type"] || ""
        ).toLowerCase();

        if (
          !contentType.includes("text/html") &&
          !contentType.includes("application/xhtml+xml")
        ) {
          response.resume();

          finish(
            new Error("Article URL did not return HTML content")
          );

          return;
        }

        const contentLength = Number(
          headers["content-length"] || 0
        );

        if (
          Number.isFinite(contentLength) &&
          contentLength > MAX_HTML_SIZE
        ) {
          response.destroy();

          finish(
            new Error("Article HTML exceeds 5 MB limit")
          );

          return;
        }

        const chunks = [];
        let totalBytes = 0;

        response.on("data", (chunk) => {
          if (settled) return;

          totalBytes += chunk.length;

          if (totalBytes > MAX_HTML_SIZE) {
            request.destroy(
              new Error("Article HTML exceeds 5 MB limit")
            );

            return;
          }

          chunks.push(chunk);
        });

        response.on("end", () => {
          if (settled) return;

          const html = Buffer.concat(chunks).toString("utf8");

          if (!html.trim()) {
            finish(new Error("Article page returned empty HTML"));
            return;
          }

          finish(null, {
            statusCode,
            html,
            contentType,
            bytes: totalBytes,
          });
        });

        response.on("error", (error) => {
          finish(error);
        });
      }
    );

    timer = setTimeout(() => {
      request.destroy(
        new Error("Article page request timed out")
      );
    }, REQUEST_TIMEOUT);

    request.on("error", (error) => {
      finish(error);
    });

    request.end();
  });
};

export const fetchArticleHtml = async (articleUrl) => {
  let currentUrl;

  try {
    currentUrl = new URL(articleUrl);
  } catch {
    throw new Error("Invalid article URL");
  }

  for (
    let redirect = 0;
    redirect <= MAX_REDIRECTS;
    redirect++
  ) {
    const hostname = validateArticleUrl(currentUrl);

    // Resolve and validate every redirect destination.
    const pinnedAddress = await resolvePublicAddress(hostname);

    const response = await performPinnedRequest(
      currentUrl,
      hostname,
      pinnedAddress
    );

    if (REDIRECT_CODES.has(response.statusCode)) {
      if (!response.location || redirect === MAX_REDIRECTS) {
        throw new Error("Article page exceeded redirect limit");
      }

      currentUrl = new URL(
        response.location,
        currentUrl
      );

      continue;
    }

    return {
      html: response.html,
      finalUrl: currentUrl.href,
      contentType: response.contentType,
      bytes: response.bytes,
    };
  }

  throw new Error("Unable to fetch article HTML");
};
