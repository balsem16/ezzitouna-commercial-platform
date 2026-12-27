import { useEffect, useState } from "react";
import api from "../../api/axios";

function Categories() {

    const [categories, setCategories] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [newCategory, setNewCategory] = useState({
        name: "",
        description: ""
    });

    // =========================
    // LOAD CATEGORIES
    // =========================

    const loadCategories = async () => {
        try {
            const response = await api.get("/categories");
            setCategories(response.data);
        } catch (error) {
            console.log(error);
        }
    };

    // =========================
    // ADD CATEGORY
    // =========================
    const saveCategory = async () => {

        if (!newCategory.name.trim()) {
            alert("Please enter a category name");
            return;
        }

        try {

            await api.post("/categories", {
                name: newCategory.name,
                description: newCategory.description
            });

            alert("Category added successfully");

            closeModal();
            loadCategories();

        } catch (error) {

            console.log(error);

            if (error.response) {
                alert(
                    error.response.data.message ||
                    error.response.data ||
                    "Error adding category"
                );
            } else {
                alert("Server error");
            }
        }
    };

    // =========================
    // UPDATE CATEGORY
    // =========================
    const updateCategory = async () => {

        if (!newCategory.name.trim()) {
            alert("Please enter a category name");
            return;
        }

        try {

            await api.put(`/categories/${editingId}`, {
                name: newCategory.name,
                description: newCategory.description
            });

            alert("Category updated successfully");

            closeModal();
            loadCategories();

        } catch (error) {

            console.log(error);

            if (error.response) {
                alert(
                    error.response.data.message ||
                    error.response.data ||
                    "Error updating category"
                );
            } else {
                alert("Server error");
            }
        }
    };

    // =========================
    // DELETE CATEGORY
    // =========================
    const deleteCategory = async (id) => {

        const confirmDelete = window.confirm(
            "Are you sure you want to delete this category?"
        );

        if (!confirmDelete) return;

        try {

            await api.delete(`/categories/${id}`);

            alert("Category deleted successfully");

            loadCategories();

        } catch (error) {

            console.log(error);

            if (error.response) {
                alert(
                    error.response.data.message ||
                    error.response.data ||
                    "Error deleting category"
                );
            } else {
                alert("Server error");
            }
        }
    };

    // =========================
    // OPEN ADD MODAL
    // =========================
    const openAddModal = () => {

        setEditingId(null);

        setNewCategory({
            name: "",
            description: ""
        });

        setShowModal(true);
    };

    // =========================
    // OPEN EDIT MODAL
    // =========================
    const openEditModal = (category) => {

        setEditingId(category.id);

        setNewCategory({
            name: category.name,
            description: category.description || ""
        });

        setShowModal(true);
    };

    // =========================
    // CLOSE MODAL
    // =========================
    const closeModal = () => {

        setShowModal(false);

        setEditingId(null);

        setNewCategory({
            name: "",
            description: ""
        });
    };

    // Chargement initial, lancé juste après le premier affichage
    useEffect(() => {
        const timer = setTimeout(() => { loadCategories(); }, 0);
        return () => clearTimeout(timer);
    }, []);

    return (

        <div>

            {/* =========================
                HEADER
            ========================= */}

            <div className="d-flex justify-content-between align-items-center mb-4">

                <h2>Catégories</h2>

                <button
                    className="btn btn-success"
                    onClick={openAddModal}
                >
                    Ajouter une catégorie
                </button>

            </div>


            {/* =========================
                TABLE
            ========================= */}

            <div className="table-responsive">

                <table className="table table-bordered table-hover">

                    <thead className="table-dark">

                        <tr>

                            <th>ID</th>

                            <th>Name</th>

                            <th>Description</th>

                            <th style={{ width: "180px" }}>
                                Actions
                            </th>

                        </tr>

                    </thead>


                    <tbody>

                        {categories.length > 0 ? (

                            categories.map((category) => (

                                <tr key={category.id}>

                                    <td>
                                        {category.id}
                                    </td>

                                    <td>
                                        {category.name}
                                    </td>

                                    <td>
                                        {category.description}
                                    </td>

                                    <td>

                                        <button
                                            className="btn btn-warning btn-sm me-2"
                                            onClick={() =>
                                                openEditModal(category)
                                            }
                                        >
                                            Modifier
                                        </button>

                                        <button
                                            className="btn btn-danger btn-sm"
                                            onClick={() =>
                                                deleteCategory(category.id)
                                            }
                                        >
                                            Supprimer
                                        </button>

                                    </td>

                                </tr>

                            ))

                        ) : (

                            <tr>

                                <td
                                    colSpan="4"
                                    className="text-center"
                                >
                                    No categories found
                                </td>

                            </tr>

                        )}

                    </tbody>

                </table>

            </div>


            {/* =========================
                MODAL
            ========================= */}

            {showModal && (

                <div
                    className="modal d-block"
                    style={{
                        backgroundColor: "rgba(0,0,0,0.5)"
                    }}
                >

                    <div className="modal-dialog">

                        <div className="modal-content">


                            {/* MODAL HEADER */}

                            <div className="modal-header">

                                <h5 className="modal-title">

                                    {editingId
                                        ? "Edit Category"
                                        : "Add Category"}

                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={closeModal}
                                ></button>

                            </div>


                            {/* MODAL BODY */}

                            <div className="modal-body">

                                <div className="mb-3">

                                    <label className="form-label">
                                        Category Name
                                    </label>

                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Category Name"
                                        value={newCategory.name}
                                        onChange={(e) =>
                                            setNewCategory({
                                                ...newCategory,
                                                name: e.target.value
                                            })
                                        }
                                    />

                                </div>


                                <div className="mb-3">

                                    <label className="form-label">
                                        Description
                                    </label>

                                    <textarea
                                        className="form-control"
                                        rows="4"
                                        placeholder="Description"
                                        value={newCategory.description}
                                        onChange={(e) =>
                                            setNewCategory({
                                                ...newCategory,
                                                description: e.target.value
                                            })
                                        }
                                    />

                                </div>

                            </div>


                            {/* MODAL FOOTER */}

                            <div className="modal-footer">

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeModal}
                                >
                                    Annuler
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-success"
                                    onClick={
                                        editingId
                                            ? updateCategory
                                            : saveCategory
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

        </div>
    );
}

export default Categories;