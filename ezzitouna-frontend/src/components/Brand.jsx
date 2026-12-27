import { Link } from "react-router-dom";
import api from "../api/axios";
import "./Brand.css";

/**
 * Logo : feuille d'olivier + "Ezzitouna" + الزيتونة.
 * Si l'admin a chargé un logo (Customization), il remplace la feuille.
 */
export function OliveLeaf({ size = 30 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
            <path
                d="M5 27 C 9 18, 17 9, 28 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
            <path d="M13 17 C 9 12, 11 7, 16 6 C 17 11, 16 14, 13 17 Z" fill="currentColor" opacity=".9" />
            <path d="M18 13 C 22 15, 26 13, 27 9 C 22 8, 19 9, 18 13 Z" fill="currentColor" opacity=".75" />
            <path d="M10 21 C 6 21, 4 18, 4 15 C 8 15, 10 17, 10 21 Z" fill="currentColor" opacity=".6" />
            <ellipse cx="21" cy="19" rx="2.4" ry="3.2" transform="rotate(-30 21 19)" fill="var(--gold, #B08A26)" />
        </svg>
    );
}

function Brand({ logo, light = false, to = "/home", subtitle = true }) {

    return (
        <Link to={to} className={`ez-brand ${light ? "light" : ""}`} aria-label="Ezzitouna, accueil">

            {logo ? (
                <img
                    src={`${api.defaults.baseURL}/customization/images/${logo}`}
                    alt=""
                    className="ez-brand-logo"
                />
            ) : (
                <span className="ez-brand-mark"><OliveLeaf /></span>
            )}

            <span className="ez-brand-text">
                <span className="ez-brand-name">Ezzitouna</span>
                {subtitle && <span className="ez-brand-ar" lang="ar">الزيتونة</span>}
            </span>

        </Link>
    );
}

export default Brand;
