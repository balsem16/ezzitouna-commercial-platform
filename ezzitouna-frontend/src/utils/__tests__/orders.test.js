import { describe, expect, it } from "vitest";
import { effectivePrice, formatDT, isPromotionActive } from "../orders";

describe("prix", () => {
    it("formate en dinars avec 3 décimales", () => {
        expect(formatDT(7)).toBe("7.000 DT");
        expect(formatDT(null)).toBe("0.000 DT");
    });

    it("applique la promotion seulement pendant sa période", () => {
        const now = Date.now();
        const p = {
            price: 25,
            promotionActive: true,
            promotionPrice: 20,
            promotionStartDate: new Date(now - 864e5).toISOString(),
            promotionEndDate: new Date(now + 864e5).toISOString()
        };
        expect(isPromotionActive(p)).toBe(true);
        expect(effectivePrice(p)).toBe(20);
        expect(effectivePrice({ ...p, promotionEndDate: new Date(now - 1000).toISOString() })).toBe(25);
    });
});
