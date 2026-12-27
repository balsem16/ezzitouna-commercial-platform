
import { useEffect, useState } from "react";
import api from "../../api/axios";

function Users() {

    const [users, setUsers] = useState([]);

    const [showAdminForm, setShowAdminForm] = useState(false);
    const [showSuperForm, setShowSuperForm] = useState(false);

    const [showEditForm, setShowEditForm] = useState(false);
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [showStats, setShowStats] = useState(false);

    const [selectedUser, setSelectedUser] = useState(null);

    const [stats, setStats] = useState({
        orders: 0,
        revenue: 0
    });

    const [newUser, setNewUser] = useState({
        username: "",
        email: "",
        password: ""
    });

    const [editUser, setEditUser] = useState({
        username: "",
        email: "",
        role: ""
    });

    const [newPassword, setNewPassword] = useState("");

    const token = localStorage.getItem("token");


    // =========================
    // GET ROLE FROM JWT
    // =========================

    let role = null;

    try {

        if (token) {

            const payload = JSON.parse(
                atob(token.split(".")[1])
            );

            role = payload.role;

            if (role && role.startsWith("ROLE_")) {
                role = role.substring(5);
            }
        }

    } catch (error) {

        console.log("Erreur lecture role :", error);

    }


    // =========================
    // LOAD USERS
    // =========================

    const loadUsers = async () => {

        try {

            const res = await api.get("/users", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setUsers(res.data);

        } catch (error) {

            console.log(
                "Erreur récupération utilisateurs :",
                error
            );

        }
    };


    // =========================
    // USE EFFECT
    // =========================



    // =========================
    // CREATE USER
    // =========================

    const createUser = async (type) => {

        try {

            await api.post(
                `/users/create-${type}`,
                newUser,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert("Utilisateur créé avec succès");

            setNewUser({
                username: "",
                email: "",
                password: ""
            });

            setShowAdminForm(false);
            setShowSuperForm(false);

            loadUsers();

        } catch (error) {

            console.log(
                "Erreur création utilisateur :",
                error
            );

            alert("Erreur création utilisateur");
        }
    };


    // =========================
    // DELETE USER
    // =========================

    const deleteUser = async (id) => {

        if (!window.confirm("Supprimer cet utilisateur ?")) {
            return;
        }

        try {

            await api.delete(
                `/users/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert("Utilisateur supprimé avec succès");

            loadUsers();

        } catch (error) {

            console.log(
                "Erreur suppression utilisateur :",
                error
            );

            alert("Erreur suppression utilisateur");
        }
    };


    // =========================
    // EDIT ADMIN
    // =========================

    const openEditForm = (user) => {

        setSelectedUser(user);

        setEditUser({
            username: user.username,
            email: user.email,
            role: user.role
        });

        setShowEditForm(true);
        setShowPasswordForm(false);
        setShowStats(false);
    };


    const updateUser = async () => {

        try {

            await api.put(
                `/users/${selectedUser.id}`,
                editUser,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert("Admin modifié avec succès");

            setShowEditForm(false);
            setSelectedUser(null);

            loadUsers();

        } catch (error) {

            console.log(
                "Erreur modification admin :",
                error
            );

            alert("Erreur modification admin");
        }
    };


    // =========================
    // CHANGE PASSWORD
    // =========================

    const openPasswordForm = (user) => {

        setSelectedUser(user);

        setNewPassword("");

        setShowPasswordForm(true);
        setShowEditForm(false);
        setShowStats(false);
    };


    const changePassword = async () => {

        if (!newPassword.trim()) {

            alert("Le nouveau mot de passe est obligatoire");

            return;
        }

        try {

            await api.put(
                `/users/${selectedUser.id}/password`,
                {
                    password: newPassword
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert("Mot de passe changé avec succès");

            setNewPassword("");

            setShowPasswordForm(false);
            setSelectedUser(null);

        } catch (error) {

            console.log(
                "Erreur changement mot de passe :",
                error
            );

            alert("Erreur changement mot de passe");
        }
    };


    // =========================
    // ACTIVATE / DEACTIVATE
    // =========================

    const toggleStatus = async (user) => {

        const action = user.active
            ? "désactiver"
            : "activer";

        if (
            !window.confirm(
                `Voulez-vous ${action} cet admin ?`
            )
        ) {
            return;
        }

        try {

            await api.put(
                `/users/${user.id}/toggle-status`,
                {},
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            alert(
                user.active
                    ? "Admin désactivé"
                    : "Admin activé"
            );

            loadUsers();

        } catch (error) {

            console.log(
                "Erreur changement statut :",
                error
            );

            alert("Erreur changement statut");
        }
    };


    // =========================
    // ADMIN STATISTICS
    // =========================

    const openStats = async (user) => {

        try {

            setSelectedUser(user);

            setShowStats(true);
            setShowEditForm(false);
            setShowPasswordForm(false);

            const response = await api.get(
                `/orders/admin/${user.id}/stats`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setStats({
                orders: response.data.orders,
                revenue: response.data.revenue
            });

        } catch (error) {

            console.log(
                "Erreur récupération statistiques :",
                error
            );

            alert("Erreur récupération statistiques");
        }
    };


    // =========================
    // HANDLE NEW USER INPUT
    // =========================

    const handleChange = (e) => {

        setNewUser({
            ...newUser,
            [e.target.name]: e.target.value
        });

    };


    // =========================
    // HANDLE EDIT INPUT
    // =========================

    const handleEditChange = (e) => {

        setEditUser({
            ...editUser,
            [e.target.name]: e.target.value
        });

    };


    // =========================
    // RETURN
    // =========================

    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadUsers(); }, 0);
        return () => clearTimeout(timer);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return (

        <div className="container mt-4">

            <h1 className="mb-4">
                Gestion Utilisateurs
            </h1>


            {/* =========================
                CREATE BUTTONS
            ========================= */}

            {role === "SUPER_ADMIN" && (

                <div className="mb-4">

                    <button
                        className="btn btn-primary me-2"
                        onClick={() => {

                            setShowAdminForm(!showAdminForm);

                            setShowSuperForm(false);

                            setShowEditForm(false);
                            setShowPasswordForm(false);
                            setShowStats(false);

                        }}
                    >
                        Créer Admin
                    </button>


                    <button
                        className="btn btn-dark"
                        onClick={() => {

                            setShowSuperForm(!showSuperForm);

                            setShowAdminForm(false);

                            setShowEditForm(false);
                            setShowPasswordForm(false);
                            setShowStats(false);

                        }}
                    >
                        Créer Super Admin
                    </button>

                </div>

            )}


            {/* =========================
                CREATE FORM
            ========================= */}

            {(showAdminForm || showSuperForm) && (

                <div className="card p-3 mb-4">

                    <h3>
                        {showSuperForm
                            ? "Créer un Super Admin"
                            : "Créer un Admin"
                        }
                    </h3>


                    <input
                        className="form-control mb-2"
                        type="text"
                        name="username"
                        placeholder="Username"
                        value={newUser.username}
                        onChange={handleChange}
                    />


                    <input
                        className="form-control mb-2"
                        type="email"
                        name="email"
                        placeholder="Email"
                        value={newUser.email}
                        onChange={handleChange}
                    />


                    <input
                        className="form-control mb-2"
                        type="password"
                        name="password"
                        placeholder="Password"
                        value={newUser.password}
                        onChange={handleChange}
                    />


                    <button
                        className="btn btn-success"
                        onClick={() =>
                            createUser(
                                showSuperForm
                                    ? "super-admin"
                                    : "admin"
                            )
                        }
                    >
                        Enregistrer
                    </button>

                </div>

            )}


            {/* =========================
                EDIT ADMIN
            ========================= */}

            {showEditForm && selectedUser && (

                <div className="card p-3 mb-4">

                    <h3>
                        ✏️ Modifier admin
                    </h3>

                    <input
                        className="form-control mb-2"
                        type="text"
                        name="username"
                        value={editUser.username}
                        onChange={handleEditChange}
                    />

                    <input
                        className="form-control mb-2"
                        type="email"
                        name="email"
                        value={editUser.email}
                        onChange={handleEditChange}
                    />

                    <button
                        className="btn btn-success me-2"
                        onClick={updateUser}
                    >
                        Enregistrer
                    </button>

                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowEditForm(false)}
                    >
                        Annuler
                    </button>

                </div>

            )}


            {/* =========================
                CHANGE PASSWORD
            ========================= */}

            {showPasswordForm && selectedUser && (

                <div className="card p-3 mb-4">

                    <h3>
                        🔐 Changer mot de passe
                    </h3>

                    <p>
                        Admin : <strong>
                            {selectedUser.username}
                        </strong>
                    </p>

                    <input
                        className="form-control mb-2"
                        type="password"
                        placeholder="Nouveau mot de passe"
                        value={newPassword}
                        onChange={(e) =>
                            setNewPassword(e.target.value)
                        }
                    />

                    <button
                        className="btn btn-success me-2"
                        onClick={changePassword}
                    >
                        Modifier
                    </button>

                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowPasswordForm(false)}
                    >
                        Annuler
                    </button>

                </div>

            )}


            {/* =========================
                ADMIN STATISTICS
            ========================= */}

            {showStats && selectedUser && (

                <div className="card p-3 mb-4">

                    <h3>
                        📊 Statistiques par admin
                    </h3>

                    <h5>
                        Admin : {selectedUser.username}
                    </h5>

                    <div className="row mt-3">

                        <div className="col-md-6">

                            <div className="card p-3">

                                <h6>
                                    Nombre de commandes
                                </h6>

                                <h2>
                                    {stats.orders}
                                </h2>

                            </div>

                        </div>


                        <div className="col-md-6">

                            <div className="card p-3">

                                <h6>
                                    Chiffre d'affaires
                                </h6>

                                <h2>
                                    {stats.revenue.toFixed(2)} DT
                                </h2>

                            </div>

                        </div>

                    </div>

                    <button
                        className="btn btn-secondary mt-3"
                        onClick={() => setShowStats(false)}
                    >
                        Fermer
                    </button>

                </div>

            )}


            {/* =========================
                USERS TABLE
            ========================= */}

            <div className="table-responsive">

                <table className="table table-bordered table-hover">

                    <thead className="table-dark">

                        <tr>

                            <th>ID</th>

                            <th>Username</th>

                            <th>Email</th>

                            <th>Role</th>

                            <th>Status</th>

                            <th>Actions</th>

                        </tr>

                    </thead>


                    <tbody>

                        {users.map((user) => (

                            <tr key={user.id}>

                                <td>
                                    {user.id}
                                </td>

                                <td>
                                    {user.username}
                                </td>

                                <td>
                                    {user.email}
                                </td>

                                <td>
                                    {user.role}
                                </td>

                                <td>

                                    {user.role === "ADMIN" ? (

                                        user.active ? (

                                            <span className="badge bg-success">
                                                Actif
                                            </span>

                                        ) : (

                                            <span className="badge bg-danger">
                                                Inactif
                                            </span>

                                        )

                                    ) : (

                                        <span className="badge bg-secondary">
                                            —
                                        </span>

                                    )}

                                </td>


                                <td>

                                    {/* ADMIN ACTIONS */}

                                    {user.role === "ADMIN" && role === "SUPER_ADMIN" && (

                                        <div className="d-flex flex-wrap gap-1">

                                            <button
                                                className="btn btn-warning btn-sm"
                                                onClick={() =>
                                                    openEditForm(user)
                                                }
                                            >
                                                ✏️ Modifier
                                            </button>


                                            <button
                                                className="btn btn-info btn-sm"
                                                onClick={() =>
                                                    openPasswordForm(user)
                                                }
                                            >
                                                🔐 Mot de passe
                                            </button>


                                            <button
                                                className={
                                                    user.active
                                                        ? "btn btn-danger btn-sm"
                                                        : "btn btn-success btn-sm"
                                                }
                                                onClick={() =>
                                                    toggleStatus(user)
                                                }
                                            >
                                                {user.active
                                                    ? "🔴 Désactiver"
                                                    : "🟢 Activer"
                                                }
                                            </button>


                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() =>
                                                    openStats(user)
                                                }
                                            >
                                                📊 Statistiques
                                            </button>


                                            <button
                                                className="btn btn-danger btn-sm"
                                                onClick={() =>
                                                    deleteUser(user.id)
                                                }
                                            >
                                                🗑️ Supprimer
                                            </button>

                                        </div>

                                    )}


                                    {/* SUPER ADMIN */}

                                    {user.role === "SUPER_ADMIN" && (

                                        <span>
                                            Aucun contrôle
                                        </span>

                                    )}

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </div>

    );

}

export default Users;

