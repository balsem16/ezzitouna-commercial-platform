import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
    FaBell,
    FaBoxOpen,
    FaCheckCircle,
    FaMotorcycle,
    FaEnvelope,
    FaExclamationTriangle,
    FaShoppingBag,
    FaStar,
    FaTimes,
    FaUndoAlt
} from "react-icons/fa";
import api from "../api/axios";
import beep from "../utils/beep";
import { formatDate } from "../utils/orders";
import "./NotificationBell.css";

const POLL_MS = 20000;
const SEEN_KEY = "ezzitouna_notif_seen";

const ICONS = {
    NEW_ORDER: <FaShoppingBag />,
    CLIENT_CANCEL: <FaUndoAlt />,
    LOW_STOCK: <FaBoxOpen />,
    OUT_OF_STOCK: <FaExclamationTriangle />,
    NEW_MESSAGE: <FaEnvelope />,
    NEW_REVIEW: <FaStar />,
    DELIVERED: <FaCheckCircle />,
    DELIVERY_PROBLEM: <FaMotorcycle />
};

const TONES = {
    NEW_ORDER: "ok",
    CLIENT_CANCEL: "warn",
    LOW_STOCK: "warn",
    OUT_OF_STOCK: "danger",
    NEW_MESSAGE: "info",
    NEW_REVIEW: "gold",
    DELIVERED: "ok",
    DELIVERY_PROBLEM: "danger"
};

const readSeen = () => Number(localStorage.getItem(SEEN_KEY) || 0);

/** Notification du navigateur (si l'admin l'a autorisée). */
const desktopNotify = (n) => {
    try {
        if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
            new Notification(n.title, { body: n.message, tag: `ez-${n.id}` });
        }
    } catch {
        // non supporté
    }
};

function NotificationBell() {

    const navigate = useNavigate();
    const box = useRef(null);

    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const [unread, setUnread] = useState(0);
    const [seen, setSeen] = useState(readSeen);
    const [permission, setPermission] = useState(
        "Notification" in window ? Notification.permission : "unsupported"
    );

    const lastLatest = useRef(null);

    const loadList = useCallback(async () => {
        try {
            const { data } = await api.get("/notifications", { params: { limit: 30 } });
            setItems(Array.isArray(data) ? data : []);
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }, []);

    // Vérifie régulièrement s'il y a du nouveau
    useEffect(() => {

        let stopped = false;

        const poll = async () => {
            try {
                const { data } = await api.get("/notifications/summary", {
                    params: { lastSeenId: readSeen() }
                });
                if (stopped) return;

                const latest = Number(data.latestId || 0);
                setUnread(Number(data.unread || 0));

                // Premier passage : on ne fait pas sonner l'historique
                if (lastLatest.current !== null && latest > lastLatest.current) {
                    const list = await loadList();
                    const fresh = list.filter(n => n.id > lastLatest.current);
                    fresh.slice(0, 3).forEach(n => {
                        toast.info(`${n.title} — ${n.message}`, {
                            autoClose: 7000,
                            icon: ICONS[n.type] || <FaBell />,
                            onClick: () => n.link && navigate(n.link)
                        });
                        desktopNotify(n);
                    });
                    if (fresh.length) beep();
                }

                lastLatest.current = latest;
            } catch {
                // silencieux
            }
        };

        poll();
        const timer = setInterval(poll, POLL_MS);

        return () => {
            stopped = true;
            clearInterval(timer);
        };

    }, [loadList, navigate]);

    // Ferme le panneau au clic extérieur / Échap
    useEffect(() => {
        if (!open) return;
        const onClick = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
        const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const toggle = async () => {
        if (open) {
            setOpen(false);
            return;
        }
        setOpen(true);
        const list = await loadList();
        const max = list.reduce((m, n) => Math.max(m, n.id), 0);
        if (max > 0) {
            localStorage.setItem(SEEN_KEY, String(max));
            setUnread(0);
        }
    };

    const markAllRead = () => {
        const max = items.reduce((m, n) => Math.max(m, n.id), readSeen());
        localStorage.setItem(SEEN_KEY, String(max));
        setSeen(max);
        setUnread(0);
    };

    const remove = async (id) => {
        try {
            await api.delete(`/notifications/${id}`);
            setItems(list => list.filter(n => n.id !== id));
        } catch {
            toast.error("Suppression impossible");
        }
    };

    const askPermission = async () => {
        try {
            const result = await Notification.requestPermission();
            setPermission(result);
            if (result === "granted") toast.success("Notifications du navigateur activées");
        } catch {
            // ignoré
        }
    };

    const go = (n) => {
        setOpen(false);
        if (n.link) navigate(n.link);
    };

    return (
        <div className="nbell" ref={box}>

            <button
                className={`nbell-btn ${unread > 0 ? "has" : ""}`}
                onClick={toggle}
                aria-label={unread > 0 ? `${unread} nouvelle(s) notification(s)` : "Notifications"}
                aria-expanded={open}
            >
                <FaBell />
                {unread > 0 && <span className="nbell-count">{unread > 99 ? "99+" : unread}</span>}
            </button>

            {open && (
                <div className="nbell-panel" role="dialog" aria-label="Notifications">

                    <div className="nbell-head">
                        <strong>Notifications</strong>
                        {items.length > 0 && (
                            <button onClick={markAllRead}>Tout marquer comme lu</button>
                        )}
                    </div>

                    {permission === "default" && (
                        <button className="nbell-permission" onClick={askPermission}>
                            Recevoir les alertes même quand l'onglet est en arrière-plan
                        </button>
                    )}

                    <ul className="nbell-list">
                        {items.length === 0 && (
                            <li className="nbell-empty">
                                Rien de nouveau. Les commandes, messages, avis et alertes de stock apparaîtront ici.
                            </li>
                        )}
                        {items.map(n => (
                            <li key={n.id} className={`nbell-item tone-${TONES[n.type] || "info"} ${n.id > seen ? "new" : ""}`}>
                                <button className="nbell-main" onClick={() => go(n)}>
                                    <span className="nbell-icon">{ICONS[n.type] || <FaBell />}</span>
                                    <span className="nbell-text">
                                        <strong>{n.title}</strong>
                                        <span>{n.message}</span>
                                        <small>{formatDate(n.createdAt)}</small>
                                    </span>
                                </button>
                                <button className="nbell-del" onClick={() => remove(n.id)} aria-label="Supprimer">
                                    <FaTimes />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default NotificationBell;
