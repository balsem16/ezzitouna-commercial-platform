/*
 * Liens de contact fiables à partir de la personnalisation.
 * Si une valeur est vide ou invalide, on utilise la valeur par défaut
 * pour que les boutons "Appeler" / "Email" fonctionnent toujours.
 */

export const DEFAULT_PHONE = "+216 98 193 223";
export const DEFAULT_EMAIL = "contact@ezzitouna.com";

const EMAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;

const digits = (v) => String(v || "").replace(/\D/g, "");

export const contactInfo = (c = {}) => {

    const phone = digits(c.phone).length >= 8 ? c.phone : DEFAULT_PHONE;
    const email = EMAIL.test(String(c.email || "").trim()) ? c.email.trim() : DEFAULT_EMAIL;

    let tel = digits(phone);
    if (tel.length === 8) tel = "216" + tel;

    let whatsapp = null;
    if (c.whatsapp) {
        if (/^https?:\/\//.test(c.whatsapp)) {
            whatsapp = c.whatsapp;
        } else if (digits(c.whatsapp).length >= 8) {
            const w = digits(c.whatsapp);
            whatsapp = `https://wa.me/${w.length === 8 ? "216" + w : w}`;
        }
    } else {
        // Par défaut, WhatsApp sur le numéro de téléphone
        whatsapp = `https://wa.me/${tel}`;
    }

    return {
        phone,
        email,
        address: c.address || "Bizerte, Tunisie",
        telHref: `tel:+${tel}`,
        mailHref: `mailto:${email}`,
        whatsappHref: whatsapp
    };
};

/** Lien Google Maps "embed" (accepte aussi le code <iframe>). */
export const mapEmbed = (value, fallback) => {
    const v = String(value || "");
    const m = /src=["']([^"']+)["']/.exec(v);
    const url = m ? m[1] : v;
    return url.startsWith("https://www.google.com/maps/embed") ? url : fallback;
};
