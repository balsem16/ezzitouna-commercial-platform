import { useEffect, useState } from "react";
import api from "../../api/axios";

function Orders() {

    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showDetails, setShowDetails] = useState(false);

    useEffect(() => {
        loadOrders();
    }, []);


    // =========================
    // LOAD ORDERS
    // =========================

    const loadOrders = async () => {

        try {

            const response = await api.get("/orders");

            setOrders(response.data);

        } catch (error) {

            console.log(error);

        }

    };


    // =========================
    // TAKE ORDER
    // =========================

    const takeOrder = async (id) => {

        if (!window.confirm("Prendre cette commande ?")) {
            return;
        }

        try {

            await api.put(
                `/orders/${id}/take`
            );

            alert("Commande prise avec succès");

            loadOrders();

        } catch (error) {

            console.log(error);

            const message =
                error.response?.data?.message ||
                error.response?.data ||
                "Erreur lors de la prise de commande";

            alert(message);

        }

    };


    // =========================
    // UPDATE STATUS
    // =========================

    // =========================
// UPDATE STATUS
// =========================

const updateStatus = async (id, status) => {

    try {

        let url = `/orders/${id}/status?status=${status}`;

        // Si l'utilisateur choisit ANNULÉE
        if (status === "ANNULEE") {
            
            url += "&cancellationReason=Aucune raison";
        }

        await api.put(url);

        alert("Statut mis à jour avec succès.");

        loadOrders();

    } 
    catch (error) {

    console.log(error);

    console.log("Status :", error.response?.status);
    console.log("Data :", error.response?.data);

    alert(
        typeof error.response?.data === "string"
            ? error.response.data
            : error.response?.data?.message || "Erreur lors de la mise à jour du statut."
    );

    loadOrders();

}

};

    // =========================
    // DELETE ORDER
    // =========================

    const deleteOrder = async (id) => {

        if (!window.confirm("Delete this order ?")) {
            return;
        }

        try {

            await api.delete(`/orders/${id}`);

            alert("Order deleted successfully");

            loadOrders();

        } catch (error) {

            console.log(error);

            alert("Error deleting order");

        }

    };


    // =========================
    // SHOW DETAILS
    // =========================

    const showOrderDetails = (order) => {

        setSelectedOrder(order);
        setShowDetails(true);

    };


    // =========================
    // STATUS STYLE
    // =========================

    const getStatusClass = (status) => {

        switch (status) {

            case "EN_ATTENTE":
                return "bg-warning text-dark";

            case "EN_PREPARATION":
                return "bg-primary";

            case "EXPEDIEE":
                return "bg-info text-dark";

            case "LIVREE":
                return "bg-success";

            case "ANNULEE":
                return "bg-danger";

            default:
                return "bg-secondary";

        }

    };


    return (

        <div>

            {/* =========================
                TITLE
            ========================= */}

            <div className="d-flex justify-content-between mb-4">

                <h2>
                    Orders
                </h2>

            </div>


            {/* =========================
                ORDERS TABLE
            ========================= */}

            <div className="table-responsive">

                <table className="table table-bordered table-hover">

                    <thead className="table-dark">

                        <tr>

                            <th>ID</th>

                            <th>Client</th>

                            <th>Phone</th>

                            <th>Email</th>

                            <th>Address</th>

                            <th>Date</th>

                            <th>Status</th>

                            <th>Admin responsable</th>

                            <th>Products</th>

                            <th>Actions</th>

                        </tr>

                    </thead>


                    <tbody>

                        {orders.length > 0 ? (

                            orders.map((order) => (

                                <tr key={order.id}>

                                    {/* ID */}

                                    <td>
                                        {order.id}
                                    </td>


                                    {/* CLIENT */}

                                    <td>
                                        {order.nom} {order.prenom}
                                    </td>


                                    {/* PHONE */}

                                    <td>
                                        {order.telephone}
                                    </td>


                                    {/* EMAIL */}

                                    <td>
                                        {order.email}
                                    </td>


                                    {/* ADDRESS */}

                                    <td>
                                        {order.adresseLivraison}
                                    </td>


                                    {/* DATE */}

                                    <td>

                                        {order.dateCommande
                                            ? new Date(
                                                order.dateCommande
                                            ).toLocaleDateString()
                                            : "-"
                                        }

                                    </td>


                                    {/* STATUS */}

                                    <td>

                                        <span
                                            className={
                                                "badge mb-2 " +
                                                getStatusClass(
                                                    order.status
                                                )
                                            }
                                        >
                                            {order.status}
                                        </span>


                                        <select
                                            className="form-select"
                                            value={order.status}
                                            onChange={(e) =>
                                                updateStatus(
                                                    order.id,
                                                    e.target.value
                                                )
                                            }
                                        >

                                            <option value="EN_ATTENTE">
                                                EN_ATTENTE
                                            </option>

                                            <option value="EN_PREPARATION">
                                                EN_PREPARATION
                                            </option>

                                            <option value="EXPEDIEE">
                                                EXPEDIEE
                                            </option>

                                            <option value="LIVREE">
                                                LIVREE
                                            </option>

                                            <option value="ANNULEE">
                                                ANNULEE
                                            </option>

                                        </select>

                                    </td>


                                    {/* =========================
                                        ADMIN RESPONSABLE
                                    ========================= */}

                                    <td>

                                        {order.admin ? (

                                            <div>

                                                <span className="badge bg-success">

                                                    {order.admin.username}

                                                </span>

                                            </div>

                                        ) : (

                                            <button
                                                className="btn btn-warning btn-sm"
                                                onClick={() =>
                                                    takeOrder(order.id)
                                                }
                                            >
                                                Prendre la commande
                                            </button>

                                        )}

                                    </td>


                                    {/* PRODUCTS */}

                                    <td>

                                        {order.items?.map((item) => (

                                            <div key={item.id}>

                                                {item.product?.name}
                                                {" x "}
                                                {item.quantity}

                                            </div>

                                        ))}

                                    </td>


                                    {/* ACTIONS */}

                                    <td>

                                        <button
                                            className="btn btn-primary btn-sm me-2"
                                            onClick={() =>
                                                showOrderDetails(order)
                                            }
                                        >
                                            Details
                                        </button>


                                        <button
                                            className="btn btn-danger btn-sm"
                                            onClick={() =>
                                                deleteOrder(order.id)
                                            }
                                        >
                                            Delete
                                        </button>

                                    </td>

                                </tr>

                            ))

                        ) : (

                            <tr>

                                <td
                                    colSpan="10"
                                    className="text-center"
                                >
                                    No orders found
                                </td>

                            </tr>

                        )}

                    </tbody>

                </table>

            </div>


            {/* =========================
                DETAILS MODAL
            ========================= */}

            {showDetails && selectedOrder && (

                <div
                    className="modal d-block"
                    style={{
                        backgroundColor: "rgba(0,0,0,0.5)"
                    }}
                >

                    <div className="modal-dialog">

                        <div className="modal-content">


                            {/* HEADER */}

                            <div className="modal-header">

                                <h5>
                                    Order #{selectedOrder.id}
                                </h5>

                                <button
                                    className="btn-close"
                                    onClick={() =>
                                        setShowDetails(false)
                                    }
                                ></button>

                            </div>


                            {/* BODY */}

                            <div className="modal-body">

                                <h6>
                                    Client Information
                                </h6>


                                <p>
                                    <strong>Name :</strong>{" "}
                                    {selectedOrder.nom}{" "}
                                    {selectedOrder.prenom}
                                </p>


                                <p>
                                    <strong>Phone :</strong>{" "}
                                    {selectedOrder.telephone}
                                </p>


                                <p>
                                    <strong>Email :</strong>{" "}
                                    {selectedOrder.email}
                                </p>


                                <p>
                                    <strong>Address :</strong>{" "}
                                    {selectedOrder.adresseLivraison}
                                </p>


                                <hr />


                                {/* ADMIN */}

                                <h6>
                                    Admin responsable
                                </h6>


                                {selectedOrder.admin ? (

                                    <p>

                                        <strong>
                                            Admin :
                                        </strong>{" "}

                                        {
                                            selectedOrder.admin.username
                                        }

                                    </p>

                                ) : (

                                    <p className="text-warning">

                                        Cette commande
                                        n'est pas encore prise.

                                    </p>

                                )}


                                <hr />


                                {/* PRODUCTS */}

                                <h6>
                                    Products
                                </h6>


                                {selectedOrder.items?.map(
                                    (item) => (

                                        <div key={item.id}>

                                            {item.product?.name}
                                            {" x "}
                                            {item.quantity}

                                        </div>

                                    )
                                )}


                                <hr />


                                {/* TOTAL */}

                                <p>

                                    <strong>
                                        Total :
                                    </strong>{" "}

                                    {selectedOrder.total ?? 0}
                                    {" DT"}

                                </p>


                                <hr />


                                {/* STATUS */}

                                <h6>

                                    Status :{" "}
                                    {selectedOrder.status}

                                </h6>

                            </div>


                            {/* FOOTER */}

                            <div className="modal-footer">

                                <button
                                    className="btn btn-secondary"
                                    onClick={() =>
                                        setShowDetails(false)
                                    }
                                >
                                    Close
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default Orders;