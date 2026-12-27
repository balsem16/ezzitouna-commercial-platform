import { FaHeart, FaRegHeart } from "react-icons/fa";
import { toast } from "react-toastify";
import { toggleFavorite, useFavorites } from "../utils/favorites";
import "./FavoriteButton.css";

/** Cœur « Ajouter aux favoris ». variant : "card" (sur l'image) ou "inline". */
function FavoriteButton({ product, variant = "card" }) {

    const favorites = useFavorites();
    const active = favorites.some(f => String(f.id) === String(product.id));

    const toggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const added = toggleFavorite(product);
        toast.info(added ? "Ajouté à vos favoris" : "Retiré de vos favoris", { autoClose: 1800 });
    };

    return (
        <button
            type="button"
            className={`fav-btn fav-${variant} ${active ? "active" : ""}`}
            onClick={toggle}
            onKeyDown={e => e.stopPropagation()}
            aria-pressed={active}
            aria-label={active ? `Retirer ${product.name} des favoris` : `Ajouter ${product.name} aux favoris`}
            title={active ? "Retirer des favoris" : "Ajouter aux favoris"}
        >
            {active ? <FaHeart /> : <FaRegHeart />}
            {variant === "inline" && <span>{active ? "Dans vos favoris" : "Ajouter aux favoris"}</span>}
        </button>
    );
}

export default FavoriteButton;
