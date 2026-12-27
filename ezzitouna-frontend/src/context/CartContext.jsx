import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { effectivePrice, isPromotionActive } from "../utils/orders";

const CartContext = createContext();

const STORAGE_KEY = "ezzitouna_cart";

const MAX_PER_PRODUCT = 100;


// Le panier est sauvegardé dans le navigateur :
// il n'est plus perdu après un rafraîchissement de la page.
const loadCart = () => {

    try {

        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        return Array.isArray(saved) ? saved : [];

    } catch {

        return [];
    }
};


// Limite : stock disponible (si connu) et maximum par produit
const maxQuantity = (item) => {

    const stock = Number(item?.quantityInStock);

    if (Number.isFinite(stock) && stock >= 0) {
        return Math.min(stock, MAX_PER_PRODUCT);
    }

    return MAX_PER_PRODUCT;
};


// Garde seulement ce dont le panier a besoin
const toCartItem = (product, quantity) => ({
    id: product.id,
    name: product.name,
    image: product.image,
    reference: product.reference,
    originalPrice: Number(product.price ?? 0),
    price: effectivePrice(product),
    promotion: isPromotionActive(product),
    quantityInStock: product.quantity,
    quantity
});


export function CartProvider({ children }) {

    const [cart, setCart] = useState(loadCart);


    useEffect(() => {

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch {
            // stockage indisponible : on ignore
        }

    }, [cart]);


    /**
     * Ajoute un produit. Retourne false si le stock est insuffisant.
     */
    const addToCart = (product, quantity = 1) => {

        const qty = Math.max(1, Number(quantity) || 1);

        const existing = cart.find(item => item.id === product.id);

        const candidate = toCartItem(product, (existing?.quantity || 0) + qty);

        const limit = maxQuantity(candidate);

        if (limit <= 0 || product.available === false) {
            return false;
        }

        const finalQty = Math.min(candidate.quantity, limit);

        setCart(prev =>
            existing
                ? prev.map(item =>
                    item.id === product.id
                        ? { ...candidate, quantity: finalQty }
                        : item
                )
                : [...prev, { ...candidate, quantity: finalQty }]
        );

        return finalQty === candidate.quantity;
    };


    const removeFromCart = (id) => {

        setCart(prev => prev.filter(item => item.id !== id));
    };


    const updateQuantity = (id, quantity) => {

        setCart(prev =>
            prev.map(item => {

                if (item.id !== id) return item;

                const q = Math.min(
                    Math.max(1, Number(quantity) || 1),
                    Math.max(1, maxQuantity(item))
                );

                return { ...item, quantity: q };
            })
        );
    };


    /**
     * Met à jour prix / stock avec les valeurs calculées par le serveur
     * (réponse de POST /orders/quote).
     */
    const syncWithQuote = (lines = []) => {

        setCart(prev =>
            prev.map(item => {

                const line = lines.find(l => l.productId === item.id);

                if (!line) return item;

                return {
                    ...item,
                    name: line.productName ?? item.name,
                    image: line.image ?? item.image,
                    price: line.unitPrice,
                    originalPrice: line.originalPrice,
                    promotion: line.promotion,
                    quantityInStock: line.stockAvailable
                };
            })
        );
    };


    const clearCart = () => setCart([]);


    const total = useMemo(
        () => cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
        [cart]
    );

    const cartCount = useMemo(
        () => cart.reduce((sum, item) => sum + item.quantity, 0),
        [cart]
    );


    return (

        <CartContext.Provider
            value={{
                cart,
                addToCart,
                removeFromCart,
                updateQuantity,
                syncWithQuote,
                clearCart,
                total,
                cartCount,
                maxQuantity
            }}
        >
            {children}
        </CartContext.Provider>

    );
}


// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {

    return useContext(CartContext);
}
