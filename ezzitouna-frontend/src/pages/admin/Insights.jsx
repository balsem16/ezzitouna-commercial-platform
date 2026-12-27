import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    FaBoxes,
    FaBrain,
    FaChartLine,
    FaComments,
    FaExclamationTriangle,
    FaRobot,
    FaTags,
    FaShieldAlt,
    FaSyncAlt,
    FaUsers
} from "react-icons/fa";
import api from "../../api/axios";
import { apiErrorMessage, downloadCsv, formatDate, formatDT } from "../../utils/orders";
import { exportReportPdf } from "../../utils/pdf";
import { toast } from "react-toastify";
import "./Insights.css";


const TABS = [
    { key: "forecast", label: "Prévision des ventes", icon: <FaChartLine />, url: "/ai/forecast?days=14" },
    { key: "customers", label: "Segmentation clients", icon: <FaUsers />, url: "/ai/customers" },
    { key: "stock", label: "Stock intelligent", icon: <FaBoxes />, url: "/ai/stock" },
    { key: "reviews", label: "Analyse des avis", icon: <FaComments />, url: "/ai/reviews" },
    { key: "risk", label: "Risque commandes", icon: <FaShieldAlt />, url: "/ai/orders/risk" },
    { key: "pricing", label: "Promotions suggérées", icon: <FaTags />, url: "/ai/pricing" },
    { key: "anomalies", label: "Anomalies", icon: <FaExclamationTriangle />, url: "/ai/anomalies?days=30" },
    { key: "chatbot", label: "Assistant client", icon: <FaRobot />, url: "/ai/chat/stats" }
];

const ACTIONS = {
    PROMOTION: { label: "Lancer une promotion", cls: "warning" },
    STOP_PROMOTION: { label: "Arrêter la promotion", cls: "danger" },
    REORDER: { label: "Réapprovisionner", cls: "success" }
};

const SEGMENT_COLORS = {
    "Champions": "#4F6332",
    "Fidèles": "#7E9150",
    "Nouveaux": "#2E6187",
    "Potentiels": "#B08A26",
    "À risque": "#C2702A",
    "Perdus": "#A9B596"
};

const STOCK_STATUS = {
    RUPTURE: { label: "Rupture", cls: "danger" },
    CRITIQUE: { label: "Critique (< 7 j)", cls: "danger" },
    ATTENTION: { label: "Attention (< 14 j)", cls: "warning" },
    OK: { label: "OK", cls: "success" },
    DORMANT: { label: "Dormant (0 vente)", cls: "secondary" }
};

const pct = (v) => `${Math.round(Number(v || 0) * 100)} %`;


// =========================================================
// GRAPHIQUE PREVISION (SVG)
// =========================================================

function ForecastChart({ history, forecast }) {

    const [hover, setHover] = useState(null);

    const past = history.slice(-45);
    const points = [
        ...past.map(p => ({ ...p, kind: "past" })),
        ...forecast.map(p => ({ ...p, kind: "future" }))
    ];

    if (points.length === 0) return null;

    const W = 760, H = 260, PAD_L = 50, PAD_B = 28, PAD_T = 12;
    const max = Math.max(1, ...points.map(p => Math.max(p.revenue, p.high || 0)));
    const x = (i) => PAD_L + (i / Math.max(1, points.length - 1)) * (W - PAD_L - 10);
    const y = (v) => PAD_T + (1 - v / max) * (H - PAD_T - PAD_B);

    const firstFuture = past.length;

    const pastPath = past.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.revenue)}`).join(" ");
    const fittedPath = past.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.fitted ?? 0)}`).join(" ");

    const futurePts = [
        past.length ? { i: past.length - 1, v: past[past.length - 1].revenue } : null,
        ...forecast.map((p, k) => ({ i: firstFuture + k, v: p.revenue }))
    ].filter(Boolean);

    const futurePath = futurePts.map((p, k) => `${k ? "L" : "M"}${x(p.i)},${y(p.v)}`).join(" ");

    const band = forecast.length
        ? [
            ...forecast.map((p, k) => `${x(firstFuture + k)},${y(p.high)}`),
            ...forecast.map((p, k) => `${x(firstFuture + k)},${y(p.low)}`).reverse()
        ].join(" ")
        : "";

    const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => max * f);
    const point = hover != null ? points[hover] : null;

    return (

        <div className="chart-wrap">

            <div className="chart-legend">
                <span><i className="l-past" /> Ventes réelles</span>
                <span><i className="l-fit" /> Modèle (tendance + saison)</span>
                <span><i className="l-future" /> Prévision</span>
                <span><i className="l-band" /> Intervalle 95 %</span>
            </div>

            <svg viewBox={`0 0 ${W} ${H}`} className="forecast-svg" onMouseLeave={() => setHover(null)}>

                {ticks.map(t => (
                    <g key={t}>
                        <line x1={PAD_L} x2={W - 10} y1={y(t)} y2={y(t)} className="grid" />
                        <text x={PAD_L - 6} y={y(t) + 4} textAnchor="end" className="axis">
                            {Math.round(t)}
                        </text>
                    </g>
                ))}

                {forecast.length > 0 && (
                    <rect
                        x={x(firstFuture) - 4}
                        y={PAD_T}
                        width={W - 10 - x(firstFuture) + 4}
                        height={H - PAD_T - PAD_B}
                        className="future-zone"
                    />
                )}

                {band && <polygon points={band} className="band" />}

                <path d={fittedPath} className="fit" />
                <path d={pastPath} className="past" />
                <path d={futurePath} className="future" />

                {points.map((p, i) => (
                    <g key={p.date} onMouseEnter={() => setHover(i)}>
                        <rect
                            x={x(i) - (W / points.length) / 2}
                            y={PAD_T}
                            width={W / points.length}
                            height={H - PAD_T - PAD_B}
                            fill="transparent"
                        />
                        {hover === i && (
                            <>
                                <line x1={x(i)} x2={x(i)} y1={PAD_T} y2={H - PAD_B} className="cursor" />
                                <circle cx={x(i)} cy={y(p.revenue)} r="5" className={p.kind === "future" ? "dot-future" : "dot-past"} />
                            </>
                        )}
                        {i % 7 === 0 && (
                            <text x={x(i)} y={H - 8} textAnchor="middle" className="axis">
                                {p.date.slice(8, 10)}/{p.date.slice(5, 7)}
                            </text>
                        )}
                    </g>
                ))}

            </svg>

            <div className="chart-tooltip">
                {point ? (
                    <>
                        <strong>{formatDate(point.date, false)}</strong>
                        {point.kind === "future" ? (
                            <span>
                                Prévision : <b>{formatDT(point.revenue)}</b> (entre {formatDT(point.low)} et {formatDT(point.high)}) · ~{point.orders} cmd
                            </span>
                        ) : (
                            <span>Ventes : <b>{formatDT(point.revenue)}</b> · {point.orders} commande(s)</span>
                        )}
                    </>
                ) : (
                    <span className="text-muted">Survolez le graphique pour voir le détail d'un jour.</span>
                )}
            </div>

        </div>
    );
}


// =========================================================
// ONGLETS
// =========================================================

function ForecastTab({ data }) {

    const m = data.metrics || {};
    const weekdays = data.weekdays || [];
    const maxEffect = Math.max(1, ...weekdays.map(w => Math.abs(w.effect)));

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Prévision 7 jours" value={formatDT(m.next7Revenue)} hint={`~${Math.round(m.next7Orders || 0)} commandes`} />
                <Kpi label="Prévision 14 jours" value={formatDT(m.horizonRevenue)} hint="Somme des jours prévus" />
                <Kpi
                    label="Tendance"
                    value={`${m.trendPerDay > 0 ? "+" : ""}${Number(m.trendPerDay || 0).toFixed(2)} DT/j`}
                    hint="Pente de la régression"
                    tone={m.trendPerDay > 0 ? "up" : m.trendPerDay < 0 ? "down" : ""}
                />
                <Kpi
                    label="Précision (backtest)"
                    value={m.accuracy == null ? "—" : pct(m.accuracy)}
                    hint={m.accuracy == null ? "Il faut ≥ 28 jours d'historique" : `Erreur moyenne ${formatDT(m.mae)}/jour`}
                />
            </div>

            <div className="ins-box">
                <h5>Ventes et prévision (14 jours)</h5>
                <ForecastChart history={data.history || []} forecast={data.forecast || []} />
            </div>

            <div className="row g-4 mt-1">

                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5>Ce que dit le modèle</h5>
                        <ul className="insight-list">
                            {(data.insights || []).map(t => <li key={t}>{t}</li>)}
                        </ul>
                    </div>
                </div>

                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5>Effet du jour de la semaine</h5>
                        {weekdays.map(w => (
                            <div key={w.day} className="weekday-row">
                                <span>{w.day}</span>
                                <div className="weekday-track">
                                    <div
                                        className={`weekday-fill ${w.effect >= 0 ? "pos" : "neg"}`}
                                        style={{
                                            width: `${(Math.abs(w.effect) / maxEffect) * 50}%`,
                                            [w.effect >= 0 ? "left" : "right"]: "50%"
                                        }}
                                    />
                                </div>
                                <small>{w.effect > 0 ? "+" : ""}{Number(w.effect).toFixed(1)} DT</small>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

            <ModelNote>
                {data.model}. Les ventes = commandes non annulées. Intervalle de confiance à 95 % = ± 1,96 × écart-type des résidus.
            </ModelNote>
        </>
    );
}


function CustomersTab({ data }) {

    const [filter, setFilter] = useState("TOUS");

    const k = data.kpis || {};
    const segments = data.segments || [];
    const customers = (data.customers || []).filter(c => filter === "TOUS" || c.segment === filter);
    const totalCustomers = segments.reduce((s, x) => s + x.customers, 0) || 1;

    const exportCsv = () => downloadCsv(
        `clients-rfm-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Client", "Téléphone", "Email", "Ville", "Commandes", "Annulées", "Total dépensé", "Panier moyen", "Dernière commande", "Score RFM", "Segment"],
        customers.map(c => [c.name, c.telephone, c.email, c.ville, c.orders, c.cancelled, c.totalSpent, c.averageBasket, c.lastOrder, c.rfm, c.segment])
    );

    const exportPdf = () => exportReportPdf({
        title: "Segmentation des clients (RFM)",
        subtitle: filter === "TOUS" ? "Tous les segments" : `Segment : ${filter}`,
        landscape: true,
        kpis: [
            { label: "Clients", value: String(k.customers ?? 0) },
            { label: "Taux de réachat", value: pct(k.repeatRate) },
            { label: "Valeur client moyenne", value: formatDT(k.averageLifetimeValue) },
            { label: "Part des 20 % meilleurs", value: pct(k.top20RevenueShare) }
        ],
        sections: [
            {
                title: "Segments",
                head: ["Segment", "Clients", "Chiffre d'affaires", "Part du CA", "Action conseillée"],
                body: segments.map(x => [x.segment, String(x.customers), formatDT(x.revenue), pct(x.revenueShare), x.action])
            },
            {
                title: "Clients",
                head: ["Client", "Téléphone", "Ville", "Segment", "Cmd", "Total", "Panier moyen", "Dernière commande", "RFM"],
                body: customers.map(c => [c.name, c.telephone, c.ville || "", c.segment, String(c.orders), formatDT(c.totalSpent), formatDT(c.averageBasket), formatDate(c.lastOrder, false), String(c.rfm)])
            }
        ],
        filename: `clients-rfm-${new Date().toISOString().slice(0, 10)}.pdf`
    });

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Clients" value={k.customers ?? 0} hint="Au moins 1 commande valide" />
                <Kpi label="Taux de réachat" value={pct(k.repeatRate)} hint="Clients avec 2+ commandes" />
                <Kpi label="Valeur client moyenne" value={formatDT(k.averageLifetimeValue)} hint="CA total / clients" />
                <Kpi label="Part des 20 % meilleurs" value={pct(k.top20RevenueShare)} hint="Loi de Pareto" />
            </div>

            <div className="segment-strip">
                {segments.filter(s => s.customers > 0).map(s => (
                    <span
                        key={s.segment}
                        style={{ width: `${(s.customers / totalCustomers) * 100}%`, background: SEGMENT_COLORS[s.segment] }}
                        title={`${s.segment} : ${s.customers}`}
                    />
                ))}
            </div>

            <div className="segment-grid">
                {segments.map(s => (
                    <button
                        key={s.segment}
                        className={`segment-card ${filter === s.segment ? "active" : ""}`}
                        onClick={() => setFilter(filter === s.segment ? "TOUS" : s.segment)}
                        style={{ "--seg": SEGMENT_COLORS[s.segment] }}
                    >
                        <div className="d-flex justify-content-between align-items-center">
                            <strong>{s.segment}</strong>
                            <span className="seg-count">{s.customers}</span>
                        </div>
                        <small className="d-block text-muted">{s.description}</small>
                        <small className="seg-action">→ {s.action}</small>
                        <small className="d-block mt-1">{formatDT(s.revenue)} · {pct(s.revenueShare)} du CA</small>
                    </button>
                ))}
            </div>

            <div className="ins-box">

                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">
                        {filter === "TOUS" ? "Meilleurs clients" : `Segment : ${filter}`}
                        <small className="text-muted ms-2">({customers.length})</small>
                    </h5>
                    <div className="d-flex gap-2">
                        <button className="btn btn-outline-secondary btn-sm" onClick={exportCsv} disabled={!customers.length}>
                            Excel (CSV)
                        </button>
                        <button className="btn btn-outline-secondary btn-sm" onClick={exportPdf} disabled={!customers.length}>
                            PDF
                        </button>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table align-middle ins-table">
                        <thead>
                            <tr>
                                <th>Client</th>
                                <th>Segment</th>
                                <th className="text-center">Cmd</th>
                                <th className="text-end">Total</th>
                                <th className="text-end">Panier moyen</th>
                                <th>Dernière commande</th>
                                <th className="text-center" title="Récence / Fréquence / Montant (1 à 5)">RFM</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.slice(0, 100).map(c => (
                                <tr key={c.telephone + c.name}>
                                    <td>
                                        <strong>{c.name}</strong>
                                        <small className="d-block text-muted">{c.telephone}{c.ville ? ` · ${c.ville}` : ""}</small>
                                    </td>
                                    <td>
                                        <span className="seg-pill" style={{ background: SEGMENT_COLORS[c.segment] }}>{c.segment}</span>
                                    </td>
                                    <td className="text-center">
                                        {c.orders}
                                        {c.cancelled > 0 && <small className="text-danger d-block">{c.cancelled} annulée(s)</small>}
                                    </td>
                                    <td className="text-end fw-semibold text-nowrap">{formatDT(c.totalSpent)}</td>
                                    <td className="text-end text-nowrap">{formatDT(c.averageBasket)}</td>
                                    <td>
                                        {formatDate(c.lastOrder, false)}
                                        <small className="d-block text-muted">il y a {c.recencyDays} j</small>
                                    </td>
                                    <td className="text-center font-monospace">{c.rfm}</td>
                                </tr>
                            ))}
                            {customers.length === 0 && (
                                <tr><td colSpan="7" className="text-center text-muted py-4">Aucun client.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ModelNote>
                {data.model} : chaque client reçoit une note de 1 à 5 en Récence, Fréquence et Montant, puis un segment marketing.
            </ModelNote>
        </>
    );
}


function StockTab({ data }) {

    const [onlyAction, setOnlyAction] = useState(true);

    const k = data.kpis || {};
    const counts = k.statusCounts || {};
    const products = (data.products || []).filter(p =>
        !onlyAction || ["RUPTURE", "CRITIQUE", "ATTENTION"].includes(p.status) || p.suggestedReorder > 0
    );

    const exportPdf = () => exportReportPdf({
        title: "Prévision de rupture de stock",
        subtitle: onlyAction ? "Produits nécessitant une action" : "Tous les produits",
        landscape: true,
        kpis: [
            { label: "En rupture", value: String(counts.RUPTURE ?? 0) },
            { label: "Critiques (< 7 jours)", value: String(counts.CRITIQUE ?? 0) },
            { label: "À réapprovisionner", value: String(k.toReorder ?? 0) },
            { label: "Valeur du stock", value: formatDT(k.stockValue) }
        ],
        sections: [{
            title: "Produits",
            head: ["Produit", "Catégorie", "Statut", "Stock", "Vendus (30 j)", "Vente / jour", "Rupture prévue", "À commander"],
            body: products.map(p => [
                p.name, p.category || "", STOCK_STATUS[p.status]?.label || p.status, String(p.stock), String(p.sold30Days),
                String(p.dailyVelocity), p.status === "RUPTURE" ? "Maintenant" : p.ruptureDate ? formatDate(p.ruptureDate, false) : "-",
                p.suggestedReorder > 0 ? `+${p.suggestedReorder}` : "-"
            ])
        }],
        filename: `stock-previsions-${new Date().toISOString().slice(0, 10)}.pdf`
    });

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="En rupture" value={counts.RUPTURE ?? 0} tone={counts.RUPTURE ? "down" : ""} hint="Stock = 0" />
                <Kpi label="Critiques" value={counts.CRITIQUE ?? 0} tone={counts.CRITIQUE ? "down" : ""} hint="Rupture dans moins de 7 jours" />
                <Kpi label="À réapprovisionner" value={k.toReorder ?? 0} hint="Quantité suggérée > 0" />
                <Kpi label="Stock dormant" value={formatDT(k.dormantValue)} hint={`Valeur du stock total : ${formatDT(k.stockValue)}`} />
            </div>

            <div className="ins-box">

                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                    <h5 className="mb-0">Prévision de rupture</h5>
                    <div className="d-flex gap-3 align-items-center">
                        <div className="form-check form-switch m-0">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="onlyAction"
                                checked={onlyAction}
                                onChange={e => setOnlyAction(e.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="onlyAction">Seulement les actions à faire</label>
                        </div>
                        <button className="btn btn-outline-secondary btn-sm" onClick={exportPdf} disabled={!products.length}>PDF</button>
                        <Link to="/stock" className="btn btn-success btn-sm">Gérer le stock</Link>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table align-middle ins-table">
                        <thead>
                            <tr>
                                <th>Produit</th>
                                <th>Statut</th>
                                <th className="text-center">Stock</th>
                                <th className="text-center">Vendus (30 j)</th>
                                <th className="text-center">Vente / jour</th>
                                <th>Rupture prévue</th>
                                <th className="text-center">À commander</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map(p => (
                                <tr key={p.id}>
                                    <td>
                                        <strong>{p.name}</strong>
                                        {p.category && <small className="d-block text-muted">{p.category}</small>}
                                    </td>
                                    <td>
                                        <span className={`badge bg-${STOCK_STATUS[p.status]?.cls || "secondary"}`}>
                                            {STOCK_STATUS[p.status]?.label || p.status}
                                        </span>
                                    </td>
                                    <td className="text-center fw-semibold">{p.stock}</td>
                                    <td className="text-center">{p.sold30Days}</td>
                                    <td className="text-center">{p.dailyVelocity}</td>
                                    <td>
                                        {p.status === "RUPTURE" ? <span className="text-danger">Maintenant</span>
                                            : p.ruptureDate ? <>{formatDate(p.ruptureDate, false)} <small className="text-muted">({p.daysOfCover} j)</small></>
                                                : <span className="text-muted">—</span>}
                                    </td>
                                    <td className="text-center">
                                        {p.suggestedReorder > 0
                                            ? <span className="reorder">+{p.suggestedReorder}</span>
                                            : <span className="text-muted">—</span>}
                                    </td>
                                </tr>
                            ))}
                            {products.length === 0 && (
                                <tr><td colSpan="7" className="text-center text-muted py-4">Aucune action nécessaire 🎉</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ModelNote>{data.model}. Stock cible = vente/jour × 30 jours × 1,2.</ModelNote>
        </>
    );
}


function ReviewsTab({ data }) {

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Avis analysés" value={data.count ?? 0} hint={`Note moyenne ${Number(data.averageRating || 0).toFixed(1)} ★`} />
                <Kpi label="Positifs" value={pct(data.positive)} tone="up" />
                <Kpi label="Neutres" value={pct(data.neutral)} />
                <Kpi label="Négatifs" value={pct(data.negative)} tone={data.negative > 0.2 ? "down" : ""} />
            </div>

            <div className="row g-4">

                <div className="col-lg-7">
                    <div className="ins-box h-100">
                        <h5>Sentiment par produit <small className="text-muted">(les plus critiqués d'abord)</small></h5>
                        {(data.products || []).length === 0 && <p className="text-muted mb-0">Aucun avis pour l'instant.</p>}
                        {(data.products || []).map(p => (
                            <div key={p.productId} className="sent-row">
                                <div className="d-flex justify-content-between">
                                    <Link to={`/product/${p.productId}`} className="fw-semibold text-decoration-none">{p.productName}</Link>
                                    <small className="text-muted">{p.count} avis · {Number(p.averageRating).toFixed(1)} ★</small>
                                </div>
                                <div className="sentiment-bar mt-1">
                                    <span className="pos" style={{ width: pct(p.positive) }} />
                                    <span className="neu" style={{ width: pct(p.neutral) }} />
                                    <span className="neg" style={{ width: pct(p.negative) }} />
                                </div>
                                {(p.negativeKeywords || []).length > 0 && (
                                    <small className="text-danger">Points négatifs : {p.negativeKeywords.join(", ")}</small>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="col-lg-5">
                    <div className="ins-box h-100">
                        <h5>Avis négatifs récents à traiter</h5>
                        {(data.recentNegative || []).length === 0 && <p className="text-muted mb-0">Aucun avis négatif récent 👍</p>}
                        {(data.recentNegative || []).map(r => (
                            <div key={r.id} className="neg-review">
                                <div className="d-flex justify-content-between">
                                    <strong>{r.clientName}</strong>
                                    <span className="text-warning">{"★".repeat(r.rating || 0)}{"☆".repeat(5 - (r.rating || 0))}</span>
                                </div>
                                <small className="text-muted d-block">{r.productName}</small>
                                <p className="mb-0">« {r.comment} »</p>
                            </div>
                        ))}

                        <h6 className="mt-4">Mots les plus cités</h6>
                        <div className="keywords">
                            {(data.positiveKeywords || []).map(k => <span key={"p" + k} className="kw pos">{k}</span>)}
                            {(data.negativeKeywords || []).map(k => <span key={"n" + k} className="kw neg">{k}</span>)}
                        </div>
                    </div>
                </div>

            </div>

            <ModelNote>
                {data.model}. Score = 60 % texte + 40 % note en étoiles. Fonctionne en français et en darija (ex : « behi barcha », « mouch mezyen »).
            </ModelNote>
        </>
    );
}


function RiskTab({ data }) {

    const scores = Object.values(data.scores || {});
    const high = scores.filter(s => s.level === "ELEVE").length;
    const medium = scores.filter(s => s.level === "MOYEN").length;
    const maxW = Math.max(0.01, ...(data.weights || []).map(w => Math.abs(w.weight)));

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Méthode" value={data.method} hint={`${data.trainingSize} commandes terminées pour apprendre`} small />
                <Kpi label="Taux d'annulation historique" value={pct(data.cancellationRate)} />
                <Kpi label="Commandes à risque élevé" value={high} tone={high ? "down" : ""} hint="Score ≥ 60" />
                <Kpi label="Risque moyen" value={medium} hint="Score entre 30 et 59" />
            </div>

            <div className="row g-4">

                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5>Comment le score est calculé</h5>
                        <p className="text-muted small">
                            Pour chaque commande en cours, le modèle regarde l'historique du client (même téléphone)
                            et la commande elle-même, puis estime la probabilité qu'elle soit annulée ou refusée à la livraison.
                        </p>
                        <ul className="insight-list">
                            <li>Avec au moins 20 commandes terminées (livrées et annulées), une <b>régression logistique</b> est entraînée sur vos données.</li>
                            <li>Sinon, des <b>règles expertes</b> pondérées sont utilisées.</li>
                            <li>Les 3 raisons principales sont affichées dans la page Commandes.</li>
                        </ul>
                        <Link to="/orders" className="btn btn-success btn-sm mt-2">Voir les commandes</Link>
                    </div>
                </div>

                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5>Poids appris par le modèle</h5>
                        {!data.weights ? (
                            <p className="text-muted mb-0">
                                Pas encore assez d'historique pour entraîner le modèle : les règles expertes sont utilisées.
                            </p>
                        ) : data.weights.map(w => (
                            <div key={w.feature} className="weekday-row">
                                <span className="w-feature">{w.feature}</span>
                                <div className="weekday-track">
                                    <div
                                        className={`weekday-fill ${w.weight >= 0 ? "neg" : "pos"}`}
                                        style={{
                                            width: `${(Math.abs(w.weight) / maxW) * 50}%`,
                                            [w.weight >= 0 ? "left" : "right"]: "50%"
                                        }}
                                    />
                                </div>
                                <small>{w.weight > 0 ? "+" : ""}{w.weight}</small>
                            </div>
                        ))}
                        {data.weights && (
                            <small className="text-muted d-block mt-2">Rouge = augmente le risque, vert = le diminue.</small>
                        )}
                    </div>
                </div>

            </div>
        </>
    );
}


// =========================================================
// PETITS COMPOSANTS
// =========================================================

function PricingTab({ data, onChanged }) {

    const [busy, setBusy] = useState(null);
    const list = data.suggestions || [];
    const count = data.count || {};

    const apply = async (p) => {
        const start = new Date();
        const end = new Date(start.getTime() + 14 * 864e5);
        const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
        if (!window.confirm(`Lancer -${p.suggestedDiscount} % sur « ${p.name} » pendant 14 jours (nouveau prix ${formatDT(p.newPrice)}) ?`)) return;
        setBusy(p.id);
        try {
            await api.put(`/products/${p.id}/promotion`, { percentage: p.suggestedDiscount, startDate: iso(start), endDate: iso(end) });
            toast.success("Promotion lancée pour 14 jours");
            onChanged();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Impossible de lancer la promotion"));
        } finally {
            setBusy(null);
        }
    };

    const stop = async (p) => {
        setBusy(p.id);
        try {
            await api.put(`/products/${p.id}/promotion/stop`);
            toast.success("Promotion arrêtée");
            onChanged();
        } catch (err) {
            toast.error(apiErrorMessage(err, "Action impossible"));
        } finally {
            setBusy(null);
        }
    };

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="À promouvoir" value={count.PROMOTION ?? 0} hint="Stock dormant" />
                <Kpi label="Valeur dormante" value={formatDT(data.dormantStockValue)} hint="Stock qui ne tourne pas" />
                <Kpi label="Promos à arrêter" value={count.STOP_PROMOTION ?? 0} tone={count.STOP_PROMOTION ? "down" : ""} hint="Rupture proche" />
                <Kpi label="À réapprovisionner" value={count.REORDER ?? 0} hint="Se vendent vite" />
            </div>

            <div className="ins-box">
                <h5 className="mb-3">Suggestions</h5>
                <div className="table-responsive">
                    <table className="table align-middle ins-table">
                        <thead>
                            <tr>
                                <th>Produit</th>
                                <th>Pourquoi</th>
                                <th className="text-center">Stock</th>
                                <th className="text-center">Vendus (60 j)</th>
                                <th>Suggestion</th>
                                <th>Effet estimé (30 j)</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody>
                            {list.length === 0 && (
                                <tr><td colSpan="7" className="text-center text-muted py-4">Rien à signaler : le stock tourne bien 🎉</td></tr>
                            )}
                            {list.map(p => (
                                <tr key={p.id}>
                                    <td><strong>{p.name}</strong><small className="d-block text-muted">{formatDT(p.price)}</small></td>
                                    <td className="small">{p.reason}</td>
                                    <td className="text-center">{p.stock}</td>
                                    <td className="text-center">{p.soldLast60Days}</td>
                                    <td>
                                        <span className={`badge bg-${ACTIONS[p.action]?.cls}`}>{ACTIONS[p.action]?.label}</span>
                                        {p.action === "PROMOTION" && (
                                            <small className="d-block mt-1">-{p.suggestedDiscount} % → {formatDT(p.newPrice)}</small>
                                        )}
                                    </td>
                                    <td className="small">
                                        {p.action === "PROMOTION"
                                            ? <>≈ {p.expectedSales30Days} ventes · {formatDT(p.expectedRevenue30Days)}</>
                                            : <span className="text-muted">—</span>}
                                    </td>
                                    <td className="text-end text-nowrap">
                                        {p.action === "PROMOTION" && (
                                            <button className="btn btn-sm btn-success" disabled={busy === p.id} onClick={() => apply(p)}>Appliquer</button>
                                        )}
                                        {p.action === "STOP_PROMOTION" && (
                                            <button className="btn btn-sm btn-outline-danger" disabled={busy === p.id} onClick={() => stop(p)}>Arrêter</button>
                                        )}
                                        {p.action === "REORDER" && <Link to="/stock" className="btn btn-sm btn-outline-success">Stock</Link>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <ModelNote>
                {data.model}. Une remise de 10 % est supposée augmenter les ventes d'environ 15 % : estimation prudente, à vérifier avec vos ventes réelles.
            </ModelNote>
        </>
    );
}

function AnomaliesTab({ data }) {

    const list = data.anomalies || [];
    const ref = data.reference || {};

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Commandes analysées" value={data.analysed ?? 0} hint={`${data.days} derniers jours`} />
                <Kpi label="Commandes suspectes" value={list.length} tone={list.length ? "down" : ""} />
                <Kpi label="Risque élevé" value={list.filter(a => a.level === "ELEVE").length} tone={list.some(a => a.level === "ELEVE") ? "down" : ""} />
                <Kpi label="Panier médian" value={formatDT(ref.medianTotal)} hint={`Quantité max médiane : ${ref.medianMaxQuantity ?? 0}`} />
            </div>

            <div className="ins-box">
                <h5 className="mb-3">Commandes à vérifier avant de les préparer</h5>
                {list.length === 0 ? (
                    <p className="text-muted mb-0">Aucune commande inhabituelle sur la période 👍</p>
                ) : (
                    <div className="anomaly-list">
                        {list.map(a => (
                            <article key={a.id} className={`anomaly ${a.level}`}>
                                <div className="anomaly-score">{a.score}</div>
                                <div className="flex-grow-1">
                                    <div className="d-flex flex-wrap gap-2 align-items-baseline">
                                        <strong>{a.reference || `#${a.id}`}</strong>
                                        <span className="text-muted small">{a.client} · {a.telephone} · {a.ville}</span>
                                        <span className="ms-auto fw-semibold">{formatDT(a.total)}</span>
                                    </div>
                                    <ul>{a.reasons.map(r => <li key={r}>{r}</li>)}</ul>
                                    <small className="text-muted">{formatDate(a.dateCommande)} · {a.status}</small>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
            <ModelNote>
                {data.model}. Le z-score robuste compare chaque commande à la commande « typique » (médiane) sans se laisser fausser par les valeurs extrêmes.
            </ModelNote>
        </>
    );
}

function ChatbotTab({ data }) {

    const [evaluation, setEvaluation] = useState(null);
    const intents = Object.entries(data.intents || {}).sort((a, b) => b[1] - a[1]);
    const total = intents.reduce((s, [, n]) => s + n, 0) || 1;

    const evaluate = () => api.get("/ai/chat/evaluate").then(r => setEvaluation(r.data)).catch(() => toast.error("Évaluation impossible"));

    return (
        <>
            <div className="ins-kpis">
                <Kpi label="Questions reçues" value={intents.reduce((s, [, n]) => s + n, 0)} hint="Depuis le démarrage du serveur" />
                <Kpi label="Non comprises" value={(data.unanswered || []).length} tone={(data.unanswered || []).length ? "down" : ""} />
                <Kpi label="Phrases d'exemple" value={data.trainingPhrases ?? 0} hint={`${data.vocabulary ?? 0} mots et motifs connus`} />
                <Kpi label="Exactitude" value={evaluation ? pct(evaluation.accuracy) : "—"} hint={evaluation ? evaluation.method : "Cliquez sur « Évaluer »"} small={!evaluation} />
            </div>

            <div className="row g-3">
                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5 className="mb-3">Ce que demandent les clients</h5>
                        {intents.length === 0 && <p className="text-muted">Aucune question pour l'instant : testez l'assistant depuis le site.</p>}
                        {intents.map(([k, n]) => (
                            <div key={k} className="intent-row">
                                <span>{k}</span>
                                <div><i style={{ width: `${(n / total) * 100}%` }} /></div>
                                <b>{n}</b>
                            </div>
                        ))}
                        <button className="btn btn-sm btn-outline-success mt-3" onClick={evaluate}>Évaluer le modèle</button>
                        {evaluation && (
                            <div className="intent-eval">
                                {Object.entries(evaluation.perIntent || {}).map(([k, v]) => (
                                    <span key={k} className={v >= 0.8 ? "ok" : v >= 0.5 ? "mid" : "low"}>{k} {pct(v)}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div className="col-lg-6">
                    <div className="ins-box h-100">
                        <h5 className="mb-3">Questions non comprises</h5>
                        <p className="small text-muted">À ajouter comme exemples dans <code>ChatbotService.TRAINING</code> pour améliorer l'assistant.</p>
                        {(data.unanswered || []).length === 0 ? (
                            <p className="text-muted mb-0">Aucune 👍</p>
                        ) : (
                            <ul className="unanswered">
                                {data.unanswered.map((u, i) => <li key={i}>« {u.message} » <small>{formatDate(u.at)}</small></li>)}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
            <ModelNote>{data.model}. Réponses en français ou en darija selon la langue du client.</ModelNote>
        </>
    );
}

function Kpi({ label, value, hint, tone = "", small = false }) {
    return (
        <div className={`ins-kpi ${tone}`}>
            <small>{label}</small>
            <h3 className={small ? "small-value" : ""}>{value}</h3>
            {hint && <span>{hint}</span>}
        </div>
    );
}

function ModelNote({ children }) {
    return (
        <p className="model-note">
            <FaBrain className="me-2" />
            {children}
        </p>
    );
}


// =========================================================
// PAGE
// =========================================================

function Insights() {

    const [tab, setTab] = useState("forecast");
    const [cache, setCache] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const current = useMemo(() => TABS.find(t => t.key === tab), [tab]);

    const load = useCallback(async (key, force = false) => {

        const def = TABS.find(t => t.key === key);

        try {

            setLoading(true);
            setError("");

            const { data } = await api.get(def.url);

            setCache(prev => ({ ...prev, [key]: data }));

        } catch (err) {

            setError(apiErrorMessage(err, "Analyse indisponible."));

        } finally {

            setLoading(false);
        }

        return force;

    }, []);

    useEffect(() => {

        if (!cache[tab]) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            load(tab);
        }

    }, [tab, cache, load]);

    const data = cache[tab];

    return (

        <div className="insights-page">

            <div className="ins-header">

                <div>
                    <span className="ai-badge"><FaBrain /> Data Science & IA</span>
                    <p className="mt-2">Analyses calculées en temps réel à partir de vos commandes, produits et avis.</p>
                </div>

                <button
                    className="btn btn-outline-success"
                    disabled={loading}
                    onClick={() => load(tab, true)}
                >
                    <FaSyncAlt className={`me-2 ${loading ? "spin" : ""}`} />
                    Recalculer
                </button>

            </div>

            <div className="ins-tabs">
                {TABS.map(t => (
                    <button
                        key={t.key}
                        className={tab === t.key ? "active" : ""}
                        onClick={() => setTab(t.key)}
                    >
                        {t.icon}
                        <span>{t.label}</span>
                    </button>
                ))}
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {!data ? (

                <div className="ins-loading">
                    <div className="spinner-border text-success" role="status" />
                    <p>Calcul de « {current.label} »…</p>
                </div>

            ) : (

                <div className="ez-fade-up" key={tab}>
                    {tab === "forecast" && <ForecastTab data={data} />}
                    {tab === "customers" && <CustomersTab data={data} />}
                    {tab === "stock" && <StockTab data={data} />}
                    {tab === "reviews" && <ReviewsTab data={data} />}
                    {tab === "risk" && <RiskTab data={data} />}
                    {tab === "pricing" && <PricingTab data={data} onChanged={() => load("pricing", true)} />}
                    {tab === "anomalies" && <AnomaliesTab data={data} />}
                    {tab === "chatbot" && <ChatbotTab data={data} />}
                </div>

            )}

        </div>
    );
}

export default Insights;
