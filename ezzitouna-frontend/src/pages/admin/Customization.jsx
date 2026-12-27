import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
    FaCheck,
    FaCloudUploadAlt,
    FaFacebookF,
    FaImage,
    FaInstagram,
    FaLinkedinIn,
    FaMapMarkedAlt,
    FaPalette,
    FaPhoneAlt,
    FaTruck,
    FaTrashAlt,
    FaUndo,
    FaYoutube
} from "react-icons/fa";
import api from "../../api/axios";
import { OliveLeaf } from "../../components/Brand";
import { previewCustomization, refreshCustomization } from "../../hooks/useCustomization";
import { DEFAULT_COLOR, isValidHex } from "../../utils/theme";
import "./Customization.css";

const FIELDS = [
    "logo", "banner", "primaryColor", "footer", "facebook", "instagram", "linkedin",
    "youtube", "whatsapp", "address", "phone", "email", "googleMap",
    "shippingFee", "freeShippingThreshold", "deliveryDelay"
];

const EMPTY = Object.fromEntries(FIELDS.map(f => [f, ""]));

const PRESETS = [
    { name: "Olivier", hex: "#4F6332" },
    { name: "Cèdre", hex: "#2F5D46" },
    { name: "Bleu Sidi Bou Saïd", hex: "#2E6187" },
    { name: "Terre de Nabeul", hex: "#8A4B2A" },
    { name: "Datte", hex: "#6B4A2B" },
    { name: "Grenade", hex: "#8C2F39" },
    { name: "Nuit", hex: "#2D3142" },
    { name: "Safran", hex: "#9A6A12" }
];

const imageUrl = (name) => (name ? `${api.defaults.baseURL}/customization/images/${name}` : null);

const MAX_MB = 5;

/** Zone d'envoi d'image (cliquer ou glisser-déposer). */
function ImageDrop({ label, hint, current, file, onFile, onClear, wide }) {

    const input = useRef(null);
    const [over, setOver] = useState(false);

    const preview = useMemo(() => (file ? URL.createObjectURL(file) : imageUrl(current)), [file, current]);

    useEffect(() => () => { if (file && preview) URL.revokeObjectURL(preview); }, [file, preview]);

    const pick = (f) => {
        if (!f) return;
        if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) {
            toast.error("Choisissez une image PNG, JPG, WEBP ou GIF.");
            return;
        }
        if (f.size > MAX_MB * 1024 * 1024) {
            toast.error(`Image trop lourde (${MAX_MB} Mo maximum).`);
            return;
        }
        onFile(f);
    };

    return (
        <div className="cz-drop-wrap">
            <span className="form-label">{label}</span>
            <div
                className={`cz-drop ${wide ? "wide" : ""} ${over ? "over" : ""}`}
                onClick={() => input.current?.click()}
                onKeyDown={e => (e.key === "Enter" || e.key === " ") && input.current?.click()}
                onDragOver={e => { e.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={e => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
                role="button"
                tabIndex={0}
                aria-label={`${label} : choisir une image`}
            >
                {preview ? (
                    <img src={preview} alt="" />
                ) : (
                    <span className="cz-drop-empty">
                        <FaCloudUploadAlt />
                        <span>Cliquez ou déposez une image</span>
                    </span>
                )}
                {file && <span className="cz-drop-new">Nouvelle image</span>}
            </div>
            <div className="cz-drop-foot">
                <small>{hint}</small>
                {(preview) && (
                    <button type="button" className="cz-link" onClick={onClear}>
                        <FaTrashAlt className="me-1" /> Retirer
                    </button>
                )}
            </div>
            <input
                ref={input}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                hidden
                onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }}
            />
        </div>
    );
}

function Customization() {

    const [form, setForm] = useState(EMPTY);
    const [saved, setSaved] = useState(EMPTY);
    const [logoFile, setLogoFile] = useState(null);
    const [bannerFile, setBannerFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        api.get("/customization")
            .then(({ data }) => {
                const clean = Object.fromEntries(FIELDS.map(f => [f, data?.[f] ?? ""]));
                setForm(clean);
                setSaved(clean);
            })
            .catch(() => toast.error("Impossible de charger la personnalisation"))
            .finally(() => setLoading(false));
    }, []);

    // Quitter la page sans enregistrer : on remet la couleur enregistrée
    useEffect(() => () => { refreshCustomization(); }, []);

    const dirty = logoFile || bannerFile || FIELDS.some(f => form[f] !== saved[f]);

    const set = (k) => (e) => {
        const v = e.target.value;
        setForm(f => ({ ...f, [k]: v }));
        setErrors(er => ({ ...er, [k]: undefined }));
    };

    const setColor = (hex) => {
        setForm(f => ({ ...f, primaryColor: hex }));
        setErrors(er => ({ ...er, primaryColor: undefined }));
        if (isValidHex(hex)) previewCustomization({ primaryColor: hex });
    };

    const validate = () => {
        const er = {};
        if (form.primaryColor && !isValidHex(form.primaryColor)) er.primaryColor = "Format #RRGGBB, ex. #4F6332.";
        if (form.email && !/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(form.email.trim())) er.email = "Adresse email invalide.";
        const phone = form.phone.replace(/[\s.\-()]/g, "");
        if (form.phone && !/^(\+216|00216)?\d{8}$/.test(phone)) er.phone = "8 chiffres, ex. +216 98 193 223.";
        const wa = form.whatsapp.trim();
        if (wa && !wa.startsWith("http") && !/^(\+216|00216)?\d{8}$/.test(wa.replace(/[\s.\-()]/g, ""))) {
            er.whatsapp = "Numéro à 8 chiffres ou lien wa.me.";
        }
        const fee = String(form.shippingFee ?? "").replace(",", ".");
        if (fee !== "" && (isNaN(Number(fee)) || Number(fee) < 0 || Number(fee) > 200)) er.shippingFee = "Montant entre 0 et 200 DT.";
        const free = String(form.freeShippingThreshold ?? "").replace(",", ".");
        if (free !== "" && (isNaN(Number(free)) || Number(free) < 0)) er.freeShippingThreshold = "Montant positif (0 = jamais gratuite).";
        if (form.googleMap && !/google\.com\/maps\/embed|maps\.google\.com/.test(form.googleMap)) {
            er.googleMap = "Dans Google Maps : Partager → Intégrer une carte → copier le code.";
        }
        setErrors(er);
        return Object.keys(er).length === 0;
    };

    const upload = async (url, file) => {
        const data = new FormData();
        data.append("file", file);
        const res = await api.post(url, data, { headers: { "Content-Type": "multipart/form-data" } });
        return res.data;
    };

    const save = async () => {
        if (!validate()) {
            toast.error("Corrigez les champs signalés.");
            return;
        }
        setSaving(true);
        try {
            const logo = logoFile ? await upload("/customization/upload-logo", logoFile) : form.logo;
            const banner = bannerFile ? await upload("/customization/upload-banner", bannerFile) : form.banner;

            const num = (v) => (v === "" || v === null ? null : Number(String(v).replace(",", ".")));
            const { data } = await api.put("/customization", {
                ...form,
                logo,
                banner,
                shippingFee: num(form.shippingFee),
                freeShippingThreshold: num(form.freeShippingThreshold)
            });

            const clean = Object.fromEntries(FIELDS.map(f => [f, data?.[f] ?? ""]));
            setForm(clean);
            setSaved(clean);
            setLogoFile(null);
            setBannerFile(null);
            await refreshCustomization();
            toast.success("Personnalisation enregistrée : le site est à jour");
        } catch (err) {
            toast.error(err.response?.data?.message || "Enregistrement impossible");
        } finally {
            setSaving(false);
        }
    };

    const reset = () => {
        setForm(saved);
        setLogoFile(null);
        setBannerFile(null);
        setErrors({});
        previewCustomization({ primaryColor: saved.primaryColor });
    };

    const color = isValidHex(form.primaryColor) ? form.primaryColor : DEFAULT_COLOR;

    const logoPreview = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : imageUrl(form.logo)), [logoFile, form.logo]);
    const bannerPreview = useMemo(() => (bannerFile ? URL.createObjectURL(bannerFile) : imageUrl(form.banner)), [bannerFile, form.banner]);

    const err = (k) => errors[k] && <div className="invalid-feedback d-block">{errors[k]}</div>;
    const cls = (k) => `form-control ${errors[k] ? "is-invalid" : ""}`;

    if (loading) {
        return <div className="ez-skeleton" style={{ height: 420 }} />;
    }

    return (
        <div className="adm cz">

            <div className="adm-head">
                <div>
                    <h1>Personnalisation du site</h1>
                    <p>Logo, image d'accueil, couleur, coordonnées et réseaux : chaque changement s'applique à tout le site dès l'enregistrement.</p>
                </div>
            </div>

            <div className="cz-grid">

                <div className="cz-forms">

                    {/* ---------- Identité ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2><FaImage className="me-2" />Identité visuelle</h2>
                        <div className="cz-images">
                            <ImageDrop
                                label="Logo"
                                hint="PNG transparent conseillé, carré ou horizontal."
                                current={form.logo}
                                file={logoFile}
                                onFile={setLogoFile}
                                onClear={() => { setLogoFile(null); setForm(f => ({ ...f, logo: "" })); }}
                            />
                            <ImageDrop
                                wide
                                label="Image d'accueil (bannière)"
                                hint="Affichée dans l'arche de la page d'accueil. 1200 × 1400 px environ."
                                current={form.banner}
                                file={bannerFile}
                                onFile={setBannerFile}
                                onClear={() => { setBannerFile(null); setForm(f => ({ ...f, banner: "" })); }}
                            />
                        </div>
                    </section>

                    {/* ---------- Couleur ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2><FaPalette className="me-2" />Couleur principale</h2>
                        <p className="cz-help">Utilisée pour les boutons, les liens actifs et les fonds sombres. L'aperçu s'applique tout de suite ; il n'est gardé qu'après l'enregistrement.</p>
                        <div className="cz-presets" role="radiogroup" aria-label="Couleurs proposées">
                            {PRESETS.map(p => (
                                <button
                                    key={p.hex}
                                    type="button"
                                    role="radio"
                                    aria-checked={color.toUpperCase() === p.hex}
                                    className="cz-swatch"
                                    style={{ "--sw": p.hex }}
                                    onClick={() => setColor(p.hex)}
                                    title={p.name}
                                >
                                    <span className="cz-swatch-dot">{color.toUpperCase() === p.hex && <FaCheck />}</span>
                                    <span>{p.name}</span>
                                </button>
                            ))}
                        </div>
                        <div className="cz-color-custom">
                            <label className="form-label" htmlFor="cz-color">Couleur personnalisée</label>
                            <div className="cz-color-row">
                                <input type="color" value={color} onChange={e => setColor(e.target.value.toUpperCase())} aria-label="Choisir une couleur" />
                                <input id="cz-color" className={cls("primaryColor")} value={form.primaryColor} onChange={e => setColor(e.target.value)} placeholder="#4F6332" maxLength={7} />
                            </div>
                            {err("primaryColor")}
                        </div>
                    </section>

                    {/* ---------- Contact ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2><FaPhoneAlt className="me-2" />Coordonnées</h2>
                        <p className="cz-help">Les boutons « Appeler », « Email » et « WhatsApp » du site utilisent ces valeurs.</p>
                        <div className="cz-two">
                            <div>
                                <label className="form-label" htmlFor="cz-phone">Téléphone</label>
                                <input id="cz-phone" className={cls("phone")} value={form.phone} onChange={set("phone")} placeholder="+216 98 193 223" />
                                {err("phone")}
                            </div>
                            <div>
                                <label className="form-label" htmlFor="cz-email">Email</label>
                                <input id="cz-email" type="email" className={cls("email")} value={form.email} onChange={set("email")} placeholder="contact@ezzitouna.com" />
                                {err("email")}
                            </div>
                            <div>
                                <label className="form-label" htmlFor="cz-wa">WhatsApp</label>
                                <input id="cz-wa" className={cls("whatsapp")} value={form.whatsapp} onChange={set("whatsapp")} placeholder="98 193 223 (vide = numéro de téléphone)" />
                                {err("whatsapp")}
                            </div>
                            <div>
                                <label className="form-label" htmlFor="cz-address">Adresse</label>
                                <input id="cz-address" className="form-control" value={form.address} onChange={set("address")} placeholder="Bizerte, Tunisie" />
                            </div>
                        </div>
                    </section>

                    {/* ---------- Réseaux ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2>Réseaux sociaux</h2>
                        <p className="cz-help">Laissez vide pour masquer l'icône dans le pied de page.</p>
                        <div className="cz-two">
                            {[
                                ["facebook", "Facebook", <FaFacebookF />, "facebook.com/ezzitouna"],
                                ["instagram", "Instagram", <FaInstagram />, "instagram.com/ezzitouna"],
                                ["linkedin", "LinkedIn", <FaLinkedinIn />, "linkedin.com/company/…"],
                                ["youtube", "YouTube", <FaYoutube />, "youtube.com/@…"]
                            ].map(([k, label, icon, ph]) => (
                                <div key={k}>
                                    <label className="form-label" htmlFor={`cz-${k}`}>{label}</label>
                                    <div className="input-group">
                                        <span className="input-group-text">{icon}</span>
                                        <input id={`cz-${k}`} className="form-control" value={form[k]} onChange={set(k)} placeholder={ph} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* ---------- Livraison ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2><FaTruck className="me-2" />Livraison</h2>
                        <p className="cz-help">
                            Utilisé par le serveur pour calculer les frais de chaque commande, et affiché partout sur le site
                            (accueil, fiche produit, panier, assistant). Laissez vide pour garder la valeur par défaut (7 DT).
                        </p>
                        <div className="cz-two">
                            <div>
                                <label className="form-label" htmlFor="cz-fee">Frais de livraison (DT)</label>
                                <input id="cz-fee" inputMode="decimal" className={cls("shippingFee")} value={form.shippingFee} onChange={set("shippingFee")} placeholder="7" />
                                {err("shippingFee")}
                            </div>
                            <div>
                                <label className="form-label" htmlFor="cz-free">Livraison gratuite dès (DT)</label>
                                <input id="cz-free" inputMode="decimal" className={cls("freeShippingThreshold")} value={form.freeShippingThreshold} onChange={set("freeShippingThreshold")} placeholder="0 = jamais gratuite" />
                                {err("freeShippingThreshold")}
                            </div>
                            <div>
                                <label className="form-label" htmlFor="cz-delay">Délai affiché</label>
                                <input id="cz-delay" className="form-control" value={form.deliveryDelay} onChange={set("deliveryDelay")} placeholder="24 à 72 h" maxLength={60} />
                            </div>
                        </div>
                    </section>

                    {/* ---------- Pied de page + carte ---------- */}
                    <section className="adm-card adm-card-pad">
                        <h2><FaMapMarkedAlt className="me-2" />Pied de page et carte</h2>
                        <label className="form-label" htmlFor="cz-footer">Texte de présentation</label>
                        <textarea id="cz-footer" className="form-control mb-3" rows={3} value={form.footer} onChange={set("footer")} maxLength={400} placeholder="Importation, distribution et vente de produits sélectionnés…" />
                        <label className="form-label" htmlFor="cz-map">Carte Google Maps</label>
                        <textarea id="cz-map" className={cls("googleMap")} rows={3} value={form.googleMap} onChange={set("googleMap")} placeholder='Collez le code <iframe …> ou le lien https://www.google.com/maps/embed?…' />
                        {err("googleMap")}
                    </section>
                </div>

                {/* ---------- Aperçu ---------- */}
                <aside className="cz-preview" aria-label="Aperçu">
                    <div className="cz-preview-card" style={{ "--pc": color }}>
                        <div className="cz-pv-nav">
                            {logoPreview ? <img src={logoPreview} alt="" /> : <OliveLeaf size={22} />}
                            <span>Ezzitouna</span>
                            <i />
                        </div>
                        <div className="cz-pv-hero">
                            <div>
                                <b />
                                <b className="short" />
                                <span className="cz-pv-btn">Voir la collection</span>
                            </div>
                            <div className="cz-pv-arch">
                                {bannerPreview ? <img src={bannerPreview} alt="" /> : <OliveLeaf size={40} />}
                            </div>
                        </div>
                        <div className="cz-pv-foot">
                            <span>{form.phone || "+216 98 193 223"}</span>
                            <span>{form.email || "contact@ezzitouna.com"}</span>
                        </div>
                    </div>
                    <small className="cz-help">Aperçu simplifié de la page d'accueil.</small>
                </aside>
            </div>

            <div className={`cz-bar ${dirty ? "show" : ""}`} role="region" aria-label="Enregistrement">
                <span>{dirty ? "Modifications non enregistrées" : "Tout est enregistré"}</span>
                <div>
                    <button className="btn btn-secondary" onClick={reset} disabled={!dirty || saving}>
                        <FaUndo className="me-2" /> Annuler
                    </button>
                    <button className="btn btn-success" onClick={save} disabled={!dirty || saving}>
                        {saving && <span className="spinner-border spinner-border-sm me-2" />}
                        Enregistrer
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Customization;
