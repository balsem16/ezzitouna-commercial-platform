import { useEffect, useState } from "react";
import { FaMagic } from "react-icons/fa";
import api from "../../api/axios";
import "./ai.css";

/**
 * Résumé IA des avis d'un produit (analyse de sentiment).
 * `refreshKey` permet de recharger après l'ajout d'un avis.
 */
function ReviewInsights({ productId, refreshKey = 0 }) {

    const [data, setData] = useState(null);

    useEffect(() => {

        let cancelled = false;

        api.get(`/ai/reviews/product/${productId}`)
            .then(res => { if (!cancelled) setData(res.data); })
            .catch(() => { if (!cancelled) setData(null); });

        return () => { cancelled = true; };

    }, [productId, refreshKey]);


    if (!data || !data.count) return null;

    const pct = (v) => Math.round(Number(v || 0) * 100);

    const mood =
        data.sentimentScore > 0.15 ? "Les clients sont satisfaits"
            : data.sentimentScore < -0.15 ? "Avis plutôt négatifs"
                : "Avis partagés";

    return (

        <div className="review-insights">

            <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="ai-badge"><FaMagic /> Résumé IA des avis</span>
                <small className="text-muted">{data.count} avis · {Number(data.averageRating).toFixed(1)} ★</small>
            </div>

            <strong className="d-block mb-2">{mood}</strong>

            <div className="sentiment-bar" title="Positif / Neutre / Négatif">
                <span className="pos" style={{ width: `${pct(data.positive)}%` }} />
                <span className="neu" style={{ width: `${pct(data.neutral)}%` }} />
                <span className="neg" style={{ width: `${pct(data.negative)}%` }} />
            </div>

            <div className="sentiment-legend">
                <span><i className="pos" /> {pct(data.positive)} % positifs</span>
                <span><i className="neu" /> {pct(data.neutral)} % neutres</span>
                <span><i className="neg" /> {pct(data.negative)} % négatifs</span>
            </div>

            {data.positiveKeywords?.length > 0 && (
                <div className="keywords">
                    {data.positiveKeywords.map(k => <span key={k} className="kw pos">{k}</span>)}
                    {data.negativeKeywords?.map(k => <span key={k} className="kw neg">{k}</span>)}
                </div>
            )}

        </div>
    );
}

export default ReviewInsights;
