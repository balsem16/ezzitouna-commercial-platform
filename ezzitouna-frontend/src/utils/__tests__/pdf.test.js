import { describe, expect, it, vi } from "vitest";

// pdf.js importe l'API : on la remplace (pas de réseau dans les tests)
vi.mock("../../api/axios", () => ({ default: { defaults: { baseURL: "" }, get: vi.fn() } }));

const { invoiceNumber, pdfText, splitTva } = await import("../pdf");

describe("TVA", () => {
    it("décompose un prix TTC en HT + TVA (19 %)", () => {
        const { ht, tva } = splitTva(119);
        expect(ht).toBe(100);
        expect(tva).toBe(19);
    });

    it("HT + TVA = TTC", () => {
        const { ht, tva } = splitTva(53);
        expect(Math.round((ht + tva) * 1000) / 1000).toBe(53);
    });
});

describe("facture", () => {
    it("numéro sur 5 chiffres avec l'année", () => {
        expect(invoiceNumber({ id: 12, dateCommande: "2026-12-09T10:00:00" })).toBe("FAC-2026-00012");
    });
});

describe("pdfText", () => {
    it("remplace les caractères que les polices PDF ne connaissent pas", () => {
        expect(pdfText("« Bonjour »… – test")).toBe('" Bonjour "... - test');
        expect(pdfText("Prix : 7 DT")).toBe("Prix : 7 DT");
    });
});
