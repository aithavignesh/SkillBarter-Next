import { describe, expect, it } from "vitest";
import { estimateReadingTimeMinutes, sanitizeRichHtml } from "./htmlSanitizer";

describe("CMS HTML Sanitizer", () => {
  it("strips dangerous script tags, event handlers, and javascript URLs while preserving safe editorial markup", () => {
    const dirty = `
      <h2 onclick="alert(1)">Safe Heading</h2>
      <p>Hello <strong>world</strong> <script>fetch("https://evil.test")</script></p>
      <p><a href="javascript:alert(1)">Bad link</a> <a href="https://example.com" target="_blank">Good link</a></p>
      <img src="https://example.com/photo.png" onerror="alert(2)" alt="Photo" />
      <iframe src="https://evil.test"></iframe>
    `;
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain("<h2>Safe Heading</h2>");
    expect(clean).toContain("<strong>world</strong>");
    expect(clean).toContain('href="https://example.com"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain("<img src=\"https://example.com/photo.png\" alt=\"Photo\" />");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("<iframe");
  });

  it("estimates reading time cleanly", () => {
    expect(estimateReadingTimeMinutes("<p>Short note</p>")).toBe(1);
    const words450 = `<p>${Array.from({ length: 450 }, () => "skill").join(" ")}</p>`;
    expect(estimateReadingTimeMinutes(words450)).toBe(3);
  });
});
