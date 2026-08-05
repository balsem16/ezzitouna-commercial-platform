import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { useCart } from "../../context/CartContext";
import "./ProductDetails.css";

function ProductDetails() {

    const { id } = useParams();
    const navigate = useNavigate();

    const { addToCart } = useCart();

    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadingRelated, setLoadingRelated] = useState(false);

    const [error, setError] = useState("");
    const [reviews, setReviews] = useState([]);
    const [reviewForm, setReviewForm] = useState({
        clientName: "",
        comment: "",
        rating: 5
   });


    // =====================================================
    // LOAD PRODUCT
    // =====================================================

    useEffect(() => {

        const loadProduct = async () => {

            try {

                setLoading(true);
                setError("");

                const response =
                    await api.get(`/products/${id}`);

                setProduct(response.data);

            } catch (err) {

                console.error(
                    "Erreur chargement produit :",
                    err
                );

                setError(
                    "Impossible de charger le produit."
                );

            } finally {

                setLoading(false);

            }

        };

        loadProduct();

    }, [id]);
    //====================================================
    //LOAD REVIEWS
    //====================================================
    useEffect(() => {
        const loadReviews = async () => {
            try {
                const response = await api.get(`/reviews/product/${id}`);
                setReviews(response.data);
            } catch (err) {
                console.error(err);
            }
        };
        loadReviews();
    }, [id]);

    // =====================================================
    // LOAD RELATED PRODUCTS
    // =====================================================

    useEffect(() => {

        if (!product) {
            return;
        }

        const loadRelatedProducts = async () => {

            try {

                setLoadingRelated(true);

                const response =
                    await api.get("/products");

                const allProducts = response.data;

                const currentCategoryId =
                    product.category?.id;

                const related =
                    allProducts
                        .filter((item) => {

                            return (
                                item.id !== product.id &&
                                item.category?.id ===
                                    currentCategoryId
                            );

                        })
                        .slice(0, 4);

                setRelatedProducts(related);

            } catch (err) {

                console.error(
                    "Erreur produits similaires :",
                    err
                );

                setRelatedProducts([]);

            } finally {

                setLoadingRelated(false);

            }

        };

        loadRelatedProducts();

    }, [product]);


    // =====================================================
    // IMAGE URL
    // =====================================================

    const getImageUrl = (image) => {

        if (!image) {

            return "/images/product-placeholder.jpg";

        }

        return `${api.defaults.baseURL}/products/images/${image}`;

    };


    // =====================================================
    // OPEN PRODUCT
    // =====================================================

    const openProduct = (productId) => {

        navigate(`/product/${productId}`);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };


    // =====================================================
    // ADD TO CART
    // =====================================================

    const handleAddToCart = () => {

        addToCart(product);

        alert(
            "Produit ajouté au panier"
        );

    };
    const submitReview = async (e) => {
        e.preventDefault();
        try {
            await api.post("/reviews", {
                productId: product.id,
                clientName: reviewForm.clientName,
                comment: reviewForm.comment,
             rating: reviewForm.rating
            });
            const response =
            await api.get(`/reviews/product/${id}`);
            setReviews(response.data);
            setReviewForm({
                clientName: "",
                comment: "",
                rating: 5
            });
            alert("Merci pour votre avis !");
        } catch (err) {
            
            console.error(err);

            alert("Erreur.");
        }
};

    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {

        return (

            <div className="product-details-page">

                <div className="container py-5">

                    <div className="text-center">

                        <div
                            className="spinner-border text-success"
                            role="status"
                        />

                        <p className="mt-3">
                            Chargement du produit...
                        </p>

                    </div>

                </div>

            </div>

        );

    }


    // =====================================================
    // ERROR
    // =====================================================

    if (error || !product) {

        return (

            <div className="product-details-page">

                <div className="container py-5">

                    <div className="text-center">

                        <div className="alert alert-danger">

                            {error ||
                                "Produit introuvable."}

                        </div>

                        <button
                            className="btn btn-outline-success"
                            onClick={() =>
                                navigate("/collection")
                            }
                        >
                            Retour à la collection
                        </button>

                    </div>

                </div>

            </div>

        );

    }


    // =====================================================
    // PROMOTION
    // =====================================================

    const promotionActive =
        product.promotionActive === true &&
        Number(product.promotionPercentage) > 0 &&
        product.promotionEndDate &&
        new Date(product.promotionEndDate) >
            new Date();


    const promotionPrice =
        promotionActive
            ? (
                Number(product.price) -
                (
                    Number(product.price) *
                    Number(product.promotionPercentage) /
                    100
                )
            ).toFixed(2)
            : Number(product.price).toFixed(2);


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <div className="product-details-page">

            <div className="container py-5">


                {/* =================================================
                    MAIN PRODUCT
                ================================================= */}

                <div className="product-main-card">


                    {/* =================================================
                        IMAGE
                    ================================================= */}

                    <div className="product-main-image-section">

                        <div className="product-details-image-box">

                            <img
                                src={getImageUrl(
                                    product.image
                                )}
                                alt={product.name}
                                className="product-details-image"
                                onError={(e) => {

                                    e.currentTarget.src =
                                        "/images/product-placeholder.jpg";

                                }}
                            />


                            {/* PROMOTION */}

                            {promotionActive && (

                                <span className="product-promotion-badge">

                                    -
                                    {product.promotionPercentage}
                                    %

                                </span>

                            )}

                        </div>

                    </div>


                    {/* =================================================
                        DETAILS
                    ================================================= */}

                    <div className="product-main-info">

                        <div className="product-details-body">


                            {/* CATEGORY */}

                            {product.category && (

                                <p className="product-category">

                                    {product.category.name}

                                </p>

                            )}


                            {/* NAME */}

                            <h1 className="product-details-name">

                                {product.name}

                            </h1>


                            {/* REFERENCE */}

                            {product.reference && (

                                <p className="product-reference">

                                    Référence :
                                    {" "}
                                    {product.reference}

                                </p>

                            )}


                            <hr />


                            {/* DESCRIPTION */}

                            <p className="product-description">

                                {product.description ||
                                    "Aucune description disponible."}

                            </p>
                            <hr />
                            <h4 className="mt-4 mb-3">
                                ⭐ Avis clients
                            </h4>
                            {
                                reviews.length === 0 ? (
                                    <p>Aucun avis pour le moment.</p>

                                ) : (

                                    reviews.map(review => (
                                        <div
                                            key={review.id}
                                            className="border rounded p-3 mb-3"
                                        > 
                                    

                                            <strong>
                                                {review.clientName}
                                            </strong>

                                            <div className="text-warning">
                                                {"★".repeat(review.rating)}
                                                {"☆".repeat(5 - review.rating)}
                                            </div>

                                            <p className="mb-1">
                                                {review.comment}
                                            </p>

                                        </div>

                          ))
                        )  
                         }
                         <h5 className="mt-4">
                            Laisser un avis
                        </h5>
                        <form onSubmit={submitReview}>
                            <input
                            className="form-control mb-3"
                            placeholder="Votre nom"
                            value={reviewForm.clientName}
                            onChange={(e) =>
                                setReviewForm({
                                    ...reviewForm,
                                    clientName: e.target.value
                                })

                            }  
                            required
                        />
                        <select
                            className="form-select mb-3"
                            value={reviewForm.rating}
                            onChange={(e) =>
                                setReviewForm({
                                    ...reviewForm,
                                    rating: Number(e.target.value)
                                })
                            }
                        > 
                            <option value="5">★★★★★</option>
                            <option value="4">★★★★☆</option>
                            <option value="3">★★★☆☆</option>
                            <option value="2">★★☆☆☆</option>
                            <option value="1">★☆☆☆☆</option>
                        </select>
                        <textarea
                            className="form-control mb-3"
                            rows="4"
                            placeholder="Votre commentaire"
                            value={reviewForm.comment}
                            onChange={(e) =>
                                setReviewForm({
                                    ...reviewForm,
                                    comment: e.target.value
                                })
                            }
                            required
                            />
                            <button
                            className="btn btn-success"
                            type="submit"
                            >
                                Envoyer
                                </button>
                        </form>


                            {/* PRICE */}

                            {promotionActive ? (

                                <div className="product-price-promotion">

                                    <span className="product-old-price">

                                        {Number(
                                            product.price
                                        ).toFixed(2)}

                                        {" "}DT

                                    </span>

                                    <strong className="product-new-price">

                                        {promotionPrice}

                                        {" "}DT

                                    </strong>

                                </div>

                            ) : (

                                <h3 className="product-normal-price">

                                    {Number(
                                        product.price
                                    ).toFixed(2)}

                                    {" "}DT

                                </h3>

                            )}


                            {/* STOCK */}

                            <p className="product-stock">

                                Stock :
                                {" "}

                                <strong>
                                    {product.quantity}
                                </strong>

                            </p>


                            {/* AVAILABLE */}

                            <div className="product-availability">

                                {product.available &&
                                product.quantity > 0 ? (

                                    <span className="badge bg-success">

                                        Disponible

                                    </span>

                                ) : (

                                    <span className="badge bg-secondary">

                                        Indisponible

                                    </span>

                                )}

                            </div>


                            {/* BUTTONS */}

                            <div className="product-buttons">


                                <button
                                    className="btn btn-success"
                                    disabled={
                                        !product.available ||
                                        product.quantity <= 0
                                    }
                                    onClick={
                                        handleAddToCart
                                    }
                                >

                                    Ajouter au panier

                                </button>


                                <button
                                    className="btn btn-outline-success"
                                    onClick={() =>
                                        navigate("/cart")
                                    }
                                >

                                    Voir le panier

                                </button>


                                <button
                                    className="btn btn-outline-secondary"
                                    onClick={() =>
                                        navigate("/collection")
                                    }
                                >

                                    Retour à la collection

                                </button>

                            </div>

                        </div>

                    </div>

                </div>


                {/* =================================================
                    RELATED PRODUCTS
                ================================================= */}

                {!loadingRelated &&
                relatedProducts.length > 0 && (

                    <section className="related-products">


                        {/* TITLE */}

                        <div className="related-title-container">

                            <p className="related-small-title">

                                DÉCOUVREZ AUSSI

                            </p>

                            <h2 className="related-title">

                                Produits de la même catégorie

                            </h2>

                            {product.category && (

                                <p className="related-description">

                                    Découvrez d'autres produits de la
                                    catégorie{" "}

                                    <strong>
                                        {product.category.name}
                                    </strong>

                                </p>

                            )}

                        </div>


                        {/* =================================================
                            BOOTSTRAP GRID
                        ================================================= */}

                        <div className="row g-4">


                            {relatedProducts.map(
                                (item) => (

                                    <div
                                        className="col-12 col-sm-6 col-lg-3"
                                        key={item.id}
                                    >

                                        <div
                                            className="related-product-card"
                                            onClick={() =>
                                                openProduct(
                                                    item.id
                                                )
                                            }
                                        >


                                            {/* IMAGE */}

                                            <div className="related-image-container">

                                                <img
                                                    src={getImageUrl(
                                                        item.image
                                                    )}
                                                    alt={item.name}
                                                    className="related-product-image"
                                                    onError={(e) => {

                                                        e.currentTarget.src =
                                                            "/images/product-placeholder.jpg";

                                                    }}
                                                />


                                                {/* PROMOTION */}

                                                {item.promotionActive &&
                                                Number(
                                                    item.promotionPercentage
                                                ) > 0 && (

                                                    <span className="related-promotion-badge">

                                                        -
                                                        {
                                                            item.promotionPercentage
                                                        }
                                                        %

                                                    </span>

                                                )}

                                            </div>


                                            {/* BODY */}

                                            <div className="related-product-body">


                                                {/* CATEGORY */}

                                                {item.category && (

                                                    <span className="related-category">

                                                        {
                                                            item.category.name
                                                        }

                                                    </span>

                                                )}


                                                {/* NAME */}

                                                <h5 className="related-product-name">

                                                    {item.name}

                                                </h5>


                                                {/* REFERENCE */}

                                                {item.reference && (

                                                    <p className="related-reference">

                                                        Réf.{" "}

                                                        {
                                                            item.reference
                                                        }

                                                    </p>

                                                )}


                                                {/* PRICE */}

                                                <div className="related-bottom">

                                                    <strong className="related-price">

                                                        {Number(
                                                            item.price
                                                        ).toFixed(2)}

                                                        {" "}DT

                                                    </strong>


                                                    <button
                                                        className="btn btn-outline-success btn-sm"
                                                        onClick={(e) => {

                                                            e.stopPropagation();

                                                            openProduct(
                                                                item.id
                                                            );

                                                        }}
                                                    >

                                                        Voir

                                                    </button>

                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                )
                            )}

                        </div>

                    </section>

                )}


                {/* LOADING RELATED */}

                {loadingRelated && (

                    <div className="text-center mt-5">

                        <div
                            className="spinner-border text-success"
                            role="status"
                        />

                    </div>

                )}

            </div>

        </div>

    );

}

export default ProductDetails;