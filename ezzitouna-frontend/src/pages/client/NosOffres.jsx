import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import ProductCard from "../../components/ProductCard";
import "./NosOffres.css";

// "Se termine dans 3 jours" / "Se termine aujourd'hui"
const endsIn = (end) => {

    if (!end) return null;

    const days = Math.ceil((new Date(end) - new Date()) / 86400000);

    if (days <= 0) return "Se termine aujourd'hui";
    if (days === 1) return "Se termine demain";
    return `Se termine dans ${days} jours`;
};

function NosOffres() {

    const [offers, setOffers] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {

        api.get("/products/promotions")
            .then(r => setOffers(r.data || []))
            .catch(() => {
                setOffers([]);
                setError("Les offres n'ont pas pu être chargées. Rechargez la page dans un instant.");
            });

    }, []);

    // Les offres qui se terminent bientôt d'abord
    const sorted = (offers || []).slice().sort((a, b) =>
        new Date(a.promotionEndDate || 0) - new Date(b.promotionEndDate || 0));

    return (

        <div className="ez-page offers-page">

            <div className="ez-page-head">
                <h1>Offres du moment</h1>
                <p>Prix réduits pour une durée limitée, dans la limite du stock disponible.</p>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {offers === null ? (

                <div className="offers-grid">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="ez-skeleton" style={{ height: 360 }} />
                    ))}
                </div>

            ) : sorted.length === 0 ? (

                <div className="offers-empty">
                    <h3>Pas d'offre en cours</h3>
                    <p>Les prochaines promotions apparaîtront ici. En attendant, toute la collection est disponible.</p>
                    <Link to="/collection" className="btn btn-success">Voir la collection</Link>
                </div>

            ) : (

                <div className="offers-grid">
                    {sorted.map(p => (
                        <div key={p.id} className="offer-cell">
                            <ProductCard product={p} />
                            {endsIn(p.promotionEndDate) && (
                                <span className="offer-ends">{endsIn(p.promotionEndDate)}</span>
                            )}
                        </div>
                    ))}
                </div>

            )}

        </div>
    );
}

export default NosOffres;
