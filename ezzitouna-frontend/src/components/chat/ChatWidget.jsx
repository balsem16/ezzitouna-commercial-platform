import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaComments, FaPaperPlane, FaRobot, FaTimes } from "react-icons/fa";
import api from "../../api/axios";
import { formatDT, productImageUrl } from "../../utils/orders";
import "./ChatWidget.css";

const STORE = "ezzitouna_chat";

const WELCOME = {
    from: "bot",
    text: "Bonjour 👋 Aslema ! Je réponds en français ou en darija : produits, prix, livraison, suivi de commande…",
    suggestions: ["Avez-vous de l'huile d'olive ?", "9adech el livraison ?", "Où est ma commande ?"]
};

const load = () => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(STORE));
        if (saved?.messages?.length) return saved;
    } catch {
        // ignoré
    }
    return { messages: [WELCOME], context: {} };
};

/** Assistant client (bulle en bas à droite). */
function ChatWidget() {

    const [open, setOpen] = useState(false);
    const [state, setState] = useState(load);
    const [input, setInput] = useState("");
    const [typing, setTyping] = useState(false);
    const list = useRef(null);
    const field = useRef(null);

    useEffect(() => {
        try {
            sessionStorage.setItem(STORE, JSON.stringify({ messages: state.messages.slice(-40), context: state.context }));
        } catch {
            // stockage indisponible
        }
    }, [state]);

    useEffect(() => {
        if (list.current) list.current.scrollTop = list.current.scrollHeight;
    }, [state.messages, typing, open]);

    useEffect(() => {
        if (open) field.current?.focus();
        const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
        if (open) document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    const send = async (text) => {
        const message = String(text ?? input).trim();
        if (!message || typing) return;
        setInput("");
        setState(s => ({ ...s, messages: [...s.messages, { from: "me", text: message }] }));
        setTyping(true);
        try {
            const { data } = await api.post("/ai/chat", { message, context: state.context });
            setState(s => ({
                context: data.context || {},
                messages: [...s.messages, {
                    from: "bot",
                    text: data.reply,
                    products: data.products || [],
                    suggestions: data.suggestions || [],
                    action: data.action || null
                }]
            }));
        } catch (err) {
            setState(s => ({
                ...s,
                messages: [...s.messages, {
                    from: "bot",
                    text: err.response?.data?.message || "Je ne suis pas disponible pour le moment. Écrivez-nous depuis la page Contact.",
                    action: { label: "Contact", to: "/contact" }
                }]
            }));
        } finally {
            setTyping(false);
        }
    };

    const reset = () => setState({ messages: [WELCOME], context: {} });

    const last = state.messages[state.messages.length - 1];

    return (
        <>
            {open && (
                <section className="chat-panel" role="dialog" aria-label="Assistant Ezzitouna">
                    <header className="chat-head">
                        <span className="chat-avatar"><FaRobot /></span>
                        <div>
                            <strong>Assistant Ezzitouna</strong>
                            <small>Français · Darija · répond tout de suite</small>
                        </div>
                        <button className="chat-x" onClick={reset} title="Nouvelle conversation" aria-label="Nouvelle conversation">↺</button>
                        <button className="chat-x" onClick={() => setOpen(false)} aria-label="Fermer"><FaTimes /></button>
                    </header>

                    <div className="chat-list" ref={list} aria-live="polite">
                        {state.messages.map((m, i) => (
                            <div key={i} className={`chat-msg ${m.from}`}>
                                <p>{m.text}</p>
                                {m.products?.length > 0 && (
                                    <div className="chat-products">
                                        {m.products.map(p => (
                                            <Link key={p.id} to={`/product/${p.id}`} className="chat-product" onClick={() => setOpen(false)}>
                                                <img src={productImageUrl(p.image)} alt="" />
                                                <span>
                                                    <strong>{p.name}</strong>
                                                    <small>
                                                        {formatDT(p.effectivePrice)}
                                                        {p.inStock ? " · en stock" : " · rupture"}
                                                    </small>
                                                </span>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                                {m.action && (
                                    <Link to={m.action.to} className="chat-action" onClick={() => setOpen(false)}>{m.action.label}</Link>
                                )}
                            </div>
                        ))}
                        {typing && <div className="chat-msg bot typing" aria-label="L'assistant écrit"><span /><span /><span /></div>}
                    </div>

                    {last?.from === "bot" && last.suggestions?.length > 0 && !typing && (
                        <div className="chat-suggest">
                            {last.suggestions.map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}
                        </div>
                    )}

                    <form className="chat-input" onSubmit={e => { e.preventDefault(); send(); }}>
                        <input
                            ref={field}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder="Écrivez votre question…"
                            maxLength={500}
                            aria-label="Votre message"
                        />
                        <button disabled={!input.trim() || typing} aria-label="Envoyer"><FaPaperPlane /></button>
                    </form>
                </section>
            )}

            <button
                className={`chat-fab ${open ? "open" : ""}`}
                onClick={() => setOpen(o => !o)}
                aria-label={open ? "Fermer l'assistant" : "Ouvrir l'assistant"}
                aria-expanded={open}
            >
                {open ? <FaTimes /> : <FaComments />}
            </button>
        </>
    );
}

export default ChatWidget;
