import { useEffect, useState } from "react";
import api from "../api/axios";

const POLL_MS = 30000;


/**
 * Interroge /orders/summary toutes les 30 s :
 * - nombre de commandes non assignées (badge de la sidebar)
 * - nombre de messages de contact non lus
 * (les alertes "nouvelle commande" sont gérées par la cloche de notifications)
 */
export default function useOrderSummary(enabled = true) {

    const [summary, setSummary] = useState({ pending: 0, unassigned: 0, unreadMessages: 0 });

    useEffect(() => {

        if (!enabled) return;

        let stopped = false;

        const load = async () => {

            try {

                const [orders, messages] = await Promise.all([
                    api.get("/orders/summary"),
                    api.get("/contact/unread-count").catch(() => ({ data: { unread: 0 } }))
                ]);

                if (stopped) return;

                setSummary({ ...orders.data, unreadMessages: Number(messages.data?.unread || 0) });

            } catch {
                // silencieux : la page principale affiche déjà les erreurs
            }
        };

        load();

        const timer = setInterval(load, POLL_MS);
        // Rafraîchit tout de suite quand une page change les compteurs
        window.addEventListener("ez:counters", load);

        return () => {
            stopped = true;
            clearInterval(timer);
            window.removeEventListener("ez:counters", load);
        };

    }, [enabled]);

    return summary;
}
