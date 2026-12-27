import { describe, expect, it } from "vitest";
import { mostReturned, reasonBreakdown } from "../returns";

const R = (status, reason, lines) => ({ status, reason, reasonLabel: reason, lines });

describe("mostReturned", () => {
    it("additionne les quantités par produit et ignore les retours refusés", () => {
        const list = [
            R("CLOTURE", "ABIME", [{ productId: 1, productName: "Huile", quantity: 2 }]),
            R("DEMANDE", "ERREUR", [{ productId: 1, productName: "Huile", quantity: 1 }, { productId: 2, productName: "Savon", quantity: 1 }]),
            R("REFUSE", "AUTRE", [{ productId: 2, productName: "Savon", quantity: 9 }])
        ];
        expect(mostReturned(list)).toEqual([
            { name: "Huile", quantity: 3, count: 2 },
            { name: "Savon", quantity: 1, count: 1 }
        ]);
    });
});

describe("reasonBreakdown", () => {
    it("calcule la part de chaque raison", () => {
        const out = reasonBreakdown([R("DEMANDE", "ABIME", []), R("DEMANDE", "ABIME", []), R("DEMANDE", "ERREUR", []), R("DEMANDE", "AUTRE", [])]);
        expect(out[0]).toEqual({ reason: "ABIME", label: "ABIME", count: 2, share: 0.5 });
        expect(out).toHaveLength(3);
    });

    it("renvoie une liste vide sans retour", () => {
        expect(reasonBreakdown([])).toEqual([]);
    });
});
