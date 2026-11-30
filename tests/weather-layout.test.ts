import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("Weather screen places edited-by-you badge in card corner and Locks and restore at bottom of scroll area", () => {
  const phoneView = readFileSync("src/phone-view.ts", "utf8");
  const start = phoneView.indexOf("private weather(): void {");
  const end = phoneView.indexOf("private deleteAction(", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const weatherFn = phoneView.slice(start, end);

  // 1. Edited-by-you marker is attached to card as a corner badge, not inside the condition button
  expect(weatherFn).toContain('card.append(el("span","lpt-marker lpt-weather-corner-badge",marker))');
  expect(weatherFn).not.toContain('edit.append(el("span","lpt-marker",marker))');

  // 2. Locks and restore disclosure is appended to section (scroll area), not inside card
  expect(weatherFn).toContain("if(controls.children.length>1)section.append(controls);");
  expect(weatherFn).not.toContain("if(controls.children.length>1)card.append(controls);");

  // 3. No inline styles introduced
  expect(weatherFn).not.toContain(".style.");
  expect(weatherFn).not.toContain("setAttribute(\"style\"");
});

test("Weather layout CSS uses classes and --lpt-* variables and is documented in STYLING.md", () => {
  const css = readFileSync("src/styles.css", "utf8");
  expect(css).toContain("--lpt-weather-corner-badge-top:");
  expect(css).toContain("--lpt-weather-corner-badge-left:");
  expect(css).toContain("--lpt-weather-controls-gap:");
  expect(css).toContain(".lpt-weather-corner-badge {");
  expect(css).toContain(".lpt-content:has(> .lpt-weather)");
  expect(css).toMatch(/\.lpt-weather-controls\s*\{[^}]*margin-top:\s*auto;/);

  const styling = readFileSync("STYLING.md", "utf8");
  expect(styling).toContain("`.lpt-weather-corner-badge`");
  expect(styling).toContain("`--lpt-weather-corner-badge-top`");
  expect(styling).toContain("`--lpt-weather-corner-badge-left`");
  expect(styling).toContain("`--lpt-weather-controls-gap`");
});
