import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

import {
    FaFacebookF,
    FaInstagram,
    FaLinkedinIn,
    FaYoutube,
    FaWhatsapp,
    FaPhoneAlt,
    FaEnvelope,
    FaMapMarkerAlt
} from "react-icons/fa";

function Footer() {

    const [customization, setCustomization] = useState(null);

    useEffect(() => {
        loadCustomization();
    }, []);

    const loadCustomization = async () => {

        try {

            const response = await api.get("/customization/public");

            setCustomization(response.data);

        } catch (error) {

            console.log(error);

        }

    };

    if (!customization) {

        return null;

    }

    return (

        <footer
            className="text-white pt-5 mt-5"
            style={{
                background: `linear-gradient(135deg,
                ${customization.primaryColor || "#198754"},
                #14532d)`
            }}
        >

            <div className="container">

                <div className="row gy-5">

                    {/* =========================
                        LOGO + DESCRIPTION
                    ========================= */}

                    <div className="col-lg-3">

                        {customization.logo && (

                            <img
                                src={`http://localhost:8081/customization/images/${customization.logo}`}
                                alt="Logo"
                                className="img-fluid mb-3"
                                style={{
                                    maxWidth: "150px"
                                }}
                            />

                        )}

                        <h5 className="fw-bold">

                            Qui sommes-nous ?

                        </h5>

                        <p style={{ lineHeight: "28px" }}>

                            {customization.footer}

                        </p>

                    </div>

                    {/* =========================
                        CONTACT
                    ========================= */}

                    <div className="col-lg-3">

                        <h5 className="fw-bold mb-4">

                            Contact

                        </h5>

                        <p>

                            <FaMapMarkerAlt className="me-2 text-warning" />

                            {customization.address || "Bizerte, Tunisie"}

                        </p>

                        <p>

                            <FaPhoneAlt className="me-2 text-warning" />

                            {customization.phone || "+216 98 193 223"}

                        </p>

                        <p>

                            <FaEnvelope className="me-2 text-warning" />

                            {customization.email || "contact@ezzitouna.com"}

                        </p>

                    </div>

                    {/* =========================
                        LIENS
                    ========================= */}

                    <div className="col-lg-2">

                        <h5 className="fw-bold mb-4">

                            Liens utiles

                        </h5>

                        <ul className="list-unstyled">

                            <li className="mb-2">

                                <Link
                                    className="footer-link"
                                    to="/home"
                                >
                                    Accueil
                                </Link>

                            </li>

                            <li className="mb-2">

                                <Link
                                    className="footer-link"
                                    to="/collection"
                                >
                                    Collection
                                </Link>

                            </li>

                            <li className="mb-2">

                                <Link
                                    className="footer-link"
                                    to="/nos-offres"
                                >
                                    Nos Offres
                                </Link>

                            </li>

                            <li>

                                <Link
                                    className="footer-link"
                                    to="/cart"
                                >
                                    Panier
                                </Link>

                            </li>

                        </ul>

                    </div>

                    {/* =========================
                        GOOGLE MAP
                    ========================= */}

                    <div className="col-lg-4">

                        <h5 className="fw-bold mb-4">

                            Notre Localisation

                        </h5>

                        <iframe

                            title="Google Maps"

                            src={
                                customization.googleMap ||
                                "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d122149.10598656404!2d10.070277841336665!3d37.10166630433413!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12e2c3210622e369%3A0xadad9b032763d9f7!2sEZZAITOUNA%20EQUIPEMENT!5e0!3m2!1sfr!2stn!4v1785898846212!5m2!1sfr!2stn" 
                            }

                            width="100%"

                            height="220"

                            style={{
                                border: 0,
                                borderRadius: "12px",
                                boxShadow: "0 10px 20px rgba(0,0,0,.3)"
                            }}

                            allowFullScreen

                            loading="lazy"

                        />

                    </div>

                </div>

                {/* =========================
                    SOCIAL MEDIA
                ========================= */}

                <hr className="border-light my-4" />

                <div className="d-flex justify-content-center gap-4 fs-3 mb-3">

                    {customization.facebook && (

                        <a
                            href={customization.facebook}
                            target="_blank"
                            rel="noreferrer"
                            className="social-icon d-inline-flex"
                        >
                            <FaFacebookF />
                        </a>

                    )}

                    {customization.instagram && (

                        <a
                            href={customization.instagram}
                            target="_blank"
                            rel="noreferrer"
                            className="social-icon"
                        >
                            <FaInstagram />
                        </a>

                    )}

                    {customization.linkedin && (

                        <a
                            href={customization.linkedin}
                            target="_blank"
                            rel="noreferrer"
                            className="social-icon"
                        >
                            <FaLinkedinIn />
                        </a>

                    )}

                    {customization.youtube && (

                        <a
                            href={customization.youtube}
                            target="_blank"
                            rel="noreferrer"
                            className="social-icon"
                        >
                            <FaYoutube />
                        </a>

                    )}

                    {customization.whatsapp && (

                        <a
                            href={customization.whatsapp}
                            target="_blank"
                            rel="noreferrer"
                            className="social-icon"
                        >
                            <FaWhatsapp />
                        </a>

                    )}

                </div>

                <div className="text-center pb-3">

                    © {new Date().getFullYear()} Ezzitouna Commercial - Tous droits réservés.

                </div>

            </div>

        </footer>

    );

}

export default Footer;