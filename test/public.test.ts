import { describe, expect, it } from "vitest";
import { samplePage, welcomePage } from "../src/web/welcome.js";

describe("public pages", () => {
  it("introduces Undercut with moves from the sample store", async () => {
    const page = await welcomePage();
    expect(page).toContain('href="/sample"');
    expect(page).toContain("Northfield Coffee Co.");
    expect(page).toContain("Needs attention");
  });

  it("serves the sample report, first page and details", async () => {
    const first = await samplePage("summary");
    expect(first).toContain("Suggested moves");
    expect(first).toContain('href="/sample/details"');
    expect(await samplePage("details")).toContain('id="prices"');
  });
});
