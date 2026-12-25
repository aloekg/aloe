import { describe, expect, it } from "vitest";
import { searchPhrase, searchTerms } from "@/lib/search-terms";

describe("searchTerms", () => {
  it("drops small words and endings", () => {
    expect(searchTerms("От жира")).toEqual(["жир"]);
    expect(searchTerms("порошок для детского белья")).toEqual(["порошок", "детск", "бель"]);
  });

  it("leaves Latin words and numbers alone, and splits on punctuation", () => {
    expect(searchTerms("Huggies 4+, Елка")).toEqual(["huggies", "4+", "елк"]);
  });

  it("keeps a small word when there is nothing else, and returns nothing for punctuation", () => {
    expect(searchTerms("для")).toEqual(["для"]);
    expect(searchTerms("%%%")).toEqual([]);
  });
});

describe("searchPhrase", () => {
  it("normalises the query the way search_text is stored", () => {
    expect(searchPhrase("  От   Жира! ")).toBe("от жира");
  });
});
