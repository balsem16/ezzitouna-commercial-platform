import { useEffect, useState } from "react";
import { FaMagic } from "react-icons/fa";
import api from "../../api/axios";
import ProductCard from "../ProductCard";
import "./ai.css";

/**
 * Bloc de recommandations calculées par le backend (module IA).
 *
 * mode = "product" -> GET  /ai/recommendations/product/{productId}
 * mode = "cart"    -> POST /ai/recommendations/cart  { productIds }
 * mode = "trending"-> GET  /ai/trending
 */
function AiRecommendations({
    mode = "trending",
    productId,
    productIds = [],
    limit = 4,
    title = "Recommandé pour vous",
    subtitle,
    className = ""
}) {

    const [items, setItems] = useState(null);

    const idsKey = productIds.join(",");

    useEffect(() => {

        let cancelled = false;

        const request =
            mode === "product"
                ? api.get(`/ai/recommendations/product/${productId}`, { params: { limit } })
                : mode === "cart"
                    ? api.post("/ai/recommendations/cart", { productIds }, { params: { limit } })
                    : api.get("/ai/trending", { params: { limit } });

        request
            .then(res => { if (!cancelled) setItems(Array.isArray(res.data) ? res.data : []); })
            .catch(() => { if (!cancelled) setItems([]); });

        return () => { cancelled = true; };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, productId, idsKey, limit]);


    // Rien à montrer : on n'affiche pas la section
    if (items && items.length === 0) return null;

    return (

        <section className={`ai-reco ${className}`}>

            <div className="ai-reco-head">

                <div>
                    <span className="ai-badge"><FaMagic /> IA</span>
                    <h3>{title}</h3>
                    {subtitle && <p>{subtitle}</p>}
                </div>

            </div>

            <div className="ai-reco-grid">

                {items === null
                    ? Array.from({ length: limit }).map((_, i) => (
                        <div key={i} className="ez-skeleton" style={{ height: 280 }} />
                    ))
                    : items.map(item => (
                        <ProductCard
                            key={item.product.id}
                            product={item.product}
                            tag={item.reason}
                        />
                    ))}

            </div>

        </section>
    );
}

export default AiRecommendations;
