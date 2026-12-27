import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaSearch, FaSlidersH, FaTimes } from "react-icons/fa";
import api from "../../api/axios";
import ProductCard from "../../components/ProductCard";
import { effectivePrice, isPromotionActive } from "../../utils/orders";
import "./Collection.css";

const PAGE_SIZE = 12;

const SORTS = {
    pertinence: "Pertinence",
    "prix-asc": "Prix croissant",
    "prix-desc": "Prix décroissant",
    nom: "Nom (A à Z)",
    nouveautes: "Nouveautés"
};


function Collection() {

    const [params, setParams] = useSearchParams();

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);

    // Les filtres vivent dans l'URL : on peut partager un lien filtré
    const search = params.get("q") || "";
    const category = params.get("categorie") || "";
    const sort = params.get("tri") || "pertinence";
    const inStock = params.get("stock") === "1";
    const promoOnly = params.get("promo") === "1";
    const maxPrice = Number(params.get("max")) || 0;
    const page = Math.max(1, Number(params.get("page")) || 1);

    const setParam = (key, value) => {
        const next = new URLSearchParams(params);
        if (value === "" || value === false || value == null || value === 0) next.delete(key);
        else next.set(key, value === true ? "1" : String(value));
        if (key !== "page") next.delete("page");
        setParams(next, { replace: true });
    };


    useEffect(() => {

        Promise.all([api.get("/products"), api.get("/categories")])
            .then(([p, c]) => {
                setProducts(p.data || []);
                setCategories(c.data || []);
            })
            .catch(() => setError("Le catalogue n'a pas pu être chargé. Vérifiez votre connexion puis rechargez la page."))
            .finally(() => setLoading(false));

    }, []);


    // Recherche intelligente (fautes de frappe, darija, synonymes) : classement du serveur
    const [smart, setSmart] = useState({ q: "", ids: null, didYouMean: null });
    useEffect(() => {
        const q = search.trim();
        if (q.length < 2) return;
        let alive = true;
        const t = setTimeout(() => {
            api.get("/ai/search", { params: { q, limit: 50 } })
                .then(r => {
                    if (!alive) return;
                    setSmart({ q, ids: (r.data?.results || []).map(x => x.id), didYouMean: r.data?.didYouMean || null });
                })
                .catch(() => { if (alive) setSmart({ q, ids: null, didYouMean: null }); });
        }, 250);
        return () => { alive = false; clearTimeout(t); };
    }, [search]);

    const priceCeiling = useMemo(
        () => Math.ceil(Math.max(0, ...products.map(p => Number(p.price) || 0))),
        [products]
    );

    const filtered = useMemo(() => {

        const q = search.trim().toLowerCase();

        // Résultats de la recherche intelligente si disponibles pour cette requête
        const smartIds = smart.q === search.trim() && smart.ids ? smart.ids : null;
        const rank = smartIds ? new Map(smartIds.map((id, i) => [id, i])) : null;

        const list = products.filter(p => {
            if (category && String(p.category?.id) !== category) return false;
            if (inStock && (p.available === false || Number(p.quantity) <= 0)) return false;
            if (promoOnly && !isPromotionActive(p)) return false;
            if (maxPrice && effectivePrice(p) > maxPrice) return false;
            if (q && rank && !rank.has(p.id)) return false;
            if (q && !rank && ![p.name, p.description, p.reference, p.category?.name]
                .some(v => String(v || "").toLowerCase().includes(q))) return false;
            return true;
        });

        const byPrice = (a, b) => effectivePrice(a) - effectivePrice(b);

        switch (sort) {
            case "prix-asc": return list.sort(byPrice);
            case "prix-desc": return list.sort((a, b) => byPrice(b, a));
            case "nom": return list.sort((a, b) => String(a.name).localeCompare(String(b.name), "fr"));
            case "nouveautes": return list.sort((a, b) => b.id - a.id);
            default:
                if (rank) return list.sort((a, b) => rank.get(a.id) - rank.get(b.id));
                // disponibles d'abord
                return list.sort((a, b) =>
                    (Number(b.quantity) > 0) - (Number(a.quantity) > 0));
        }

    }, [products, search, category, sort, inStock, promoOnly, maxPrice, smart]);

    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const activeCount = [category, inStock, promoOnly, maxPrice, search].filter(Boolean).length;
    const currentCategory = categories.find(c => String(c.id) === category);


    return (

        <div className="ez-page collection">

            <div className="collection-head">

                <div className="ez-page-head">
                    <h1>{currentCategory ? currentCategory.name : "Tous nos produits"}</h1>
                    <p>
                        {loading
                            ? "Chargement du catalogue…"
                            : `${filtered.length} produit${filtered.length > 1 ? "s" : ""}${activeCount ? " correspondent à vos filtres" : ""}.`}
                    </p>
                    {smart.didYouMean && smart.q === search.trim() && (
                        <p className="did-you-mean">
                            Résultats pour <strong>{smart.didYouMean}</strong> (recherche intelligente : fautes et darija comprises)
                        </p>
                    )}
                </div>

                <div className="collection-tools">

                    <label className="search-box">
                        <FaSearch aria-hidden="true" />
                        <input
                            type="search"
                            placeholder="Rechercher (ex : zit zitoun, savon…)"
                            value={search}
                            onChange={e => setParam("q", e.target.value)}
                            aria-label="Rechercher un produit"
                        />
                    </label>

                    <select
                        className="form-select"
                        value={sort}
                        onChange={e => setParam("tri", e.target.value === "pertinence" ? "" : e.target.value)}
                        aria-label="Trier"
                    >
                        {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>

                    <button className="btn btn-outline-success filters-toggle" onClick={() => setFiltersOpen(true)}>
                        <FaSlidersH className="me-2" /> Filtres{activeCount ? ` (${activeCount})` : ""}
                    </button>

                </div>

            </div>

            <div className="collection-body">

                {/* ---------- FILTRES ---------- */}

                <aside className={`filters ${filtersOpen ? "open" : ""}`} aria-label="Filtres">

                    <div className="filters-mobile-head">
                        <strong>Filtres</strong>
                        <button onClick={() => setFiltersOpen(false)} aria-label="Fermer les filtres"><FaTimes /></button>
                    </div>

                    <div className="filter-group">
                        <h4>Rayons</h4>
                        <button
                            className={`filter-cat ${!category ? "active" : ""}`}
                            onClick={() => setParam("categorie", "")}
                        >
                            Tous les rayons
                        </button>
                        {categories.map(c => (
                            <button
                                key={c.id}
                                className={`filter-cat ${category === String(c.id) ? "active" : ""}`}
                                onClick={() => setParam("categorie", String(c.id))}
                            >
                                {c.name}
                            </button>
                        ))}
                    </div>

                    {priceCeiling > 0 && (
                        <div className="filter-group">
                            <h4>Prix maximum</h4>
                            <input
                                type="range"
                                className="form-range"
                                min="0"
                                max={priceCeiling}
                                step="1"
                                value={maxPrice || priceCeiling}
                                onChange={e => {
                                    const v = Number(e.target.value);
                                    setParam("max", v >= priceCeiling ? 0 : v);
                                }}
                            />
                            <div className="range-value">
                                {maxPrice ? `Jusqu'à ${maxPrice} DT` : "Tous les prix"}
                            </div>
                        </div>
                    )}

                    <div className="filter-group">
                        <h4>Disponibilité</h4>
                        <label className="form-check">
                            <input
                                type="checkbox"
                                className="form-check-input"
                                checked={inStock}
                                onChange={e => setParam("stock", e.target.checked)}
                            />
                            <span className="form-check-label">En stock uniquement</span>
                        </label>
                        <label className="form-check">
                            <input
                                type="checkbox"
                                className="form-check-input"
                                checked={promoOnly}
                                onChange={e => setParam("promo", e.target.checked)}
                            />
                            <span className="form-check-label">En promotion</span>
                        </label>
                    </div>

                    {activeCount > 0 && (
                        <button
                            className="btn btn-link p-0 text-decoration-none"
                            onClick={() => setParams({}, { replace: true })}
                        >
                            Effacer les filtres
                        </button>
                    )}

                </aside>

                {filtersOpen && <div className="filters-backdrop" onClick={() => setFiltersOpen(false)} />}

                {/* ---------- RÉSULTATS ---------- */}

                <section className="results">

                    {error && <div className="alert alert-danger">{error}</div>}

                    {loading ? (
                        <div className="results-grid">
                            {Array.from({ length: 8 }).map((_, i) => (
                                <div key={i} className="ez-skeleton" style={{ height: 340 }} />
                            ))}
                        </div>
                    ) : visible.length === 0 ? (
                        <div className="empty-results">
                            <h3>Aucun produit ne correspond</h3>
                            <p>Essayez un autre mot, un autre rayon, ou effacez les filtres.</p>
                            <button className="btn btn-success" onClick={() => setParams({}, { replace: true })}>
                                Voir tous les produits
                            </button>
                        </div>
                    ) : (
                        <div className="results-grid">
                            {visible.map(p => <ProductCard key={p.id} product={p} />)}
                        </div>
                    )}

                    {pages > 1 && (
                        <nav className="pager" aria-label="Pages">
                            {Array.from({ length: pages }).map((_, i) => (
                                <button
                                    key={i}
                                    className={page === i + 1 ? "active" : ""}
                                    aria-current={page === i + 1 ? "page" : undefined}
                                    onClick={() => {
                                        setParam("page", i + 1 === 1 ? "" : i + 1);
                                        window.scrollTo({ top: 0, behavior: "smooth" });
                                    }}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </nav>
                    )}

                </section>

            </div>

        </div>
    );
}

export default Collection;
