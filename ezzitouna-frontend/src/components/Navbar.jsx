import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { FaBars, FaHeart, FaShoppingBag, FaTimes, FaUserCircle } from "react-icons/fa";
import { useFavorites } from "../utils/favorites";
import { useCart } from "../context/CartContext";
import useCustomization from "../hooks/useCustomization";
import { useCustomer } from "../services/CustomerAuth";
import Brand from "./Brand";
import "./Navbar.css";

const LINKS = [
    { to: "/home", label: "Accueil" },
    { to: "/collection", label: "Collection" },
    { to: "/nos-offres", label: "Offres" },
    { to: "/suivi-commande", label: "Suivi" },
    { to: "/contact", label: "Contact" }
];

function Navbar() {

    const { cartCount } = useCart();
    const customization = useCustomization();
    const customer = useCustomer();
    const favoriteCount = useFavorites().length;
    const location = useLocation();

    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    // Ferme le menu mobile à chaque changement de page
    const [lastPath, setLastPath] = useState(location.pathname);
    if (lastPath !== location.pathname) {
        setLastPath(location.pathname);
        setOpen(false);
    }

    useEffect(() => {

        const onScroll = () => setScrolled(window.scrollY > 8);

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => window.removeEventListener("scroll", onScroll);

    }, []);

    return (

        <header className={`ez-nav ${scrolled ? "scrolled" : ""}`}>

            <div className="ez-nav-inner">

                <Brand logo={customization.logo} />

                <nav className={`ez-nav-links ${open ? "open" : ""}`} aria-label="Navigation principale">
                    {LINKS.map(link => (
                        <NavLink key={link.to} to={link.to}>
                            {link.label}
                        </NavLink>
                    ))}
                    <Link to="/favoris" className="ez-nav-admin-mobile">Mes favoris</Link>
                    <Link to={customer ? "/compte" : "/compte/connexion"} className="ez-nav-admin-mobile">{customer ? "Mon compte" : "Se connecter"}</Link>
                </nav>

                <div className="ez-nav-actions">

                    <Link to={customer ? "/compte" : "/compte/connexion"} className="ez-nav-admin" title={customer ? "Mon compte" : "Se connecter"}>
                        <FaUserCircle />
                        <span>{customer ? customer.prenom : "Mon compte"}</span>
                    </Link>

                    <Link to="/favoris" className="ez-nav-fav" aria-label={`Favoris, ${favoriteCount} produit(s)`} title="Mes favoris">
                        <FaHeart />
                        {favoriteCount > 0 && <span className="ez-nav-fav-count">{favoriteCount}</span>}
                    </Link>

                    <Link to="/cart" className="ez-nav-cart" aria-label={`Panier, ${cartCount} article(s)`}>
                        <FaShoppingBag />
                        <span>Panier</span>
                        {cartCount > 0 && <span className="ez-nav-count">{cartCount}</span>}
                    </Link>

                    <button
                        className="ez-nav-burger"
                        onClick={() => setOpen(o => !o)}
                        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
                        aria-expanded={open}
                    >
                        {open ? <FaTimes /> : <FaBars />}
                    </button>

                </div>

            </div>

        </header>
    );
}

export default Navbar;
