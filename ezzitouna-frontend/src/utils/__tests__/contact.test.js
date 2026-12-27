import { describe, expect, it } from "vitest";
import { contactInfo, DEFAULT_EMAIL, mapEmbed } from "../contact";

describe("contactInfo", () => {
    it("utilise des valeurs par défaut quand l'email est invalide", () => {
        const c = contactInfo({ email: "ezz", phone: "" });
        expect(c.email).toBe(DEFAULT_EMAIL);
        expect(c.mailHref).toBe(`mailto:${DEFAULT_EMAIL}`);
        expect(c.telHref).toBe("tel:+21698193223");
    });

    it("ajoute l'indicatif 216 à un numéro à 8 chiffres", () => {
        const c = contactInfo({ phone: "22 123 456" });
        expect(c.telHref).toBe("tel:+21622123456");
        expect(c.whatsappHref).toBe("https://wa.me/21622123456");
    });

    it("accepte un lien WhatsApp complet", () => {
        expect(contactInfo({ whatsapp: "https://wa.me/21655555555" }).whatsappHref).toBe("https://wa.me/21655555555");
    });
});

describe("mapEmbed", () => {
    it("extrait le lien d'un code <iframe>", () => {
        const url = "https://www.google.com/maps/embed?pb=abc";
        expect(mapEmbed(`<iframe src="${url}" width="600"></iframe>`, "x")).toBe(url);
    });

    it("refuse un lien qui n'est pas Google Maps", () => {
        expect(mapEmbed("https://exemple.com", "defaut")).toBe("defaut");
    });
});
