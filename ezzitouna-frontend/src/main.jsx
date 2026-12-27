import React from "react";
import ReactDOM from "react-dom/client";

// Bootstrap d'abord, puis le thème de la marque (qui le surcharge)
import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";

import App from "./App.jsx";
import { CartProvider } from "./context/CartContext.jsx";


ReactDOM.createRoot(
    document.getElementById("root")
).render(

    <React.StrictMode>
        <CartProvider>
            <App />
        </CartProvider>
    </React.StrictMode>

);
