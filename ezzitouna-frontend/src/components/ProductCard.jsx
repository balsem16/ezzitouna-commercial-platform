import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FaCartPlus } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import FavoriteButton from "./FavoriteButton";
import { effectivePrice, formatDT, isPromotionActive, productImageUrl } from "../utils/orders";
import "./ProductCard.css";

/**
 * Carte produit réutilisable (recommandations, tendances...).
 */
function ProductCard({ product, tag }) {

    const navigate = useNavigate();
    const { addToCart } = useCart();

    const promo = isPromotionActive(product);
    const price = effectivePrice(product);
    const outOfStock = product.available === false || Number(product.quantity) <= 0;

    const open = () => {
        navigate(`/product/${product.id}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const add = (e) => {

        e.stopPropagation();

        if (addToCart(product)) {
            toast.success(`${product.name} ajouté au panier`);
        } else {
            toast.warning("Stock insuffisant pour ce produit.");
        }
    };

    return (

        <div
            className="ez-card"
            onClick={open}
            role="link"
            tabIndex={0}
            onKeyDown={e => e.key === "Enter" && open()}
        >

            <div className="ez-card-img">

                <img
                    src={productImageUrl(product.image)}
                    alt={product.name}
                    loading="lazy"
                />

                <FavoriteButton product={product} />

                {promo && (
                    <span className="ez-card-promo">
                        -{Math.round(Number(product.promotionPercentage) || 0)}%
                    </span>
                )}

                {outOfStock
                    ? <span className="ez-card-tag out">Rupture de stock</span>
                    : tag && <span className="ez-card-tag">{tag}</span>}

            </div>

            <div className="ez-card-body">

                {product.category?.name && (
                    <small className="ez-card-category">{product.category.name}</small>
                )}

                <h6 className="ez-card-title" title={product.name}>{product.name}</h6>

                <div className="ez-card-footer">

                    <div className="ez-card-price">
                        <strong>{formatDT(price)}</strong>
                        {promo && <del>{formatDT(product.price)}</del>}
                    </div>

                    <button
                        className="ez-card-add"
                        disabled={outOfStock}
                        title={outOfStock ? "Rupture de stock" : "Ajouter au panier"}
                        aria-label="Ajouter au panier"
                        onClick={add}
                    >
                        <FaCartPlus />
                    </button>

                </div>

            </div>

        </div>
    );
}

export default ProductCard;
