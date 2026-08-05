import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useEffect, useState } from "react";
import api from "../api/axios";

import {
    FaHome,
    FaBoxOpen,
    FaTags,
    FaShoppingCart,
    FaUserShield
} from "react-icons/fa";

import "./Navbar.css";

function Navbar() {

    const { cartCount } = useCart();

    const [customization, setCustomization] = useState({
        primaryColor: "#198754",
        logo: ""
    });

    useEffect(() => {

        api.get("/customization/public")
            .then((response) => {

                if (response.data) {
                    setCustomization(response.data);
                }

            })
            .catch(console.log);

    }, []);

    return (

        <nav
            className="navbar navbar-expand-lg sticky-top shadow navbar-custom"
            style={{
                background: `linear-gradient(90deg,
                    ${customization.primaryColor},
                    #14532d)`
            }}
        >

            <div className="container">

                <Link
                    to="/home"
                    className="navbar-brand d-flex align-items-center"
                >

                    {customization.logo ? (

                        <img
                            src={`http://localhost:8081/customization/images/${customization.logo}`}
                            alt="Logo"
                            className="navbar-logo"
                        />

                    ) : (

                        <span className="fs-3">🌿</span>

                    )}

                    <span className="ms-2 fw-bold">

                        Ezzitouna Commercial

                    </span>

                </Link>

                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarNav"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div
                    className="collapse navbar-collapse"
                    id="navbarNav"
                >

                    <ul className="navbar-nav ms-auto align-items-lg-center">

                        <li className="nav-item">
                            <NavLink to="/home" className="nav-link">
                                <FaHome className="me-2"/>
                                Accueil
                            </NavLink>
                        </li>

                        <li className="nav-item">
                            <NavLink to="/collection" className="nav-link">
                                <FaBoxOpen className="me-2"/>
                                Collection
                            </NavLink>
                        </li>

                        <li className="nav-item">
                            <NavLink to="/nos-offres" className="nav-link">
                                <FaTags className="me-2"/>
                                Nos Offres
                            </NavLink>
                        </li>

                        <li className="nav-item">

                            <NavLink
                                to="/cart"
                                className="nav-link position-relative"
                            >

                                <FaShoppingCart className="me-2"/>

                                Panier

                                {cartCount > 0 && (

                                    <span className="cart-badge">

                                        {cartCount}

                                    </span>

                                )}

                            </NavLink>

                        </li>

                        <li className="nav-item ms-lg-3">

                            <NavLink
                                to="/login"
                                className="btn btn-warning fw-semibold"
                            >

                                <FaUserShield className="me-2"/>

                                Espace Admin

                            </NavLink>

                        </li>

                    </ul>

                </div>

            </div>

        </nav>

    );

}

export default Navbar;