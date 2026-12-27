import { FaEnvelope, FaMapMarkerAlt, FaPhoneAlt, FaWhatsapp } from "react-icons/fa";
import ContactForm from "../../components/ContactForm";
import useCustomization from "../../hooks/useCustomization";
import { contactInfo, mapEmbed } from "../../utils/contact";
import "./Contact.css";

const DEFAULT_MAP =
    "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d122149.10598656404!2d10.070277841336665!3d37.10166630433413!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12e2c3210622e369%3A0xadad9b032763d9f7!2sEZZAITOUNA%20EQUIPEMENT!5e0!3m2!1sfr!2stn!4v1785898846212!5m2!1sfr!2stn";

function Contact() {

    const c = useCustomization();
    const info = contactInfo(c);

    return (
        <div className="contact-page">

            <header className="contact-hero">
                <p className="contact-ar" lang="ar">مرحبا بيك</p>
                <h1>Parlons de votre commande</h1>
                <p>
                    Un produit à vérifier, une commande en gros, une livraison à organiser ?
                    Écrivez-nous ou appelez directement : une personne de l'équipe vous répond.
                </p>
            </header>

            <div className="contact-grid">

                <section className="contact-card contact-form-card" aria-labelledby="contact-form-title">
                    <h2 id="contact-form-title">Envoyer un message</h2>
                    <ContactForm />
                </section>

                <aside className="contact-side">

                    <a className="contact-line" href={info.telHref}>
                        <span className="contact-ic"><FaPhoneAlt /></span>
                        <span><small>Appeler</small><strong>{info.phone}</strong></span>
                    </a>

                    {info.whatsappHref && (
                        <a className="contact-line wa" href={info.whatsappHref} target="_blank" rel="noreferrer">
                            <span className="contact-ic"><FaWhatsapp /></span>
                            <span><small>WhatsApp</small><strong>Réponse rapide</strong></span>
                        </a>
                    )}

                    <a className="contact-line" href={info.mailHref}>
                        <span className="contact-ic"><FaEnvelope /></span>
                        <span><small>Email</small><strong>{info.email}</strong></span>
                    </a>

                    <div className="contact-line static">
                        <span className="contact-ic"><FaMapMarkerAlt /></span>
                        <span><small>Adresse</small><strong>{info.address}</strong></span>
                    </div>

                    <div className="contact-map">
                        <iframe
                            title="Plan d'accès Ezzitouna"
                            src={mapEmbed(c.googleMap, DEFAULT_MAP)}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </div>
                </aside>

            </div>
        </div>
    );
}

export default Contact;
