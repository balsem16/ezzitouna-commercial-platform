import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FaMinus, FaMoneyBillWave, FaPlus, FaRoute, FaStar, FaTruck } from "react-icons/fa";
import api from "../../api/axios";
import useCustomization from "../../hooks/useCustomization";
import { shippingLabel, shippingSettings } from "../../utils/shipping";
import AiRecommendations from "../../components/ai/AiRecommendations";
import ReviewInsights from "../../components/ai/ReviewInsights";
import FavoriteButton from "../../components/FavoriteButton";
import StockAlertForm from "../../components/StockAlertForm";
import { setPageTitle } from "../../utils/pageTitle";
import { useCart } from "../../context/CartContext";
import {
    apiErrorMessage,
    effectivePrice,
    formatDate,
    formatDT,
    isPromotionActive,
    productImageUrl
} from "../../utils/orders";
import "./ProductDetails.css";


function Stars({ value }) {
    return (
        <span className="stars" aria-label={`${value} sur 5`}>
            {[1, 2, 3, 4, 5].map(i => (
                <FaStar key={i} className={i <= value ? "on" : ""} />
            ))}
        </span>
    );
}


function ProductDetails() {

    const customization = useCustomization();

    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();

    const [product, setProduct] = useState(null);
    const [error, setError] = useState("");
    const [qty, setQty] = useState(1);

    const [reviews, setReviews] = useState([]);
    const [form, setForm] = useState({ clientName: "", rating: 5, comment: "" });
    const [sending, setSending] = useState(false);


    useEffect(() => {

        let alive = true;

        api.get(`/products/${id}`)
            .then(r => {
                if (!alive) return;
                setProduct(r.data);
                setPageTitle(r.data?.name);
                setQty(1);
                setError("");
            })
            .catch(() => alive && setError("Ce produit est introuvable ou n'est plus en vente."));

        api.get(`/reviews/product/${id}`)
            .then(r => alive && setReviews(r.data || []))
            .catch(() => alive && setReviews([]));

        return () => { alive = false; };

    }, [id]);


    if (error) {
        return (
            <div className="ez-page text-center">
                <h1>Produit introuvable</h1>
                <p className="text-muted">{error}</p>
                <Link to="/collection" className="btn btn-success">Retour à la collection</Link>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="ez-page pd-grid">
                <div className="ez-skeleton" style={{ aspectRatio: "4 / 5" }} />
                <div className="ez-skeleton" style={{ height: 420 }} />
            </div>
        );
    }


    const promo = isPromotionActive(product);
    const price = effectivePrice(product);
    const stock = Number(product.quantity) || 0;
    const available = product.available !== false && stock > 0;


    const add = (goToCheckout = false) => {

        if (!addToCart(product, qty)) {
            toast.warning("Il n'y a pas assez de stock pour cette quantité.");
            return;
        }

        if (goToCheckout) {
            navigate("/checkout");
        } else {
            toast.success(qty > 1 ? `${qty} articles ajoutés au panier` : "Ajouté au panier");
            setQty(1);
        }
    };


    const submitReview = async (e) => {

        e.preventDefault();

        if (!form.clientName.trim() || !form.comment.trim()) {
            toast.warning("Indiquez votre nom et votre avis.");
            return;
        }

        try {

            setSending(true);

            await api.post("/reviews", {
                productId: product.id,
                clientName: form.clientName.trim(),
                comment: form.comment.trim(),
                rating: form.rating
            });

            const r = await api.get(`/reviews/product/${id}`);
            setReviews(r.data || []);
            setForm({ clientName: "", rating: 5, comment: "" });
            toast.success("Merci, votre avis est publié.");

        } catch (err) {

            toast.error(apiErrorMessage(err, "Votre avis n'a pas pu être envoyé."));

        } finally {

            setSending(false);
        }
    };


    return (

        <div className="ez-page product-page">

            <nav className="crumbs" aria-label="Fil d'Ariane">
                <Link to="/collection">Collection</Link>
                {product.category && (
                    <>
                        <span aria-hidden="true">/</span>
                        <Link to={`/collection?categorie=${product.category.id}`}>{product.category.name}</Link>
                    </>
                )}
            </nav>

            <div className="pd-grid">

                {/* ---------- IMAGE ---------- */}

                <div className="pd-visual">
                    <div className="pd-arch">
                        <img src={productImageUrl(product.image)} alt={product.name} />
                        {promo && (
                            <span className="pd-promo">-{Math.round(Number(product.promotionPercentage) || 0)} %</span>
                        )}
                    </div>
                </div>

                {/* ---------- ACHAT ---------- */}

                <div className="pd-info">

                    <h1>{product.name}</h1>

                    {product.reference && <p className="pd-ref">Réf. {product.reference}</p>}

                    <div className="pd-price">
                        <strong>{formatDT(price)}</strong>
                        {promo && <del>{formatDT(product.price)}</del>}
                    </div>

                    {promo && product.promotionEndDate && (
                        <p className="pd-promo-end">Prix promotionnel jusqu'au {formatDate(product.promotionEndDate, false)}</p>
                    )}

                    {product.description && <p className="pd-desc">{product.description}</p>}

                    <p className={`pd-stock ${available ? (stock <= 5 ? "low" : "ok") : "out"}`}>
                        {!available
                            ? "Rupture de stock"
                            : stock <= 5
                                ? `Plus que ${stock} en stock`
                                : "En stock"}
                    </p>

                    {!available && <StockAlertForm productId={product.id} />}

                    {available && (

                        <div className="pd-buy">

                            <div className="pd-qty" role="group" aria-label="Quantité">
                                <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Diminuer">
                                    <FaMinus />
                                </button>
                                <span aria-live="polite">{qty}</span>
                                <button onClick={() => setQty(q => Math.min(stock, q + 1))} disabled={qty >= stock} aria-label="Augmenter">
                                    <FaPlus />
                                </button>
                            </div>

                            <button className="btn btn-success pd-add" onClick={() => add(false)}>
                                Ajouter au panier
                            </button>

                            <button className="btn btn-outline-success pd-now" onClick={() => add(true)}>
                                Commander maintenant
                            </button>

                        </div>

                    )}

                    <FavoriteButton product={product} variant="inline" />

                    <ul className="pd-services">
                        <li><FaTruck /> Livraison partout en Tunisie : {shippingLabel(customization)} ({shippingSettings(customization).delay})</li>
                        <li><FaMoneyBillWave /> Paiement en espèces à la livraison</li>
                        <li><FaRoute /> Suivi de commande en ligne</li>
                    </ul>

                </div>

            </div>

            {/* ---------- AVIS ---------- */}

            <section className="pd-reviews">

                <div className="pd-reviews-list">

                    <h2>Avis des clients</h2>

                    <ReviewInsights productId={product.id} refreshKey={reviews.length} />

                    {reviews.length === 0 ? (
                        <p className="text-muted">Aucun avis pour l'instant. Vous avez acheté ce produit ? Donnez le premier avis.</p>
                    ) : reviews.map(r => (
                        <article key={r.id} className="review">
                            <div className="review-head">
                                <strong>{r.clientName}</strong>
                                <Stars value={r.rating} />
                            </div>
                            <p>{r.comment}</p>
                            {r.createdAt && <small>{formatDate(r.createdAt, false)}</small>}
                        </article>
                    ))}

                </div>

                <form className="pd-review-form" onSubmit={submitReview}>

                    <h3>Donner votre avis</h3>

                    <label className="form-label" htmlFor="rv-name">Votre nom</label>
                    <input
                        id="rv-name"
                        className="form-control mb-3"
                        value={form.clientName}
                        onChange={e => setForm({ ...form, clientName: e.target.value })}
                        maxLength={80}
                    />

                    <span className="form-label d-block">Votre note</span>
                    <div className="rating-input mb-3" role="radiogroup" aria-label="Note">
                        {[1, 2, 3, 4, 5].map(n => (
                            <button
                                key={n}
                                type="button"
                                role="radio"
                                aria-checked={form.rating === n}
                                aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                                className={n <= form.rating ? "on" : ""}
                                onClick={() => setForm({ ...form, rating: n })}
                            >
                                <FaStar />
                            </button>
                        ))}
                    </div>

                    <label className="form-label" htmlFor="rv-comment">Votre avis</label>
                    <textarea
                        id="rv-comment"
                        className="form-control mb-3"
                        rows="4"
                        maxLength={1000}
                        placeholder="Qualité, emballage, livraison…"
                        value={form.comment}
                        onChange={e => setForm({ ...form, comment: e.target.value })}
                    />

                    <button className="btn btn-success w-100" disabled={sending}>
                        {sending ? "Envoi…" : "Publier mon avis"}
                    </button>

                </form>

            </section>

            <AiRecommendations
                mode="product"
                productId={product.id}
                title="Souvent achetés avec ce produit"
                subtitle="Sélection calculée à partir des commandes des autres clients."
            />

        </div>
    );
}

export default ProductDetails;
