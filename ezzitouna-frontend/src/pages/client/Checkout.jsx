import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaMoneyBillWave, FaLock } from "react-icons/fa";
import { useCart } from "../../context/CartContext";
import api from "../../api/axios";
import clientApi from "../../api/clientApi";
import useCustomization from "../../hooks/useCustomization";
import { shippingFor } from "../../utils/shipping";
import CustomerAuth from "../../services/CustomerAuth";
import {
    apiErrorMessage,
    formatDT,
    isValidTunisianPhone,
    productImageUrl
} from "../../utils/orders";
import "./Checkout.css";


const GOVERNORATS = [
    "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa", "Jendouba",
    "Kairouan", "Kasserine", "Kébili", "Le Kef", "Mahdia", "La Manouba",
    "Médenine", "Monastir", "Nabeul", "Sfax", "Sidi Bouzid", "Siliana",
    "Sousse", "Tataouine", "Tozeur", "Tunis", "Zaghouan"
];

const CUSTOMER_KEY = "ezzitouna_customer";


function Checkout() {

    const customization = useCustomization();

    const navigate = useNavigate();

    const { cart, total, clearCart, syncWithQuote } = useCart();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    // Devis calculé par le serveur (prix promo + stock réels)
    const [quote, setQuote] = useState(null);
    const [quoteError, setQuoteError] = useState("");

    // Code promo : saisi -> appliqué après vérification par le serveur
    const [couponInput, setCouponInput] = useState("");
    const [coupon, setCoupon] = useState("");

    const account = CustomerAuth.getCustomer();

    const [order, setOrder] = useState(() => {

        // Client connecté : ses coordonnées
        if (account) {
            return {
                nom: account.nom || "",
                prenom: account.prenom || "",
                telephone: account.telephone || "",
                email: account.email || "",
                ville: account.ville || "",
                adresseLivraison: account.adresseLivraison || "",
                notes: ""
            };
        }

        // Pré-remplir avec les infos de la dernière commande
        try {
            const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY));
            if (saved) return { notes: "", ...saved };
        } catch {
            // ignore
        }

        return {
            nom: "",
            prenom: "",
            telephone: "",
            email: "",
            ville: "",
            adresseLivraison: "",
            notes: ""
        };
    });

    const items = useMemo(
        () => cart.map(item => ({ productId: item.id, quantity: item.quantity })),
        [cart]
    );

    const itemsKey = JSON.stringify(items);


    // =========================
    // DEVIS SERVEUR
    // =========================

    useEffect(() => {

        if (items.length === 0) return;

        let cancelled = false;

        api.post("/orders/quote", { items, couponCode: coupon || undefined })
            .then(res => {

                if (cancelled) return;

                setQuote(res.data);
                setQuoteError("");
                syncWithQuote(res.data.lines);
            })
            .catch(err => {

                if (!cancelled) {
                    setQuote(null);
                    setQuoteError(apiErrorMessage(err, "Impossible de vérifier les prix."));
                }
            });

        return () => { cancelled = true; };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsKey, coupon]);


    const stockProblems = (quote?.lines || []).filter(
        line => line.quantity > line.stockAvailable
    );

    const subtotal = quote ? quote.subtotal : total;
    const shipping = quote ? quote.shippingFee : shippingFor(total, customization);
    const grandTotal = quote ? quote.total : total + shipping;
    const discount = quote?.couponValid ? quote.discount : 0;


    const handleChange = (e) => {

        const { name, value } = e.target;

        setOrder(prev => ({ ...prev, [name]: value }));

        if (fieldErrors[name]) {
            setFieldErrors(prev => ({ ...prev, [name]: undefined }));
        }
    };


    const validate = () => {

        const errors = {};

        if (!order.nom.trim()) errors.nom = "Nom obligatoire";
        if (!order.prenom.trim()) errors.prenom = "Prénom obligatoire";

        if (!isValidTunisianPhone(order.telephone)) {
            errors.telephone = "8 chiffres (ex : 22 123 456)";
        }

        if (order.email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(order.email.trim())) {
            errors.email = "Email invalide";
        }

        if (!order.ville) errors.ville = "Choisissez un gouvernorat";

        if (order.adresseLivraison.trim().length < 5) {
            errors.adresseLivraison = "Adresse trop courte";
        }

        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };


    const handleSubmit = async (e) => {

        e.preventDefault();

        if (cart.length === 0) {
            setError("Votre panier est vide.");
            return;
        }

        if (!validate()) return;

        if (stockProblems.length > 0) {
            setError("Certains produits n'ont pas assez de stock. Modifiez votre panier.");
            return;
        }

        try {

            setLoading(true);
            setError("");

            const payload = {
                ...order,
                nom: order.nom.trim(),
                prenom: order.prenom.trim(),
                email: order.email.trim(),
                adresseLivraison: order.adresseLivraison.trim(),
                couponCode: quote?.couponValid ? quote.couponCode : undefined,
                items
            };

            // Connecté : la commande est rattachée au compte (visible dans « Mon compte »)
            const { data } = await (account ? clientApi : api).post("/orders", payload);

            // Mémoriser les infos client pour la prochaine fois
            const customer = {
                nom: order.nom,
                prenom: order.prenom,
                telephone: order.telephone,
                email: order.email,
                ville: order.ville,
                adresseLivraison: order.adresseLivraison
            };
            localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));

            const confirmation = {
                reference: data.reference,
                orderNumber: data.id,
                customer: {
                    nom: data.nom,
                    prenom: data.prenom,
                    telephone: data.telephone,
                    email: data.email,
                    ville: data.ville,
                    adresseLivraison: data.adresseLivraison
                },
                products: (data.items || []).map(item => ({
                    id: item.product?.id ?? item.id,
                    name: item.productName || item.product?.name,
                    image: item.product?.image,
                    quantity: item.quantity,
                    price: item.unitPrice
                })),
                subtotal: data.subtotal,
                shipping: data.shippingFee,
                discount: data.discount || 0,
                couponCode: data.couponCode,
                total: data.total
            };

            // Garder la confirmation si la page est rafraîchie
            sessionStorage.setItem("ezzitouna_last_order", JSON.stringify(confirmation));

            clearCart();

            navigate("/thank-you", { state: confirmation });

        } catch (err) {

            setError(apiErrorMessage(err, "Une erreur est survenue lors de la commande."));

        } finally {

            setLoading(false);
        }
    };


    if (cart.length === 0) {

        return (
            <div className="checkout-page">
                <div className="container py-5 text-center">
                    <h2>Votre panier est vide</h2>
                    <Link to="/collection" className="btn btn-success mt-3">
                        Découvrir la collection
                    </Link>
                </div>
            </div>
        );
    }


    const field = (name, label, props = {}) => (

        <div className={props.col || "col-md-6 mb-3"}>

            <label className="form-label" htmlFor={name}>{label}</label>

            <input
                id={name}
                className={`form-control ${fieldErrors[name] ? "is-invalid" : ""}`}
                name={name}
                value={order[name]}
                onChange={handleChange}
                {...props.input}
            />

            {fieldErrors[name] && (
                <div className="invalid-feedback">{fieldErrors[name]}</div>
            )}

        </div>
    );


    return (

        <div className="checkout-page">

            <div className="container py-5">

                <div className="checkout-header">
                    <h1>Finaliser votre commande</h1>
                    <p>Veuillez remplir vos informations de livraison.</p>
                </div>

                <div className="row g-4">

                    {/* FORMULAIRE */}

                    <div className="col-lg-7">

                        <div className="checkout-card">

                            <h3>Informations client</h3>

                            {error && <div className="alert alert-danger">{error}</div>}

                            {account ? (
                                <p className="checkout-account">
                                    Connecté en tant que <strong>{account.prenom} {account.nom}</strong> : la commande apparaîtra dans <Link to="/compte">Mon compte</Link>.
                                </p>
                            ) : (
                                <p className="checkout-account">
                                    Pas besoin de compte pour commander. <Link to="/compte/connexion?next=/checkout">Se connecter</Link> pour retrouver vos commandes.
                                </p>
                            )}

                            <form onSubmit={handleSubmit} noValidate>

                                <div className="row">
                                    {field("nom", "Nom *", { input: { autoComplete: "family-name" } })}
                                    {field("prenom", "Prénom *", { input: { autoComplete: "given-name" } })}
                                </div>

                                <div className="row">
                                    {field("telephone", "Téléphone *", {
                                        input: { type: "tel", placeholder: "22 123 456", autoComplete: "tel" }
                                    })}
                                    {field("email", "Email (optionnel)", {
                                        input: { type: "email", autoComplete: "email" }
                                    })}
                                </div>

                                <div className="mb-3">

                                    <label className="form-label" htmlFor="ville">Gouvernorat *</label>

                                    <select
                                        id="ville"
                                        name="ville"
                                        className={`form-select ${fieldErrors.ville ? "is-invalid" : ""}`}
                                        value={order.ville}
                                        onChange={handleChange}
                                    >
                                        <option value="">-- Choisir --</option>
                                        {GOVERNORATS.map(g => (
                                            <option key={g} value={g}>{g}</option>
                                        ))}
                                    </select>

                                    {fieldErrors.ville && (
                                        <div className="invalid-feedback">{fieldErrors.ville}</div>
                                    )}

                                </div>

                                <div className="mb-3">

                                    <label className="form-label" htmlFor="adresseLivraison">
                                        Adresse de livraison *
                                    </label>

                                    <textarea
                                        id="adresseLivraison"
                                        className={`form-control ${fieldErrors.adresseLivraison ? "is-invalid" : ""}`}
                                        rows="3"
                                        name="adresseLivraison"
                                        placeholder="Rue, numéro, ville, code postal"
                                        value={order.adresseLivraison}
                                        onChange={handleChange}
                                    />

                                    {fieldErrors.adresseLivraison && (
                                        <div className="invalid-feedback">{fieldErrors.adresseLivraison}</div>
                                    )}

                                </div>

                                <div className="mb-3">

                                    <label className="form-label" htmlFor="notes">
                                        Remarque pour la livraison (optionnel)
                                    </label>

                                    <textarea
                                        id="notes"
                                        className="form-control"
                                        rows="2"
                                        name="notes"
                                        maxLength={1000}
                                        placeholder="Ex : appeler avant de livrer"
                                        value={order.notes}
                                        onChange={handleChange}
                                    />

                                </div>

                                <div className="payment-method">
                                    <FaMoneyBillWave />
                                    <div>
                                        <strong>Paiement à la livraison</strong>
                                        <small>Vous payez en espèces à la réception de votre commande.</small>
                                    </div>
                                </div>

                                <button
                                    className="btn btn-success checkout-btn"
                                    disabled={loading || stockProblems.length > 0}
                                >
                                    <FaLock className="me-2" />
                                    {loading ? "Traitement..." : `Confirmer la commande — ${formatDT(grandTotal)}`}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-outline-secondary ms-2"
                                    onClick={() => navigate("/cart")}
                                >
                                    Retour panier
                                </button>

                            </form>

                        </div>

                    </div>

                    {/* RESUME */}

                    <div className="col-lg-5">

                        <div className="checkout-summary">

                            <h3>Votre commande</h3>

                            {quoteError && (
                                <div className="alert alert-warning small">{quoteError}</div>
                            )}

                            {stockProblems.length > 0 && (
                                <div className="alert alert-warning small">
                                    {stockProblems.map(line => (
                                        <div key={line.productId}>
                                            <strong>{line.productName}</strong> :{" "}
                                            {line.stockAvailable <= 0
                                                ? "rupture de stock"
                                                : `seulement ${line.stockAvailable} disponible(s)`}
                                        </div>
                                    ))}
                                    <Link to="/cart">Modifier le panier</Link>
                                </div>
                            )}

                            <div className="products-list">

                                {cart.map(item => (

                                    <div key={item.id} className="checkout-product">

                                        <img src={productImageUrl(item.image)} alt={item.name} />

                                        <div>
                                            <strong>{item.name}</strong>
                                            <p>
                                                {item.quantity} × {formatDT(item.price)}
                                                {item.promotion && (
                                                    <span className="badge bg-danger ms-2">Promo</span>
                                                )}
                                            </p>
                                        </div>

                                        <span>{formatDT(item.price * item.quantity)}</span>

                                    </div>

                                ))}

                            </div>

                            <div className="summary-line">
                                <span>Sous-total</span>
                                <strong>{formatDT(subtotal)}</strong>
                            </div>

                            <form
                                className="coupon-box"
                                onSubmit={e => { e.preventDefault(); setCoupon(couponInput.trim().toUpperCase()); }}
                            >
                                <label htmlFor="coupon" className="visually-hidden">Code promo</label>
                                <input
                                    id="coupon"
                                    className="form-control"
                                    placeholder="Code promo"
                                    value={couponInput}
                                    onChange={e => setCouponInput(e.target.value)}
                                    maxLength={40}
                                    autoComplete="off"
                                />
                                {quote?.couponValid && coupon ? (
                                    <button type="button" className="btn btn-outline-secondary" onClick={() => { setCoupon(""); setCouponInput(""); }}>
                                        Retirer
                                    </button>
                                ) : (
                                    <button className="btn btn-outline-success" disabled={!couponInput.trim()}>Appliquer</button>
                                )}
                            </form>
                            {coupon && quote?.couponMessage && (
                                <p className={`coupon-msg ${quote.couponValid ? "ok" : "bad"}`} role="status">{quote.couponMessage}</p>
                            )}

                            {discount > 0 && (
                                <div className="summary-line discount">
                                    <span>Remise ({quote.couponCode})</span>
                                    <strong>-{formatDT(discount)}</strong>
                                </div>
                            )}

                            <div className="summary-line">
                                <span>Livraison</span>
                                <strong>{shipping === 0 ? "Gratuite" : formatDT(shipping)}</strong>
                            </div>

                            <hr />

                            <div className="summary-total">
                                <span>Total</span>
                                <strong>{formatDT(grandTotal)}</strong>
                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>

    );
}

export default Checkout;
