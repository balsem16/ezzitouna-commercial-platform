import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    FaBoxOpen,
    FaClipboardCheck,
    FaEnvelope,
    FaMoneyBillWave,
    FaPhoneAlt,
    FaQuoteLeft,
    FaRoute,
    FaShoppingBasket,
    FaStar,
    FaTruck,
    FaWhatsapp
} from "react-icons/fa";
import api from "../../api/axios";
import AiRecommendations from "../../components/ai/AiRecommendations";
import { OliveLeaf } from "../../components/Brand";
import ContactForm from "../../components/ContactForm";
import Zellige from "../../components/Zellige";
import useCustomization from "../../hooks/useCustomization";
import { shippingLabel, shippingSettings } from "../../utils/shipping";
import { contactInfo } from "../../utils/contact";
import {
    effectivePrice,
    formatDate,
    formatDT,
    productImageUrl
} from "../../utils/orders";
import "./Landing.css";


const STEPS = [
    {
        icon: <FaShoppingBasket />,
        title: "Choisissez vos produits",
        text: "Parcourez la collection, ajoutez au panier. Le prix affiché est le prix payé."
    },
    {
        icon: <FaClipboardCheck />,
        title: "Confirmez en une minute",
        text: "Nom, téléphone, adresse : pas de compte à créer. Nous vous appelons pour valider."
    },
    {
        icon: <FaTruck />,
        title: "Payez à la réception",
        text: "Livraison dans les 24 gouvernorats. Vous réglez en espèces au livreur."
    }
];


function Stars({ value }) {
    return (
        <span className="stars" aria-label={`${value} sur 5`}>
            {[1, 2, 3, 4, 5].map(i => <FaStar key={i} className={i <= value ? "on" : ""} />)}
        </span>
    );
}


function Landing() {

    const c = useCustomization();
    const info = contactInfo(c);

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [promotions, setPromotions] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [loaded, setLoaded] = useState(false);


    useEffect(() => {

        Promise.allSettled([
            api.get("/products").then(r => setProducts(r.data || [])),
            api.get("/categories").then(r => setCategories(r.data || [])),
            api.get("/products/promotions").then(r => setPromotions((r.data || []).slice(0, 3))),
            api.get("/reviews/latest", { params: { limit: 6, minRating: 4 } }).then(r => setReviews(Array.isArray(r.data) ? r.data : []))
        ]).finally(() => setLoaded(true));

    }, []);


    const available = useMemo(
        () => products.filter(p => p.available !== false && Number(p.quantity) > 0),
        [products]
    );

    const withImage = useMemo(() => available.filter(p => p.image), [available]);

    const byCategory = useMemo(() => {
        const map = {};
        products.forEach(p => {
            const id = p.category?.id;
            if (id == null) return;
            map[id] = map[id] || { count: 0, image: null };
            map[id].count++;
            if (!map[id].image && p.image) map[id].image = p.image;
        });
        return map;
    }, [products]);

    // Image principale : bannière de l'admin, sinon un produit
    const heroImage = c.banner
        ? `${api.defaults.baseURL}/customization/images/${c.banner}`
        : withImage[0] ? productImageUrl(withImage[0].image) : null;

    const side = (c.banner ? withImage.slice(0, 2) : withImage.slice(1, 3));

    const avgRating = reviews.length
        ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
        : null;


    return (

        <div className="landing">

            {/* ================= HÉROS ================= */}

            <section className="hero-wrap">

                <Zellige id="hero-zellige" color="#E2C46A" opacity={0.16} size={72} />

                <div className="hero">

                    <div className="hero-text">

                        <p className="hero-ar" lang="ar">من الزيتونة إلى بيتك</p>

                        <h1>
                            Des produits choisis avec soin, livrés chez vous partout en Tunisie.
                        </h1>

                        <p className="hero-lead">
                            Ezzitouna sélectionne, importe et distribue des produits fiables
                            pour les particuliers et les professionnels. Vous commandez en ligne,
                            vous payez à la livraison.
                        </p>

                        <div className="hero-actions">
                            <Link to="/collection" className="btn btn-lg hero-cta">
                                Voir la collection
                            </Link>
                            <Link to="/nos-offres" className="hero-link">
                                Offres du moment
                            </Link>
                        </div>

                        <dl className="hero-facts">
                            <div>
                                <dt>{available.length || "—"}</dt>
                                <dd>produits en stock</dd>
                            </div>
                            <div>
                                <dt>24</dt>
                                <dd>gouvernorats livrés</dd>
                            </div>
                            <div>
                                <dt>{avgRating ? <>{avgRating}<small>/5</small></> : "0 DT"}</dt>
                                <dd>{avgRating ? "note des clients" : "à payer avant réception"}</dd>
                            </div>
                        </dl>

                    </div>

                    <div className="hero-doors" aria-hidden="true">

                        <div className="door door-main">
                            <div className="door-frame">
                                {heroImage
                                    ? <img src={heroImage} alt="" className={c.banner ? "cover" : ""} />
                                    : <span className="door-empty"><OliveLeaf size={110} /></span>}
                            </div>
                        </div>

                        {side.map((p, i) => (
                            <Link
                                key={p.id}
                                to={`/product/${p.id}`}
                                className={`door door-side door-side-${i + 1}`}
                                tabIndex={-1}
                            >
                                <div className="door-frame">
                                    <img src={productImageUrl(p.image)} alt="" loading="lazy" />
                                </div>
                                <span className="door-tag">{formatDT(effectivePrice(p))}</span>
                            </Link>
                        ))}

                    </div>

                </div>

            </section>


            {/* ================= ENGAGEMENTS ================= */}

            <section className="promises" aria-label="Nos engagements">

                <div>
                    <FaTruck />
                    <p><strong>Livraison dans les 24 gouvernorats</strong> {shippingLabel(c)}, en {shippingSettings(c).delay}.</p>
                </div>

                <div>
                    <FaMoneyBillWave />
                    <p><strong>Paiement à la livraison</strong> Vous réglez en espèces à la réception.</p>
                </div>

                <div>
                    <FaRoute />
                    <p><strong>Suivi en ligne</strong> Une référence pour suivre chaque étape de votre commande.</p>
                </div>

            </section>


            {/* ================= RAYONS ================= */}

            {categories.length > 0 && (

                <section className="section">

                    <div className="section-head">
                        <h2>Nos rayons</h2>
                        <Link to="/collection">Tout voir</Link>
                    </div>

                    <div className="aisles">
                        {categories.map(cat => {
                            const meta = byCategory[cat.id] || { count: 0 };
                            return (
                                <Link key={cat.id} to={`/collection?categorie=${cat.id}`} className="aisle">
                                    <span className="aisle-img">
                                        {meta.image
                                            ? <img src={productImageUrl(meta.image)} alt="" loading="lazy" />
                                            : <OliveLeaf size={34} />}
                                    </span>
                                    <span className="aisle-name">{cat.name}</span>
                                    <span className="aisle-count">
                                        {meta.count} produit{meta.count > 1 ? "s" : ""}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>

                </section>

            )}


            {/* ================= TENDANCES (IA) ================= */}

            <section className="section">
                <AiRecommendations
                    mode="trending"
                    limit={8}
                    title="Les plus demandés en ce moment"
                    subtitle="Classement calculé à partir des commandes des derniers jours."
                    className="m-0"
                />
            </section>


            {/* ================= COMMENT ÇA MARCHE ================= */}

            <section className="steps-band">
                <div className="steps-inner">
                    <h2>Commander, en trois temps</h2>
                    <ol className="steps">
                        {STEPS.map(s => (
                            <li key={s.title}>
                                <span className="step-icon">{s.icon}</span>
                                <h3>{s.title}</h3>
                                <p>{s.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>


            {/* ================= OFFRES ================= */}

            {promotions.length > 0 && (

                <section className="offers-band">

                    <div className="offers-inner">

                        <div className="offers-intro">
                            <h2>Offres du moment</h2>
                            <p>Prix réduits pour une durée limitée, dans la limite du stock disponible.</p>
                            <Link to="/nos-offres" className="btn btn-warning">Voir toutes les offres</Link>
                        </div>

                        <div className="offers-list">
                            {promotions.map(p => (
                                <Link key={p.id} to={`/product/${p.id}`} className="offer">
                                    <div className="offer-img">
                                        <img src={productImageUrl(p.image)} alt="" loading="lazy" />
                                    </div>
                                    <div>
                                        <span className="offer-name">{p.name}</span>
                                        <span className="offer-price">
                                            <strong>{formatDT(effectivePrice(p))}</strong>
                                            <del>{formatDT(p.price)}</del>
                                        </span>
                                    </div>
                                    {p.promotionPercentage > 0 && (
                                        <span className="offer-pct">-{Math.round(p.promotionPercentage)} %</span>
                                    )}
                                </Link>
                            ))}
                        </div>

                    </div>

                </section>

            )}


            {/* ================= AVIS ================= */}

            {reviews.length > 0 && (

                <section className="section">

                    <div className="section-head">
                        <h2>Ce que disent nos clients</h2>
                        {avgRating && <span className="reviews-avg"><Stars value={Math.round(avgRating)} /> {avgRating} / 5</span>}
                    </div>

                    <div className="reviews">
                        {reviews.map(r => (
                            <figure key={r.id} className="review">
                                <FaQuoteLeft className="review-q" aria-hidden="true" />
                                <Stars value={Number(r.rating || 0)} />
                                <blockquote>{r.comment}</blockquote>
                                <figcaption>
                                    <strong>{r.clientName}</strong>
                                    {r.productName && (
                                        <Link to={`/product/${r.productId}`}>à propos de {r.productName}</Link>
                                    )}
                                    {r.createdAt && <small>{formatDate(r.createdAt, false)}</small>}
                                </figcaption>
                            </figure>
                        ))}
                    </div>

                </section>

            )}


            {/* ================= CONTACT ================= */}

            <section className="contact-band" id="contact">

                <div className="contact-band-inner">

                    <div className="contact-band-text">
                        <h2>Une question avant de commander ?</h2>
                        <p>
                            Disponibilité, quantités pour les professionnels, délais de livraison :
                            notre équipe vous répond directement.
                        </p>

                        <div className="contact-band-links">
                            <a href={info.telHref}>
                                <span><FaPhoneAlt /></span>
                                <span><small>Appeler</small>{info.phone}</span>
                            </a>
                            {info.whatsappHref && (
                                <a href={info.whatsappHref} target="_blank" rel="noreferrer">
                                    <span><FaWhatsapp /></span>
                                    <span><small>WhatsApp</small>Écrire un message</span>
                                </a>
                            )}
                            <a href={info.mailHref}>
                                <span><FaEnvelope /></span>
                                <span><small>Email</small>{info.email}</span>
                            </a>
                        </div>
                    </div>

                    <div className="contact-band-form">
                        <ContactForm compact />
                    </div>

                </div>

            </section>


            {loaded && products.length === 0 && (
                <p className="text-center text-muted py-5">
                    <FaBoxOpen className="me-2" />
                    Le catalogue est vide ou le serveur ne répond pas.
                </p>
            )}

        </div>
    );
}

export default Landing;
