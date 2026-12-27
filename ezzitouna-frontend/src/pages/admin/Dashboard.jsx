import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    FaBox,
    FaCalendarDay,
    FaChartLine,
    FaClock,
    FaExclamationTriangle,
    FaFilePdf,
    FaMoneyBillWave,
    FaShoppingBasket,
    FaSyncAlt,
    FaTimesCircle,
    FaUserFriends,
    FaUserSlash
} from "react-icons/fa";
import api from "../../api/axios";
import {
    apiErrorMessage,
    formatDate,
    formatDT,
    ORDER_STATUSES,
    statusLabel
} from "../../utils/orders";
import "./Dashboard.css";
import { exportReportPdf } from "../../utils/pdf";


const STATUS_COLORS = {
    EN_ATTENTE: "#D9B24C",
    EN_PREPARATION: "#2E6187",
    EXPEDIEE: "#6FA3C7",
    LIVREE: "#4F6332",
    ANNULEE: "#A8402F"
};

const EMPTY = {
    products: 0,
    categories: 0,
    orders: 0,
    pendingOrders: 0,
    unassignedOrders: 0,
    revenue: 0,
    revenueThisMonth: 0,
    averageOrderValue: 0,
    ordersToday: 0,
    ordersThisMonth: 0,
    cancellationRate: 0,
    customers: 0,
    ordersByStatus: {},
    salesLast30Days: [],
    bestSellingProducts: [],
    lowStockProducts: [],
    recentOrders: []
};


// =========================================================
// GRAPHIQUE DES VENTES (SVG, sans librairie)
// =========================================================

function SalesChart({ data }) {

    const [hover, setHover] = useState(null);

    const max = Math.max(1, ...data.map(d => d.amount));

    const W = 720;
    const H = 220;
    const PAD_BOTTOM = 24;
    const barWidth = W / Math.max(1, data.length);

    const totalAmount = data.reduce((s, d) => s + d.amount, 0);
    const totalOrders = data.reduce((s, d) => s + d.orders, 0);

    const point = hover != null ? data[hover] : null;

    return (

        <div>

            <div className="chart-summary">
                {point ? (
                    <>
                        <strong>{formatDate(point.date, false)}</strong>
                        <span>{point.orders} commande(s) · {formatDT(point.amount)}</span>
                    </>
                ) : (
                    <>
                        <strong>30 derniers jours</strong>
                        <span>{totalOrders} commande(s) · {formatDT(totalAmount)}</span>
                    </>
                )}
            </div>

            <svg
                viewBox={`0 0 ${W} ${H}`}
                className="sales-chart"
                role="img"
                aria-label="Ventes des 30 derniers jours"
                onMouseLeave={() => setHover(null)}
            >

                {[0.25, 0.5, 0.75, 1].map(f => (
                    <line
                        key={f}
                        x1="0"
                        x2={W}
                        y1={(H - PAD_BOTTOM) * (1 - f)}
                        y2={(H - PAD_BOTTOM) * (1 - f)}
                        className="grid-line"
                    />
                ))}

                {data.map((d, i) => {

                    const h = (d.amount / max) * (H - PAD_BOTTOM - 8);
                    const x = i * barWidth + barWidth * 0.18;
                    const w = barWidth * 0.64;

                    return (

                        <g key={d.date} onMouseEnter={() => setHover(i)}>

                            <rect
                                x={i * barWidth}
                                y="0"
                                width={barWidth}
                                height={H - PAD_BOTTOM}
                                fill="transparent"
                            />

                            <rect
                                x={x}
                                y={H - PAD_BOTTOM - h}
                                width={w}
                                height={Math.max(h, d.amount > 0 ? 2 : 0)}
                                rx="3"
                                className={`bar ${hover === i ? "active" : ""}`}
                            />

                            {i % 5 === 4 && (
                                <text
                                    x={i * barWidth + barWidth / 2}
                                    y={H - 6}
                                    textAnchor="middle"
                                    className="axis-label"
                                >
                                    {d.date.slice(8, 10)}/{d.date.slice(5, 7)}
                                </text>
                            )}

                        </g>
                    );
                })}

            </svg>

        </div>
    );
}


// =========================================================
// PAGE
// =========================================================

function Dashboard() {

    const [stats, setStats] = useState(EMPTY);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    const loadDashboard = useCallback(async () => {

        try {

            const { data } = await api.get("/dashboard/stats");

            setStats({ ...EMPTY, ...data });
            setError("");

        } catch (err) {

            setError(apiErrorMessage(err, "Impossible de charger le tableau de bord."));

        } finally {

            setLoading(false);
        }

    }, []);


    useEffect(() => {

        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadDashboard();

    }, [loadDashboard]);


    const statusTotal = useMemo(
        () => Object.values(stats.ordersByStatus || {}).reduce((a, b) => a + Number(b), 0),
        [stats.ordersByStatus]
    );


    const cards = [
        {
            title: "Chiffre d'affaires",
            value: formatDT(stats.revenue),
            hint: "Commandes livrées",
            icon: <FaMoneyBillWave />,
            color: "green"
        },
        {
            title: "CA ce mois",
            value: formatDT(stats.revenueThisMonth),
            hint: `${stats.ordersThisMonth} commande(s) ce mois`,
            icon: <FaChartLine />,
            color: "teal"
        },
        {
            title: "Commandes aujourd'hui",
            value: stats.ordersToday,
            hint: `${stats.orders} au total`,
            icon: <FaCalendarDay />,
            color: "blue"
        },
        {
            title: "En attente",
            value: stats.pendingOrders,
            hint: "À confirmer",
            icon: <FaClock />,
            color: "orange",
            link: "/orders"
        },
        {
            title: "Non assignées",
            value: stats.unassignedOrders,
            hint: "Aucun admin responsable",
            icon: <FaUserSlash />,
            color: stats.unassignedOrders > 0 ? "red" : "gray",
            link: "/orders"
        },
        {
            title: "Panier moyen",
            value: formatDT(stats.averageOrderValue),
            hint: "Par commande livrée",
            icon: <FaShoppingBasket />,
            color: "purple"
        },
        {
            title: "Clients",
            value: stats.customers,
            hint: "Numéros de téléphone uniques",
            icon: <FaUserFriends />,
            color: "blue"
        },
        {
            title: "Taux d'annulation",
            value: `${stats.cancellationRate} %`,
            hint: "Sur les commandes terminées",
            icon: <FaTimesCircle />,
            color: stats.cancellationRate > 20 ? "red" : "gray"
        }
    ];


    const exportPdf = () => exportReportPdf({
        title: "Rapport d'activité",
        subtitle: "Vue d'ensemble de la boutique",
        kpis: cards.map(c => ({ label: c.title, value: String(c.value ?? "") })),
        sections: [
            {
                title: "Commandes par statut",
                head: ["Statut", "Commandes"],
                body: Object.entries(stats.ordersByStatus || {}).map(([st, n]) => [statusLabel(st), String(n)])
            },
            {
                title: "Ventes des 30 derniers jours",
                head: ["Jour", "Commandes", "Montant"],
                body: (stats.salesLast30Days || []).filter(d => d.orders > 0).map(d => [formatDate(d.date, false), String(d.orders), formatDT(d.amount)])
            },
            {
                title: "Produits les plus vendus",
                head: ["Produit", "Quantité vendue", "Montant"],
                body: (stats.bestSellingProducts || []).map(p => [p.name, String(p.quantity), formatDT(p.amount)])
            },
            {
                title: "Stock faible",
                head: ["Produit", "Stock"],
                body: (stats.lowStockProducts || []).map(p => [p.name, Number(p.quantity) === 0 ? "Rupture" : String(p.quantity)])
            },
            {
                title: "Dernières commandes",
                head: ["Référence", "Client", "Date", "Total", "Statut"],
                body: (stats.recentOrders || []).map(o => [o.reference || `#${o.id}`, o.client || "", formatDate(o.dateCommande), formatDT(o.total), statusLabel(o.status)])
            }
        ],
        filename: `rapport-activite-${new Date().toISOString().slice(0, 10)}.pdf`
    });

    return (

        <div className="dashboard">

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">

                <p className="text-muted mb-0">
                    Vue d'ensemble de l'activité de la boutique.
                </p>

                <div className="d-flex gap-2">
                    <button
                        className="btn btn-outline-success"
                        onClick={exportPdf}
                        disabled={loading}
                    >
                        <FaFilePdf className="me-2" />
                        Rapport PDF
                    </button>
                    <button
                        className="btn btn-outline-success"
                        onClick={() => { setLoading(true); loadDashboard(); }}
                        disabled={loading}
                    >
                        <FaSyncAlt className="me-2" />
                        Actualiser
                    </button>
                </div>

            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {/* KPI */}

            <div className="kpi-grid">

                {cards.map(card => {

                    const content = (
                        <div className={`kpi-card ${card.color}`}>
                            <div className="kpi-icon">{card.icon}</div>
                            <div className="kpi-text">
                                <small>{card.title}</small>
                                <h3>{loading ? "…" : card.value}</h3>
                                <span>{card.hint}</span>
                            </div>
                        </div>
                    );

                    return card.link
                        ? <Link key={card.title} to={card.link} className="text-decoration-none">{content}</Link>
                        : <div key={card.title}>{content}</div>;
                })}

            </div>

            <div className="row g-4 mt-1">

                {/* VENTES */}

                <div className="col-xl-8">
                    <div className="dashboard-box h-100">
                        <h4>Ventes (hors annulations)</h4>
                        <SalesChart data={stats.salesLast30Days || []} />
                    </div>
                </div>

                {/* STATUTS */}

                <div className="col-xl-4">
                    <div className="dashboard-box h-100">

                        <h4>Commandes par statut</h4>

                        {ORDER_STATUSES.map(status => {

                            const count = Number(stats.ordersByStatus?.[status] || 0);
                            const pct = statusTotal ? Math.round((count / statusTotal) * 100) : 0;

                            return (

                                <div key={status} className="status-row">

                                    <div className="d-flex justify-content-between">
                                        <span>{statusLabel(status)}</span>
                                        <strong>{count} <small className="text-muted">({pct} %)</small></strong>
                                    </div>

                                    <div className="status-track">
                                        <div
                                            className="status-fill"
                                            style={{ width: `${pct}%`, background: STATUS_COLORS[status] }}
                                        />
                                    </div>

                                </div>
                            );
                        })}

                    </div>
                </div>

                {/* DERNIERES COMMANDES */}

                <div className="col-xl-8">
                    <div className="dashboard-box h-100">

                        <div className="d-flex justify-content-between align-items-center">
                            <h4>Dernières commandes</h4>
                            <Link to="/orders" className="small">Voir tout →</Link>
                        </div>

                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th>Référence</th>
                                        <th>Client</th>
                                        <th>Date</th>
                                        <th className="text-end">Total</th>
                                        <th>Statut</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(stats.recentOrders || []).length === 0 ? (
                                        <tr><td colSpan="5" className="text-muted text-center">Aucune commande.</td></tr>
                                    ) : stats.recentOrders.map(order => (
                                        <tr key={order.id}>
                                            <td className="font-monospace small">{order.reference || `#${order.id}`}</td>
                                            <td>
                                                {order.client}
                                                {order.ville && <small className="d-block text-muted">{order.ville}</small>}
                                            </td>
                                            <td className="small">{formatDate(order.dateCommande)}</td>
                                            <td className="text-end fw-semibold text-nowrap">{formatDT(order.total)}</td>
                                            <td>
                                                <span
                                                    className="status-dot"
                                                    style={{ background: STATUS_COLORS[order.status] }}
                                                />
                                                {statusLabel(order.status)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                    </div>
                </div>

                {/* MEILLEURES VENTES */}

                <div className="col-xl-4">
                    <div className="dashboard-box h-100">

                        <h4>Meilleures ventes</h4>

                        {(stats.bestSellingProducts || []).length === 0 ? (
                            <p className="text-muted mb-0">Pas encore de ventes.</p>
                        ) : stats.bestSellingProducts.map((product, index) => (

                            <div key={product.id ?? index} className="best-row">
                                <span className="rank">{index + 1}</span>
                                <div className="flex-grow-1">
                                    <strong>{product.name}</strong>
                                    <small className="d-block text-muted">{formatDT(product.amount)}</small>
                                </div>
                                <span className="badge bg-success">{product.quantity} vendus</span>
                            </div>

                        ))}

                    </div>
                </div>

                {/* STOCK FAIBLE */}

                <div className="col-12">
                    <div className="dashboard-box">

                        <div className="d-flex justify-content-between align-items-center">
                            <h4 className="text-danger">
                                <FaExclamationTriangle className="me-2" />
                                Stock faible (≤ 5)
                            </h4>
                            <Link to="/stock" className="small">Gérer le stock →</Link>
                        </div>

                        {(stats.lowStockProducts || []).length === 0 ? (
                            <p className="text-muted mb-0">Tous les produits ont un stock suffisant.</p>
                        ) : (
                            <div className="low-stock-grid">
                                {stats.lowStockProducts.map((product, index) => (
                                    <div key={product.id ?? index} className="low-stock-item">
                                        <FaBox />
                                        <span className="flex-grow-1">{product.name}</span>
                                        <span className={`badge ${Number(product.quantity) === 0 ? "bg-danger" : "bg-warning text-dark"}`}>
                                            {Number(product.quantity) === 0 ? "Rupture" : product.quantity}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>
                </div>

            </div>

        </div>

    );
}

export default Dashboard;
