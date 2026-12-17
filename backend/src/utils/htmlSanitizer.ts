const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "blockquote",
  "code",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "hr",
  "span",
  "div",
  "figure",
  "figcaption",
]);

const STRIP_WITH_CONTENT_TAGS = ["script", "style", "iframe", "object", "embed", "form", "svg", "math", "noscript"];

function isSafeUrl(url: string, allowDataImage = false): boolean {
  const normalized = url.trim().toLowerCase().replace(/[\u0000-\u0020]+/g, "");
  if (!normalized) return false;
  if (normalized.startsWith("/") && !normalized.startsWith("//")) return true;
  if (normalized.startsWith("#")) return true;
  if (normalized.startsWith("https://") || normalized.startsWith("http://") || normalized.startsWith("mailto:")) {
    return true;
  }
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(normalized)) {
    return true;
  }
  return false;
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  if (!rawAttrs.trim()) return tag === "a" ? ' rel="noopener noreferrer"' : "";

  const attrMap = new Map<string, string>();
  const attrRegex = /([a-zA-Z0-9-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    if (!match[1]) continue;
    const attrName = match[1].toLowerCase();
    const attrValue = (match[2] ?? match[3] ?? match[4] ?? "").trim();

    if (attrName.startsWith("on") || attrName === "style" || attrName === "srcdoc") continue;

    if (tag === "a" && attrName === "href" && isSafeUrl(attrValue, false)) {
      attrMap.set("href", attrValue);
    } else if (tag === "a" && attrName === "target" && attrValue === "_blank") {
      attrMap.set("target", "_blank");
    } else if (tag === "a" && attrName === "title") {
      attrMap.set("title", attrValue.slice(0, 200));
    } else if (tag === "img" && attrName === "src" && isSafeUrl(attrValue, true)) {
      attrMap.set("src", attrValue);
    } else if (tag === "img" && (attrName === "alt" || attrName === "title")) {
      attrMap.set(attrName, attrValue.slice(0, 240));
    }
  }

  if (tag === "a" && attrMap.get("target") === "_blank") {
    attrMap.set("rel", "noopener noreferrer");
  }

  const serialized = Array.from(attrMap.entries())
    .map(([key, value]) => {
      const escaped = value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `${key}="${escaped}"`;
    })
    .join(" ");

  return serialized ? ` ${serialized}` : "";
}

export function sanitizeRichHtml(input: string): string {
  if (!input) return "";

  let cleaned = input;
  for (const dangerousTag of STRIP_WITH_CONTENT_TAGS) {
    const pairRegex = new RegExp(`<${dangerousTag}\\b[^>]*>[\\s\\S]*?<\\/${dangerousTag}>`, "gi");
    const selfRegex = new RegExp(`<${dangerousTag}\\b[^>]*\\/?>`, "gi");
    cleaned = cleaned.replace(pairRegex, "").replace(selfRegex, "");
  }

  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, "");

  return cleaned.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (full, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (full.startsWith("</")) {
      return tag === "br" || tag === "hr" || tag === "img" ? "" : `</${tag}>`;
    }
    const attrs = sanitizeAttributes(tag, rawAttrs || "");
    if (tag === "br" || tag === "hr" || tag === "img") {
      return `<${tag}${attrs} />`;
    }
    return `<${tag}${attrs}>`;
  });
}

export function estimateReadingTimeMinutes(html: string): number {
  const plainText = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const words = plainText ? plainText.split(" ").length : 0;
  return Math.max(1, Math.ceil(words / 200));
}
