import { describe, expect, it } from "vitest";
import { normalizeWebsite } from "@/lib/website";

describe("normalizeWebsite", () => {
  it("accepts bare domains and full URLs, returning the hostname", () => {
    expect(normalizeWebsite("example.com")).toBe("example.com");
    expect(normalizeWebsite("  https://www.Example.com/pricing?x=1 ")).toBe("example.com");
    expect(normalizeWebsite("http://shop.example.co.uk")).toBe("shop.example.co.uk");
  });

  it("rejects empty, non-web and malformed input", () => {
    expect(normalizeWebsite("")).toBeNull();
    expect(normalizeWebsite("localhost")).toBeNull();
    expect(normalizeWebsite("my site.com")).toBeNull();
    expect(normalizeWebsite("javascript:alert(1)")).toBeNull();
    expect(normalizeWebsite("ftp://example.com")).toBeNull();
  });
});
