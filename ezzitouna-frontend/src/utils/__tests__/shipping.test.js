import { describe, expect, it } from "vitest";
import { shippingFor, shippingLabel, shippingSettings } from "../shipping";

describe("shippingSettings", () => {
    it("garde 7 DT par défaut quand rien n'est réglé", () => {
        expect(shippingSettings({})).toEqual({ fee: 7, threshold: 0, delay: "24 à 72 h" });
        expect(shippingSettings({ shippingFee: null }).fee).toBe(7);
    });

    it("accepte des frais à 0 (livraison toujours gratuite)", () => {
        expect(shippingSettings({ shippingFee: 0 }).fee).toBe(0);
        expect(shippingLabel({ shippingFee: 0 })).toBe("Livraison gratuite");
    });
});

describe("shippingFor", () => {
    const c = { shippingFee: 8, freeShippingThreshold: 150 };

    it("applique les frais sous le seuil", () => {
        expect(shippingFor(149.999, c)).toBe(8);
    });

    it("offre la livraison à partir du seuil", () => {
        expect(shippingFor(150, c)).toBe(0);
    });

    it("ignore un seuil à 0", () => {
        expect(shippingFor(10000, { shippingFee: 8, freeShippingThreshold: 0 })).toBe(8);
    });
});
