import { FaWhatsapp } from "react-icons/fa";
import useCustomization from "../hooks/useCustomization";
import { contactInfo } from "../utils/contact";
import "./WhatsAppFloat.css";

/** Bouton WhatsApp flottant (côté client). */
function WhatsAppFloat() {

    const { whatsappHref } = contactInfo(useCustomization());

    if (!whatsappHref) return null;

    const text = encodeURIComponent("Bonjour Ezzitouna, j'ai une question :");
    const href = whatsappHref.includes("wa.me") ? `${whatsappHref}?text=${text}` : whatsappHref;

    return (
        <a className="wa-float" href={href} target="_blank" rel="noreferrer" aria-label="Nous écrire sur WhatsApp">
            <FaWhatsapp />
            <span>Une question ?</span>
        </a>
    );
}

export default WhatsAppFloat;
