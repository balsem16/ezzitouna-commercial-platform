import { useEffect, useState } from "react";

function StockMovement() {

    const [movements, setMovements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);

    const [form, setForm] = useState({
        productId: "",
        type: "ADDED",
        quantity: "",
        reason: ""
    });


    // =========================================================
    // BACKEND URL
    // =========================================================

    const API_URL = "http://localhost:8081";


    // =========================================================
    // GET STOCK HISTORY
    // =========================================================

    const loadMovements = async () => {

        try {

            setLoading(true);
            setError("");

            const token =
                localStorage.getItem("token");

            const response = await fetch(
                `${API_URL}/stock/history`,
                {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );


            if (!response.ok) {

                const message =
                    await response.text();

                throw new Error(
                    message ||
                    `Erreur HTTP ${response.status}`
                );

            }


            const data =
                await response.json();

            setMovements(data);

        }
        catch (err) {

            console.error(
                "Erreur chargement stock :",
                err
            );

            setError(
                err.message ||
                "Erreur lors du chargement de l'historique."
            );

        }
        finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        loadMovements();

    }, []);


    // =========================================================
    // FORM CHANGE
    // =========================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));

    };


    // =========================================================
    // ADD MOVEMENT
    // =========================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");


        if (
            !form.productId ||
            !form.quantity
        ) {

            setError(
                "Veuillez remplir le produit et la quantité."
            );

            return;

        }


        if (Number(form.quantity) <= 0) {

            setError(
                "La quantité doit être supérieure à 0."
            );

            return;

        }


        try {

            const token =
                localStorage.getItem("token");


            const params =
                new URLSearchParams();

            params.append(
                "productId",
                form.productId
            );

            params.append(
                "type",
                form.type
            );

            params.append(
                "quantity",
                form.quantity
            );


            if (form.reason.trim()) {

                params.append(
                    "reason",
                    form.reason.trim()
                );

            }


            const response =
                await fetch(
                    `${API_URL}/stock/movement?${params.toString()}`,
                    {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );


            if (!response.ok) {

                const message =
                    await response.text();

                throw new Error(
                    message ||
                    `Erreur HTTP ${response.status}`
                );

            }


            // Reset form

            setForm({
                productId: "",
                type: "ADDED",
                quantity: "",
                reason: ""
            });


            setShowForm(false);


            // Reload history

            await loadMovements();

        }
        catch (err) {

            console.error(
                "Erreur ajout mouvement :",
                err
            );

            setError(
                err.message ||
                "Erreur lors de l'ajout du mouvement."
            );

        }

    };


    // =========================================================
    // DELETE MOVEMENT
    // =========================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Voulez-vous supprimer ce mouvement ?"
            );


        if (!confirmed) {

            return;

        }


        try {

            const token =
                localStorage.getItem("token");


            const response =
                await fetch(
                    `${API_URL}/stock/movement/${id}`,
                    {
                        method: "DELETE",
                        headers: {
                            "Authorization": `Bearer ${token}`
                        }
                    }
                );


            if (!response.ok) {

                const message =
                    await response.text();

                throw new Error(
                    message ||
                    `Erreur HTTP ${response.status}`
                );

            }


            await loadMovements();

        }
        catch (err) {

            console.error(
                "Erreur suppression :",
                err
            );

            setError(
                err.message ||
                "Impossible de supprimer le mouvement."
            );

        }

    };


    // =========================================================
    // FORMAT DATE
    // =========================================================

    const formatDate = (date) => {

        if (!date) {

            return "-";

        }

        return new Date(date).toLocaleString(
            "fr-FR"
        );

    };


    // =========================================================
    // MOVEMENT LABEL
    // =========================================================

    const getTypeLabel = (type) => {

        switch (type) {

            case "ADDED":
                return "Added";

            case "SOLD":
                return "Sold";

            case "DAMAGED":
                return "Damaged";

            case "RETURNED":
                return "Returned";

            case "ADJUSTED":
                return "Adjusted";

            default:
                return type;

        }

    };


    // =========================================================
    // MOVEMENT STYLE
    // =========================================================

    const getTypeClass = (type) => {

        switch (type) {

            case "ADDED":
            case "RETURNED":
                return "text-success fw-bold";

            case "SOLD":
                return "text-danger fw-bold";

            case "DAMAGED":
                return "text-warning fw-bold";

            case "ADJUSTED":
                return "text-primary fw-bold";

            default:
                return "fw-bold";

        }

    };


    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {

        return (

            <div className="container-fluid">

                <h2 className="mb-4">
                    Stock Management
                </h2>

                <p>
                    Loading stock history...
                </p>

            </div>

        );

    }


    // =========================================================
    // PAGE
    // =========================================================

    return (

        <div className="container-fluid">


            {/* HEADER */}

            <div
                className="d-flex justify-content-between align-items-center mb-4"
            >

                <div>

                    <h2 className="mb-1">
                        Stock Management
                    </h2>

                    <p className="text-muted mb-0">
                        Manage stock movements and history.
                    </p>

                </div>


                <button
                    className="btn btn-primary"
                    onClick={() =>
                        setShowForm(!showForm)
                    }
                >

                    {showForm
                        ? "Close"
                        : "+ Stock Movement"
                    }

                </button>

            </div>


            {/* ERROR */}

            {error && (

                <div
                    className="alert alert-danger"
                    role="alert"
                >

                    {error}

                </div>

            )}


            {/* FORM */}

            {showForm && (

                <div className="card shadow-sm mb-4">

                    <div className="card-body">

                        <h5 className="card-title mb-4">
                            Add Stock Movement
                        </h5>


                        <form onSubmit={handleSubmit}>

                            <div className="row">


                                {/* PRODUCT */}

                                <div className="col-md-3 mb-3">

                                    <label className="form-label">
                                        Product ID
                                    </label>

                                    <input
                                        type="number"
                                        name="productId"
                                        className="form-control"
                                        value={form.productId}
                                        onChange={handleChange}
                                        min="1"
                                        required
                                    />

                                </div>


                                {/* TYPE */}

                                <div className="col-md-3 mb-3">

                                    <label className="form-label">
                                        Movement Type
                                    </label>

                                    <select
                                        name="type"
                                        className="form-select"
                                        value={form.type}
                                        onChange={handleChange}
                                    >

                                        <option value="ADDED">
                                            Added
                                        </option>

                                        <option value="SOLD">
                                            Sold
                                        </option>

                                        <option value="DAMAGED">
                                            Damaged
                                        </option>

                                        <option value="RETURNED">
                                            Returned
                                        </option>

                                        <option value="ADJUSTED">
                                            Adjusted
                                        </option>

                                    </select>

                                </div>


                                {/* QUANTITY */}

                                <div className="col-md-3 mb-3">

                                    <label className="form-label">
                                        Quantity
                                    </label>

                                    <input
                                        type="number"
                                        name="quantity"
                                        className="form-control"
                                        value={form.quantity}
                                        onChange={handleChange}
                                        min="1"
                                        required
                                    />

                                </div>


                                {/* REASON */}

                                <div className="col-md-3 mb-3">

                                    <label className="form-label">
                                        Reason
                                    </label>

                                    <input
                                        type="text"
                                        name="reason"
                                        className="form-control"
                                        value={form.reason}
                                        onChange={handleChange}
                                        placeholder="Optional"
                                    />

                                </div>

                            </div>


                            <button
                                type="submit"
                                className="btn btn-success"
                            >
                                Save Movement
                            </button>

                        </form>

                    </div>

                </div>

            )}


            {/* HISTORY */}

            <div className="card shadow-sm">

                <div className="card-body">

                    <div
                        className="d-flex justify-content-between align-items-center mb-3"
                    >

                        <h5 className="mb-0">
                            Stock History
                        </h5>

                        <span className="badge bg-secondary">
                            {movements.length} movements
                        </span>

                    </div>


                    {movements.length === 0 ? (

                        <div className="text-center py-5">

                            <h5>
                                No stock movements
                            </h5>

                            <p className="text-muted">
                                Stock history will appear here.
                            </p>

                        </div>

                    ) : (

                        <div className="table-responsive">

                            <table className="table table-hover align-middle">

                                <thead className="table-dark">

                                    <tr>

                                        <th>Date</th>

                                        <th>Product</th>

                                        <th>Type</th>

                                        <th>Quantity</th>

                                        <th>Stock After</th>

                                        <th>Reason</th>

                                        <th>Admin</th>

                                        <th>Action</th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {movements.map(
                                        (movement) => (

                                            <tr
                                                key={
                                                    movement.id
                                                }
                                            >

                                                <td>
                                                    {
                                                        formatDate(
                                                            movement.movementDate
                                                        )
                                                    }
                                                </td>


                                                <td>

                                                    <strong>
                                                        {
                                                            movement.product?.name ||
                                                            "Unknown Product"
                                                        }
                                                    </strong>

                                                    <br />

                                                    <small className="text-muted">
                                                        ID: {
                                                            movement.product?.id ||
                                                            "-"
                                                        }
                                                    </small>

                                                </td>


                                                <td>

                                                    <span
                                                        className={
                                                            getTypeClass(
                                                                movement.type
                                                            )
                                                        }
                                                    >

                                                        {
                                                            getTypeLabel(
                                                                movement.type
                                                            )
                                                        }

                                                    </span>

                                                </td>


                                                <td>

                                                    <span
                                                        className={
                                                            movement.quantity > 0
                                                                ? "text-success fw-bold"
                                                                : "text-danger fw-bold"
                                                        }
                                                    >

                                                        {
                                                            movement.quantity > 0
                                                                ? "+"
                                                                : ""
                                                        }

                                                        {
                                                            movement.quantity
                                                        }

                                                    </span>

                                                </td>


                                                <td>

                                                    <strong>
                                                        {
                                                            movement.stockAfter
                                                        }
                                                    </strong>

                                                </td>


                                                <td>
                                                    {
                                                        movement.reason ||
                                                        "-"
                                                    }
                                                </td>


                                                <td>

                                                    {
                                                        movement.admin?.username ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    <button
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() =>
                                                            handleDelete(
                                                                movement.id
                                                            )
                                                        }
                                                    >

                                                        Delete

                                                    </button>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>

            </div>

        </div>

    );

}

export default StockMovement;