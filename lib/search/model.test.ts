import { describe, expect, it } from "vitest";
import { QUERY_MAX_LENGTH, hostOf, isWebAddress, linksQuery, webSearchUrl } from "./model";

describe("webSearchUrl", () => {
  it("sends the words to the web search, encoded", () => {
    expect(webSearchUrl("  cats & dogs? 50% ")).toBe("https://www.google.com/search?q=cats%20%26%20dogs%3F%2050%25");
  });

  it("has nowhere to go without words", () => {
    expect([webSearchUrl(""), webSearchUrl("   ")]).toEqual([null, null]);
  });
});

describe("linksQuery", () => {
  it("is the words typed, without the spaces around or doubled between them", () => {
    expect(linksQuery("  deploy   checklist ")).toBe("deploy checklist");
  });

  it("waits for a second character: one letter finds a third of the links", () => {
    expect([linksQuery(""), linksQuery(" a "), linksQuery("ab")]).toEqual([null, null, "ab"]);
  });

  it("stops at the longest query the search reads", () => {
    expect(linksQuery("x".repeat(QUERY_MAX_LENGTH + 50))).toBe("x".repeat(QUERY_MAX_LENGTH));
  });
});

describe("hostOf", () => {
  it("is the site a link goes to, without www", () => {
    expect(hostOf("https://www.docs.example.com/guide?page=2")).toBe("docs.example.com");
  });

  it("is the text itself when it is not an address", () => {
    expect(hostOf("not a url")).toBe("not a url");
  });
});

describe("isWebAddress", () => {
  it("is true for the addresses a browser opens as pages", () => {
    expect(["https://docs.example.com/a", "HTTP://example.org"].map(isWebAddress)).toEqual([true, true]);
  });

  it("is false for anything a click should not run or open", () => {
    const others = ["javascript:alert(1)", " javascript:alert(1)", "data:text/html,x", "file:///etc/hosts", "docs.example.com", ""];

    expect(others.map(isWebAddress)).toEqual(others.map(() => false));
  });
});
