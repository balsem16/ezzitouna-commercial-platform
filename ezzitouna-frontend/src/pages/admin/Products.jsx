import { useEffect, useState } from "react";
import api from "../../api/axios";

function Products() {

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // =========================
    // PROMOTION MODAL
    // =========================

    const [showPromotionModal, setShowPromotionModal] = useState(false);
    const [promotionProduct, setPromotionProduct] = useState(null);

    const [promotion, setPromotion] = useState({
        active: false,
        percentage: "",
        endDate: ""
    });

    const [newProduct, setNewProduct] = useState({
        name: "",
        description: "",
        reference: "",
        price: "",
        quantity: "",
        image: null,
        available: true,
        categoryId: ""
    });


    // =========================
    // LOAD DATA
    // =========================



    const loadProducts = async () => {

        try {

            const response = await api.get("/products");

            setProducts(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    const loadCategories = async () => {

        try {

            const response = await api.get("/categories");

            setCategories(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    // =========================
    // RESET FORM
    // =========================

    const resetForm = () => {

        setNewProduct({
            name: "",
            description: "",
            reference: "",
            price: "",
            quantity: "",
            image: null,
            available: true,
            categoryId: ""
        });

    };


    // =========================
    // UPLOAD IMAGE
    // =========================

    const uploadImage = async () => {

        if (!newProduct.image) {

            return "";

        }

        const formData = new FormData();

        formData.append(
            "file",
            newProduct.image
        );

        try {

            const response = await api.post(
                "/products/upload-image",
                formData
            );

            return response.data;

        } catch (error) {

            console.log(error);

            throw new Error(
                "Échec de l'envoi de l'image",
                { cause: error }
            );

        }

    };


    // =========================
    // ADD PRODUCT
    // =========================

    const saveProduct = async () => {

        try {

            let imageName = "";

            if (newProduct.image) {

                imageName =
                    await uploadImage();

            }

            await api.post(
                "/products",
                {

                    name:
                        newProduct.name,

                    description:
                        newProduct.description,

                    reference:
                        newProduct.reference,

                    price:
                        Number(newProduct.price),

                    quantity:
                        Number(newProduct.quantity),

                    image:
                        imageName,

                    available:
                        newProduct.available,

                    category: {
                        id:
                            Number(
                                newProduct.categoryId
                            )
                    }

                }
            );

            alert(
                "Product added successfully"
            );

            setShowModal(false);

            resetForm();

            loadProducts();

        } catch (error) {

            console.log(error);

            alert(
                "Error adding product"
            );

        }

    };


    // =========================
    // UPDATE PRODUCT
    // =========================

    const updateProduct = async () => {

        try {

            let imageName =
                newProduct.image;

            if (
                newProduct.image
                instanceof File
            ) {

                imageName =
                    await uploadImage();

            }

            await api.put(
                `/products/${editingId}`,
                {

                    name:
                        newProduct.name,

                    description:
                        newProduct.description,

                    reference:
                        newProduct.reference,

                    price:
                        Number(newProduct.price),

                    quantity:
                        Number(newProduct.quantity),

                    image:
                        imageName,

                    available:
                        newProduct.available,

                    category: {
                        id:
                            Number(
                                newProduct.categoryId
                            )
                    }

                }
            );

            alert(
                "Product updated successfully"
            );

            setEditingId(null);

            setShowModal(false);

            resetForm();

            loadProducts();

        } catch (error) {

            console.log(error);

            alert(
                "Error updating product"
            );

        }

    };


    // =========================
    // DELETE PRODUCT
    // =========================

    const deleteProduct = async (id) => {

        if (
            !window.confirm(
                "Are you sure you want to delete this product?"
            )
        ) {

            return;

        }

        try {

            const response =
                await api.delete(
                    `/products/${id}`
                );

            alert(response.data);

            loadProducts();

        } catch (error) {

            if (error.response) {

                let message =
                    error.response.data;

                if (
                    typeof message === "string"
                ) {

                    message =
                        message
                            .replace(
                                /^409 CONFLICT\s*/,
                                ""
                            )
                            .replace(
                                /^"|"$/g,
                                ""
                            );

                }

                alert(message);

            } else {

                alert(
                    "Server error"
                );

            }

        }

    };


    // =========================
    // OPEN ADD MODAL
    // =========================

    const openAddModal = () => {

        setEditingId(null);

        resetForm();

        setShowModal(true);

    };


    // =========================
    // OPEN EDIT MODAL
    // =========================

    const openEditModal = (product) => {

        setEditingId(
            product.id
        );

        setNewProduct({

            name:
                product.name,

            description:
                product.description,

            reference:
                product.reference,

            price:
                product.price,

            quantity:
                product.quantity,

            image:
                product.image,

            available:
                product.available,

            categoryId:
                product.category?.id || ""

        });

        setShowModal(true);

    };


    // =========================
    // CLOSE PRODUCT MODAL
    // =========================

    const closeModal = () => {

        setShowModal(false);

        setEditingId(null);

        resetForm();

    };


    // =====================================================
    // PROMOTION
    // =====================================================


    // =========================
    // OPEN PROMOTION MODAL
    // =========================

    const openPromotionModal = (product) => {

        setPromotionProduct(product);

        let formattedDate = "";

        if (
            product.promotionEndDate
        ) {

            formattedDate =
                product.promotionEndDate
                    .substring(0, 16);

        }

        setPromotion({

            active:
                product.promotionActive === true,

            percentage:
                product.promotionPercentage || "",

            endDate:
                formattedDate

        });

        setShowPromotionModal(true);

    };


    // =========================
    // CLOSE PROMOTION MODAL
    // =========================

    const closePromotionModal = () => {

        setShowPromotionModal(false);

        setPromotionProduct(null);

        setPromotion({

            active: false,

            percentage: "",

            endDate: ""

        });

    };


    // =========================
    // SAVE PROMOTION
    // =========================

    const savePromotion = async () => {

        if (!promotionProduct) {

            return;

        }


        // =================================================
        // VALIDATION
        // =================================================

        if (promotion.active) {

            if (
                !promotion.percentage ||
                Number(promotion.percentage) <= 0
            ) {

                alert(
                    "Veuillez saisir un pourcentage valide."
                );

                return;

            }


            if (
                Number(promotion.percentage) > 100
            ) {

                alert(
                    "Le pourcentage doit être inférieur ou égal à 100%."
                );

                return;

            }


            if (!promotion.endDate) {

                alert(
                    "Veuillez choisir une date de fin."
                );

                return;

            }


            // Vérifier que la date de fin est dans le futur

            const endDate =
                new Date(
                    promotion.endDate
                );

            const now =
                new Date();

            if (endDate <= now) {

                alert(
                    "La date de fin doit être dans le futur."
                );

                return;

            }

        }


        try {

            // =================================================
            // ACTIVER LA PROMOTION
            // =================================================

            if (promotion.active) {

                await api.put(
                    `/products/${promotionProduct.id}/promotion`,
                    {

                        percentage:
                            Number(
                                promotion.percentage
                            ),

                        startDate:
                            new Date().toISOString(),

                        endDate:
                            new Date(
                                promotion.endDate
                            ).toISOString()

                    }
                );


                alert(
                    "Promotion activée avec succès."
                );

            }


            // =================================================
            // DESACTIVER LA PROMOTION
            // =================================================

            else {

                await api.put(
                    `/products/${promotionProduct.id}/promotion/stop`
                );


                alert(
                    "Promotion désactivée avec succès."
                );

            }


            // Fermer modal

            closePromotionModal();

            // Recharger produits

            loadProducts();


        } catch (error) {

            console.log(
                "PROMOTION ERROR:",
                error
            );


            if (error.response) {

                console.log(
                    "STATUS:",
                    error.response.status
                );

                console.log(
                    "DATA:",
                    error.response.data
                );


                let message =
                    error.response.data;


                if (
                    typeof message === "object"
                ) {

                    message =
                        message.message ||
                        message.error ||
                        "Erreur lors de la gestion de la promotion.";

                }


                alert(message);

            } else {

                alert(
                    "Server error"
                );

            }

        }

    };


    // =========================
    // CALCUL PROMOTION PRICE
    // =========================

    const getPromotionPrice = (product) => {

        if (
            !product.promotionActive ||
            !product.promotionPercentage
        ) {

            return product.price;

        }

        const discount =
            product.price *
            product.promotionPercentage /
            100;

        return (
            product.price -
            discount
        ).toFixed(2);

    };


    // =========================
    // CHECK PROMOTION
    // =========================

    const isPromotionActive = (product) => {

        if (
            !product.promotionActive
        ) {

            return false;

        }

        if (
            !product.promotionEndDate
        ) {

            return false;

        }

        const now =
            new Date();

        const endDate =
            new Date(
                product.promotionEndDate
            );

        return endDate > now;

    };


    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadProducts(); loadCategories(); }, 0);
        return () => clearTimeout(timer);
    }, []);

    return (

        <div>

            {/* =========================
                HEADER
            ========================= */}

            <div
                className="d-flex justify-content-between mb-4"
            >

                <h2>
                    Produits
                </h2>

                <button
                    className="btn btn-success"
                    onClick={
                        openAddModal
                    }
                >
                    Ajouter un produit
                </button>

            </div>


            {/* =========================
                PRODUCTS TABLE
            ========================= */}

            <div
                className="table-responsive"
            >

                <table
                    className="table table-bordered table-hover"
                >

                    <thead
                        className="table-dark"
                    >

                        <tr>

                            <th>
                                ID
                            </th>

                            <th>
                                Nom
                            </th>

                            <th>
                                Référence
                            </th>

                            <th>
                                Prix
                            </th>

                            <th>
                                Promotion
                            </th>

                            <th>
                                Prix promo
                            </th>

                            <th>
                                Quantité
                            </th>

                            <th>
                                Disponible
                            </th>

                            <th>
                                Actions
                            </th>

                        </tr>

                    </thead>


                    <tbody>

                        {products.length > 0 ? (

                            products.map(
                                (product) => (

                                    <tr
                                        key={
                                            product.id
                                        }
                                    >

                                        <td>
                                            {
                                                product.id
                                            }
                                        </td>


                                        <td>
                                            {
                                                product.name
                                            }
                                        </td>


                                        <td>
                                            {
                                                product.reference
                                            }
                                        </td>


                                        <td>
                                            {
                                                product.price
                                            } DT
                                        </td>


                                        {/* PROMOTION */}

                                        <td>

                                            {isPromotionActive(
                                                product
                                            ) ? (

                                                <span
                                                    className="badge bg-danger"
                                                >
                                                    -
                                                    {
                                                        product.promotionPercentage
                                                    }%
                                                </span>

                                            ) : (

                                                <span
                                                    className="badge bg-secondary"
                                                >
                                                    Aucune
                                                </span>

                                            )}

                                        </td>


                                        {/* PROMOTION PRICE */}

                                        <td>

                                            {isPromotionActive(
                                                product
                                            ) ? (

                                                <strong
                                                    className="text-success"
                                                >
                                                    {
                                                        getPromotionPrice(
                                                            product
                                                        )
                                                    } DT
                                                </strong>

                                            ) : (

                                                "-"
                                            )}

                                        </td>


                                        <td>
                                            {
                                                product.quantity
                                            }
                                        </td>


                                        <td>

                                            {
                                                product.available
                                                    ? "Oui"
                                                    : "Non"
                                            }

                                        </td>


                                        <td>

                                            {/* PROMOTION BUTTON */}

                                            <button
                                                className="btn btn-warning btn-sm me-2"
                                                onClick={() =>
                                                    openPromotionModal(
                                                        product
                                                    )
                                                }
                                            >
                                                Promotion
                                            </button>


                                            {/* EDIT */}

                                            <button
                                                className="btn btn-primary btn-sm me-2"
                                                onClick={() =>
                                                    openEditModal(
                                                        product
                                                    )
                                                }
                                            >
                                                Modifier
                                            </button>


                                            {/* DELETE */}

                                            <button
                                                className="btn btn-danger btn-sm"
                                                onClick={() =>
                                                    deleteProduct(
                                                        product.id
                                                    )
                                                }
                                            >
                                                Supprimer
                                            </button>

                                        </td>

                                    </tr>

                                )

                            )

                        ) : (

                            <tr>

                                <td
                                    colSpan="9"
                                    className="text-center"
                                >
                                    No products found
                                </td>

                            </tr>

                        )}

                    </tbody>

                </table>

            </div>


            {/* =====================================================
                ADD / EDIT PRODUCT MODAL
            ===================================================== */}

            {showModal && (

                <div
                    className="modal d-block"
                    style={{
                        backgroundColor:
                            "rgba(0,0,0,0.5)"
                    }}
                >

                    <div
                        className="modal-dialog"
                    >

                        <div
                            className="modal-content"
                        >

                            {/* HEADER */}

                            <div
                                className="modal-header"
                            >

                                <h5>

                                    {editingId
                                        ? "Edit Product"
                                        : "Add Product"}

                                </h5>


                                <button
                                    className="btn-close"
                                    onClick={
                                        closeModal
                                    }
                                >
                                </button>

                            </div>


                            {/* BODY */}

                            <div
                                className="modal-body"
                            >

                                {/* NAME */}

                                <input
                                    className="form-control mb-2"
                                    placeholder="Name"
                                    value={
                                        newProduct.name
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                name:
                                                    e.target.value
                                            })
                                    }
                                />


                                {/* REFERENCE */}

                                <input
                                    className="form-control mb-2"
                                    placeholder="Reference"
                                    value={
                                        newProduct.reference
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                reference:
                                                    e.target.value
                                            })
                                    }
                                />


                                {/* PRICE */}

                                <input
                                    type="number"
                                    className="form-control mb-2"
                                    placeholder="Price"
                                    value={
                                        newProduct.price
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                price:
                                                    e.target.value
                                            })
                                    }
                                />


                                {/* QUANTITY */}

                                <input
                                    type="number"
                                    className="form-control mb-2"
                                    placeholder="Quantity"
                                    value={
                                        newProduct.quantity
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                quantity:
                                                    e.target.value
                                            })
                                    }
                                />


                                {/* DESCRIPTION */}

                                <textarea
                                    className="form-control mb-2"
                                    placeholder="Description"
                                    value={
                                        newProduct.description
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                description:
                                                    e.target.value
                                            })
                                    }
                                >
                                </textarea>


                                {/* PRODUCT IMAGE */}

                                <label
                                    className="form-label"
                                >
                                    Product Image
                                </label>


                                <input
                                    type="file"
                                    className="form-control mb-3"
                                    accept="image/*"
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                image:
                                                    e.target.files[0]
                                            })
                                    }
                                />


                                {/* CATEGORY */}

                                <select
                                    className="form-select mb-3"
                                    value={
                                        newProduct.categoryId
                                    }
                                    onChange={
                                        (e) =>
                                            setNewProduct({
                                                ...newProduct,
                                                categoryId:
                                                    e.target.value
                                            })
                                    }
                                >

                                    <option value="">
                                        Choose Category
                                    </option>


                                    {categories.map(
                                        (category) => (

                                            <option
                                                key={
                                                    category.id
                                                }
                                                value={
                                                    category.id
                                                }
                                            >
                                                {
                                                    category.name
                                                }
                                            </option>

                                        )
                                    )}

                                </select>


                                {/* AVAILABLE */}

                                <div
                                    className="form-check"
                                >

                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        checked={
                                            newProduct.available
                                        }
                                        onChange={
                                            (e) =>
                                                setNewProduct({
                                                    ...newProduct,
                                                    available:
                                                        e.target.checked
                                                })
                                        }
                                    />


                                    <label
                                        className="form-check-label"
                                    >
                                        Disponible
                                    </label>

                                </div>

                            </div>


                            {/* FOOTER */}

                            <div
                                className="modal-footer"
                            >

                                <button
                                    className="btn btn-secondary"
                                    onClick={
                                        closeModal
                                    }
                                >
                                    Annuler
                                </button>


                                <button
                                    className="btn btn-success"
                                    onClick={
                                        editingId
                                            ? updateProduct
                                            : saveProduct
                                    }
                                >

                                    {editingId
                                        ? "Update"
                                        : "Save"}

                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}


            {/* =====================================================
                PROMOTION MODAL
            ===================================================== */}

            {showPromotionModal && promotionProduct && (

                <div
                    className="modal d-block"
                    style={{
                        backgroundColor:
                            "rgba(0,0,0,0.5)"
                    }}
                >

                    <div
                        className="modal-dialog"
                    >

                        <div
                            className="modal-content"
                        >

                            {/* HEADER */}

                            <div
                                className="modal-header"
                            >

                                <h5>
                                    Promotion
                                </h5>


                                <button
                                    className="btn-close"
                                    onClick={
                                        closePromotionModal
                                    }
                                >
                                </button>

                            </div>


                            {/* BODY */}

                            <div
                                className="modal-body"
                            >

                                <h5>
                                    {
                                        promotionProduct.name
                                    }
                                </h5>


                                <p>
                                    Prix original :
                                    <strong>
                                        {" "}
                                        {
                                            promotionProduct.price
                                        } DT
                                    </strong>
                                </p>


                                <hr />


                                {/* ACTIVE */}

                                <div
                                    className="form-check mb-3"
                                >

                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        checked={
                                            promotion.active
                                        }
                                        onChange={
                                            (e) =>
                                                setPromotion({
                                                    ...promotion,
                                                    active:
                                                        e.target.checked
                                                })
                                        }
                                    />


                                    <label
                                        className="form-check-label"
                                    >
                                        Activer la promotion
                                    </label>

                                </div>


                                {/* PERCENTAGE */}

                                <label
                                    className="form-label"
                                >
                                    Pourcentage de réduction
                                </label>


                                <div
                                    className="input-group mb-3"
                                >

                                    <input
                                        type="number"
                                        className="form-control"
                                        min="1"
                                        max="100"
                                        placeholder="Exemple : 20"
                                        value={
                                            promotion.percentage
                                        }
                                        disabled={
                                            !promotion.active
                                        }
                                        onChange={
                                            (e) =>
                                                setPromotion({
                                                    ...promotion,
                                                    percentage:
                                                        e.target.value
                                                })
                                        }
                                    />


                                    <span
                                        className="input-group-text"
                                    >
                                        %
                                    </span>

                                </div>


                                {/* END DATE */}

                                <label
                                    className="form-label"
                                >
                                    Date de fin
                                </label>


                                <input
                                    type="datetime-local"
                                    className="form-control mb-3"
                                    value={
                                        promotion.endDate
                                    }
                                    disabled={
                                        !promotion.active
                                    }
                                    onChange={
                                        (e) =>
                                            setPromotion({
                                                ...promotion,
                                                endDate:
                                                    e.target.value
                                            })
                                    }
                                />


                                {/* PREVIEW */}

                                {promotion.active &&
                                    promotion.percentage &&
                                    Number(
                                        promotion.percentage
                                    ) > 0 && (

                                        <div
                                            className="alert alert-success"
                                        >

                                            <strong>
                                                Aperçu
                                            </strong>


                                            <div className="mt-2">

                                                Prix original :

                                                <span
                                                    style={{
                                                        textDecoration:
                                                            "line-through"
                                                    }}
                                                    className="ms-1"
                                                >
                                                    {
                                                        promotionProduct.price
                                                    } DT
                                                </span>

                                            </div>


                                            <div>

                                                Prix promotion :

                                                <strong
                                                    className="text-success ms-1"
                                                >

                                                    {
                                                        (
                                                            promotionProduct.price -
                                                            (
                                                                promotionProduct.price *
                                                                Number(
                                                                    promotion.percentage
                                                                ) /
                                                                100
                                                            )
                                                        ).toFixed(2)
                                                    } DT

                                                </strong>

                                            </div>


                                            <div>

                                                Réduction :

                                                <strong
                                                    className="text-danger ms-1"
                                                >
                                                    -
                                                    {
                                                        promotion.percentage
                                                    }%
                                                </strong>

                                            </div>

                                        </div>

                                    )}

                            </div>


                            {/* FOOTER */}

                            <div
                                className="modal-footer"
                            >

                                <button
                                    className="btn btn-secondary"
                                    onClick={
                                        closePromotionModal
                                    }
                                >
                                    Annuler
                                </button>


                                <button
                                    className="btn btn-success"
                                    onClick={
                                        savePromotion
                                    }
                                >
                                    Enregistrer
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default Products;