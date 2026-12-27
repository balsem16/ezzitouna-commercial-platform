import { useNavigate } from "react-router-dom";
import { FaMinus, FaPlus, FaTrashAlt, FaTruck, FaShieldAlt } from "react-icons/fa";
import { useCart } from "../../context/CartContext";
import { formatDT, productImageUrl } from "../../utils/orders";
import useCustomization from "../../hooks/useCustomization";
import { shippingFor, shippingSettings } from "../../utils/shipping";
import AiRecommendations from "../../components/ai/AiRecommendations";
import "./Cart.css";


function Cart() {

    const customization = useCustomization();
    const ship = shippingSettings(customization);

    const navigate = useNavigate();

    const {
        cart,
        removeFromCart,
        updateQuantity,
        clearCart,
        total,
        cartCount,
        maxQuantity
    } = useCart();

    const shipping = shippingFor(total, customization);


    if (cart.length === 0) {

        return (

            <div className="cart-page">
                <div className="container py-5">
                    <div className="empty-cart">

                        <div className="empty-icon">🛒</div>

                        <h3>Votre panier est vide</h3>

                        <p>Découvrez nos produits et ajoutez-les à votre panier.</p>

                        <button
                            className="btn btn-success"
                            onClick={() => navigate("/collection")}
                        >
                            Découvrir la collection
                        </button>

                    </div>
                </div>
            </div>

        );
    }


    return (

        <div className="cart-page">

            <div className="container py-5">

                <div className="cart-header">
                    <h1>Mon panier</h1>
                    <p>
                        {cartCount} article{cartCount > 1 ? "s" : ""} — vérifiez vos produits avant de commander.
                    </p>
                </div>

                <div className="row g-4">

                    {/* PRODUITS */}

                    <div className="col-lg-8">

                        <div className="cart-products">

                            {cart.map(item => {

                                const limit = maxQuantity(item);

                                return (

                                    <div className="cart-item" key={item.id}>

                                        <img
                                            src={productImageUrl(item.image)}
                                            alt={item.name}
                                            onClick={() => navigate(`/product/${item.id}`)}
                                            style={{ cursor: "pointer" }}
                                        />

                                        <div className="cart-info">

                                            <h4>{item.name}</h4>

                                            <p className="mb-1">
                                                Prix unitaire :{" "}
                                                <strong>{formatDT(item.price)}</strong>
                                                {item.promotion && item.originalPrice > item.price && (
                                                    <>
                                                        {" "}
                                                        <del className="text-muted small">
                                                            {formatDT(item.originalPrice)}
                                                        </del>
                                                        <span className="badge bg-danger ms-2">Promo</span>
                                                    </>
                                                )}
                                            </p>

                                            {Number.isFinite(Number(item.quantityInStock)) &&
                                                Number(item.quantityInStock) <= 5 && (
                                                    <small className="text-warning fw-semibold">
                                                        Plus que {item.quantityInStock} en stock
                                                    </small>
                                                )}

                                            <div className="quantity-box">

                                                <button
                                                    aria-label="Diminuer"
                                                    disabled={item.quantity <= 1}
                                                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                                >
                                                    <FaMinus size={11} />
                                                </button>

                                                <span>{item.quantity}</span>

                                                <button
                                                    aria-label="Augmenter"
                                                    disabled={item.quantity >= limit}
                                                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                                >
                                                    <FaPlus size={11} />
                                                </button>

                                            </div>

                                        </div>

                                        <div className="cart-right">

                                            <h5>{formatDT(item.price * item.quantity)}</h5>

                                            <button
                                                className="remove-btn"
                                                onClick={() => removeFromCart(item.id)}
                                            >
                                                <FaTrashAlt className="me-1" />
                                                Supprimer
                                            </button>

                                        </div>

                                    </div>

                                );
                            })}

                            <div className="text-end mt-3">
                                <button
                                    className="btn btn-link text-danger text-decoration-none"
                                    onClick={() => {
                                        if (window.confirm("Vider tout le panier ?")) clearCart();
                                    }}
                                >
                                    Vider le panier
                                </button>
                            </div>

                        </div>

                    </div>

                    {/* RESUME */}

                    <div className="col-lg-4">

                        <div className="cart-summary">

                            <h3>Résumé</h3>

                            <div className="summary-row">
                                <span>Sous-total</span>
                                <strong>{formatDT(total)}</strong>
                            </div>

                            <div className="summary-row">
                                <span>Livraison</span>
                                <strong>{shipping === 0 ? "Gratuite" : formatDT(shipping)}</strong>
                            </div>

                            {ship.threshold > 0 && total < ship.threshold && (
                                <div className="free-ship">
                                    <p>Plus que <strong>{formatDT(ship.threshold - total)}</strong> pour la livraison gratuite</p>
                                    <div><i style={{ width: `${Math.min(100, (total / ship.threshold) * 100)}%` }} /></div>
                                </div>
                            )}

                            <hr />

                            <div className="summary-total">
                                <span>Total</span>
                                <strong>{formatDT(total + shipping)}</strong>
                            </div>

                            <button
                                className="btn btn-success w-100 mt-4"
                                onClick={() => navigate("/checkout")}
                            >
                                Passer la commande
                            </button>

                            <button
                                className="btn btn-outline-secondary w-100 mt-3"
                                onClick={() => navigate("/collection")}
                            >
                                Continuer les achats
                            </button>

                            <div className="cart-trust mt-4">
                                <p><FaTruck className="me-2" />Livraison partout en Tunisie en {ship.delay}</p>
                                <p><FaShieldAlt className="me-2" />Paiement à la livraison</p>
                            </div>

                        </div>

                    </div>

                </div>

                <AiRecommendations
                    mode="cart"
                    productIds={cart.map(item => item.id)}
                    title="Complétez votre commande"
                    subtitle="Produits souvent achetés avec ceux de votre panier."
                />

            </div>

        </div>

    );
}

export default Cart;
