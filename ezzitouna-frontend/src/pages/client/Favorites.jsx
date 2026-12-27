import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FaCartPlus, FaHeart } from "react-icons/fa";
import api from "../../api/axios";
import ProductCard from "../../components/ProductCard";
import { useCart } from "../../context/CartContext";
import { useFavorites } from "../../utils/favorites";
import "./NosOffres.css";
import "./Favorites.css";

/** Produits mis de côté par le client (enregistrés dans ce navigateur). */
function Favorites() {

    const favorites = useFavorites();
    const { addToCart } = useCart();
    const [products, setProducts] = useState(null);

    useEffect(() => {
        let alive = true;
        api.get("/products")
            .then(r => { if (alive) setProducts(Array.isArray(r.data) ? r.data : []); })
            .catch(() => { if (alive) setProducts([]); });
        return () => { alive = false; };
    }, []);

    // Prix et stock à jour ; un produit supprimé disparaît de la liste
    const list = useMemo(() => {
        if (!products) return null;
        const byId = new Map(products.map(p => [String(p.id), p]));
        return favorites.map(f => byId.get(String(f.id))).filter(Boolean);
    }, [products, favorites]);

    const available = (list || []).filter(p => p.available !== false && Number(p.quantity) > 0);

    const addAll = () => {
        const added = available.filter(p => addToCart(p)).length;
        if (added) toast.success(`${added} produit${added > 1 ? "s" : ""} ajouté${added > 1 ? "s" : ""} au panier`);
        else toast.warning("Aucun produit disponible à ajouter.");
    };

    return (
        <div className="ez-page">

            <div className="ez-page-head fav-head">
                <div>
                    <h1>Mes favoris</h1>
                    <p>Les produits que vous avez mis de côté. Ils restent enregistrés sur cet appareil.</p>
                </div>
                {available.length > 0 && (
                    <button className="btn btn-success" onClick={addAll}>
                        <FaCartPlus className="me-2" />Tout ajouter au panier ({available.length})
                    </button>
                )}
            </div>

            {list === null ? (
                <div className="offers-grid">
                    {Array.from({ length: Math.min(4, Math.max(1, favorites.length)) }).map((_, i) => (
                        <div key={i} className="ez-skeleton" style={{ height: 360 }} />
                    ))}
                </div>
            ) : list.length === 0 ? (
                <div className="offers-empty">
                    <FaHeart className="fav-empty-icon" />
                    <h3>Aucun favori pour l'instant</h3>
                    <p>Touchez le cœur sur un produit pour le retrouver ici.</p>
                    <Link to="/collection" className="btn btn-success">Voir la collection</Link>
                </div>
            ) : (
                <div className="offers-grid">
                    {list.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </div>
    );
}

export default Favorites;
