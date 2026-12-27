import { NavLink, useNavigate } from "react-router-dom";
import {
    FaBoxes,
    FaBrain,
    FaChartPie,
    FaClipboardList,
    FaEnvelope,
    FaBook,
    FaHistory,
    FaMotorcycle,
    FaTicketAlt,
    FaPalette,
    FaShoppingBag,
    FaStar,
    FaSignOutAlt,
    FaTags,
    FaUserShield,
    FaWarehouse,
    FaTruckLoading,
    FaUndoAlt
} from "react-icons/fa";
import AuthService from "../services/AuthService";
import api from "../api/axios";
import useOrderSummary from "../hooks/useOrderSummary";
import Brand from "./Brand";
import "./sidebar.css";


function Sidebar({ open = false, onNavigate }) {

    const navigate = useNavigate();

    const role = AuthService.getRole();
    const email = AuthService.getPayload()?.sub || "";

    const summary = useOrderSummary(AuthService.isAuthenticated());

    const logout = () => {
        AuthService.logout();
        navigate("/login");
    };

    const item = (to, label, icon, badge = 0, badgeTitle = "Commandes sans responsable") => (
        <NavLink
            to={to}
            end
            className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
            onClick={onNavigate}
        >
            <span className="side-icon">{icon}</span>
            <span className="side-label">{label}</span>
            {badge > 0 && (
                <span className="side-badge" title={badgeTitle}>
                    {badge > 99 ? "99+" : badge}
                </span>
            )}
        </NavLink>
    );

    return (

        <aside className={`side ${open ? "open" : ""}`} aria-label="Menu d'administration">

            <div className="side-brand">
                <Brand light to="/dashboard" />
            </div>

            <nav className="side-nav">

                <p className="side-group">Pilotage</p>
                {item("/dashboard", "Tableau de bord", <FaChartPie />)}
                {item("/insights", "AI Insights", <FaBrain />)}

                <p className="side-group">Ventes</p>
                {item("/orders", "Commandes", <FaShoppingBag />, summary.unassigned)}
                {item("/orders/history", "Historique", <FaHistory />)}
                {item("/messages", "Messages", <FaEnvelope />, summary.unreadMessages, "Messages non lus")}
                {item("/retours", "Retours", <FaUndoAlt />)}
                {item("/avis", "Avis clients", <FaStar />)}
                {item("/couriers", "Livreurs", <FaMotorcycle />)}
                {item("/coupons", "Codes promo", <FaTicketAlt />)}

                <p className="side-group">Catalogue</p>
                {item("/products", "Produits", <FaBoxes />)}
                {item("/categories", "Catégories", <FaTags />)}
                {item("/stock", "Stock", <FaWarehouse />)}
                {item("/achats", "Achats", <FaTruckLoading />)}
                {item("/customization", "Personnalisation", <FaPalette />)}

                {role === "SUPER_ADMIN" && (
                    <>
                        <p className="side-group">Super admin</p>
                        {item("/superadmin/users", "Administrateurs", <FaUserShield />)}
                        {item("/audit", "Journal d'activité", <FaClipboardList />)}
                        {item("/superadmin/history", "Historique global", <FaHistory />)}
                        <a
                            className="side-link"
                            href={`${api.defaults.baseURL}/swagger-ui.html`}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <span className="side-icon"><FaBook /></span>
                            <span className="side-label">Documentation API</span>
                        </a>
                    </>
                )}

            </nav>

            <div className="side-user">
                <div className="side-avatar" aria-hidden="true">
                    {(email || "?").charAt(0).toUpperCase()}
                </div>
                <div className="side-user-text">
                    <strong title={email}>{email}</strong>
                    <small>{role === "SUPER_ADMIN" ? "Super administrateur" : "Administrateur"}</small>
                </div>
                <button className="side-logout" onClick={logout} title="Se déconnecter" aria-label="Se déconnecter">
                    <FaSignOutAlt />
                </button>
            </div>

        </aside>
    );
}

export default Sidebar;
