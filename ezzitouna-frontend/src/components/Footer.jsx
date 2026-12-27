import { Link } from "react-router-dom";
import {
    FaEnvelope,
    FaFacebookF,
    FaInstagram,
    FaLinkedinIn,
    FaMapMarkerAlt,
    FaPhoneAlt,
    FaWhatsapp,
    FaYoutube
} from "react-icons/fa";
import useCustomization from "../hooks/useCustomization";
import Brand from "./Brand";
import { contactInfo, mapEmbed } from "../utils/contact";
import "./Footer.css";

const DEFAULT_MAP =
    "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d122149.10598656404!2d10.070277841336665!3d37.10166630433413!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12e2c3210622e369%3A0xadad9b032763d9f7!2sEZZAITOUNA%20EQUIPEMENT!5e0!3m2!1sfr!2stn!4v1785898846212!5m2!1sfr!2stn";

function Footer() {

    const c = useCustomization();
    const info = contactInfo(c);

    const socials = [
        { href: c.facebook, icon: <FaFacebookF />, label: "Facebook" },
        { href: c.instagram, icon: <FaInstagram />, label: "Instagram" },
        { href: c.linkedin, icon: <FaLinkedinIn />, label: "LinkedIn" },
        { href: c.youtube, icon: <FaYoutube />, label: "YouTube" },
        { href: c.whatsapp ? info.whatsappHref : null, icon: <FaWhatsapp />, label: "WhatsApp" }
    ].filter(s => s.href);

    return (

        <footer className="ez-footer">

            <div className="ez-footer-inner">

                <div className="ez-footer-brand">
                    <Brand light logo={c.logo} />
                    <p>
                        {c.footer ||
                            "Importation, distribution et vente de produits sélectionnés, livrés partout en Tunisie."}
                    </p>
                    {socials.length > 0 && (
                        <div className="ez-footer-socials">
                            {socials.map(s => (
                                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
                                    {s.icon}
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <h4>Boutique</h4>
                    <ul>
                        <li><Link to="/collection">Tous les produits</Link></li>
                        <li><Link to="/nos-offres">Offres du moment</Link></li>
                        <li><Link to="/cart">Mon panier</Link></li>
                        <li><Link to="/suivi-commande">Suivre ma commande</Link></li>
                        <li><Link to="/compte">Mon compte</Link></li>
                        <li><Link to="/login">Espace administration</Link></li>
                    </ul>
                </div>

                <div>
                    <h4>Nous contacter</h4>
                    <ul className="ez-footer-contact">
                        <li><FaMapMarkerAlt /> {info.address}</li>
                        <li>
                            <FaPhoneAlt />
                            <a href={info.telHref}>{info.phone}</a>
                        </li>
                        <li>
                            <FaEnvelope />
                            <a href={info.mailHref}>{info.email}</a>
                        </li>
                        <li><Link to="/contact">Formulaire de contact</Link></li>
                    </ul>
                </div>

                <div className="ez-footer-map">
                    <iframe
                        title="Localisation Ezzitouna"
                        src={mapEmbed(c.googleMap, DEFAULT_MAP)}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                    />
                </div>

            </div>

            <div className="ez-footer-bottom">
                <span>© {new Date().getFullYear()} Ezzitouna Commercial</span>
                <span>Paiement à la livraison · Livraison dans les 24 gouvernorats</span>
            </div>

        </footer>
    );
}

export default Footer;
