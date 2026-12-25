import { expect, it } from "vitest";
import { directionOf, enabledLocales } from "@/i18n/locales";
import { pseudoMessages, pseudoText } from "@/i18n/pseudo";

it("knows which languages run right to left", () => {
  expect(["en", "he", "ar-XB"].map(directionOf)).toEqual(["ltr", "rtl", "rtl"]);
});

it("offers the test language only when asked", () => {
  expect(enabledLocales(false)).toEqual(["en"]);
});

it("keeps placeholders and structure intact", () => {
  expect(pseudoText("{collected} of {total}")).toBe("{collected}\u202e óf \u202c{total}");
  expect(Object.keys(pseudoMessages({ a: { b: "hi" } }).a)).toEqual(["b"]);
});
