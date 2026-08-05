import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

// =====================
// LAYOUTS
// =====================

import ClientLayout from "../layouts/ClientLayout";
import AdminLayout from "../layouts/AdminLayout";

// =====================
// CLIENT
// =====================

import Landing from "../pages/client/Landing";
import Collection from "../pages/client/Collection";
import ProductDetails from "../pages/client/ProductDetails";
import Cart from "../pages/client/Cart";
import Checkout from "../pages/client/Checkout";
import ThankYou from "../pages/client/ThankYou";

// =====================
// NOS OFFRES
// =====================

import NosOffres from "../pages/client/NosOffres";

// =====================
// AUTH
// =====================

import Login from "../pages/auth/Login";

// =====================
// ADMIN
// =====================

import Dashboard from "../pages/admin/Dashboard";
import Products from "../pages/admin/Products";
import Categories from "../pages/admin/Categories";
import Orders from "../pages/admin/Orders";
import Users from "../pages/admin/Users";
import Customization from "../pages/admin/Customization";
import StockMovement from "../pages/admin/StockMovement";

// =====================
// SUPER ADMIN
// =====================

import SuperAdminUsers from "../pages/superadmin/Users";
import Audit from "../pages/superadmin/Audit";
import History from "../pages/superadmin/History";

// =====================
// SECURITY
// =====================

import ProtectedRoute from "../components/ProtectedRoute";


function AppRouter() {

    return (

        <BrowserRouter>

            <Routes>

                {/* =====================
                    DEFAULT
                ====================== */}

                <Route
                    path="/"
                    element={
                        <Navigate
                            to="/home"
                            replace
                        />
                    }
                />


                {/* =====================
                    CLIENT
                ====================== */}

                <Route
                    path="/home"
                    element={
                        <ClientLayout>
                            <Landing />
                        </ClientLayout>
                    }
                />

                <Route
                    path="/collection"
                    element={
                        <ClientLayout>
                            <Collection />
                        </ClientLayout>
                    }
                />

                {/* =====================
                    NOS OFFRES
                ====================== */}

                <Route
                    path="/nos-offres"
                    element={
                        <ClientLayout>
                            <NosOffres />
                        </ClientLayout>
                    }
                />


                <Route
                    path="/product/:id"
                    element={
                        <ClientLayout>
                            <ProductDetails />
                        </ClientLayout>
                    }
                />

                <Route
                    path="/cart"
                    element={
                        <ClientLayout>
                            <Cart />
                        </ClientLayout>
                    }
                />

                <Route
                    path="/checkout"
                    element={
                        <ClientLayout>
                            <Checkout />
                        </ClientLayout>
                    }
                />

                <Route
                    path="/thank-you"
                    element={
                        <ClientLayout>
                            <ThankYou />
                        </ClientLayout>
                    }
                />


                {/* =====================
                    AUTH
                ====================== */}

                <Route
                    path="/login"
                    element={
                        <Login />
                    }
                />


                {/* =====================
                    DASHBOARD
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Dashboard />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    PRODUCTS
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/products"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Products />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    CATEGORIES
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/categories"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Categories />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    ORDERS
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/orders"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Orders />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    STOCK MOVEMENT
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/stock"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <StockMovement />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    USERS
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/users"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Users />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    CUSTOMIZATION
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/customization"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Customization />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    SUPER ADMIN USERS
                    SUPER ADMIN ONLY
                ====================== */}

                <Route
                    path="/superadmin/users"
                    element={
                        <ProtectedRoute
                            roles={["SUPER_ADMIN"]}
                        >
                            <AdminLayout>
                                <SuperAdminUsers />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    AUDIT
                    SUPER ADMIN ONLY
                ====================== */}

                <Route
                    path="/audit"
                    element={
                        <ProtectedRoute
                            roles={["SUPER_ADMIN"]}
                        >
                            <AdminLayout>
                                <Audit />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    HISTORY
                    SUPER ADMIN ONLY
                ====================== */}

                <Route
                    path="/superadmin/history"
                    element={
                        <ProtectedRoute
                            roles={["SUPER_ADMIN"]}
                        >
                            <AdminLayout>
                                <History />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    UNAUTHORIZED
                ====================== */}

                <Route
                    path="/unauthorized"
                    element={

                        <div className="container mt-5 text-center">

                            <h2>
                                403 - Unauthorized
                            </h2>

                            <p>
                                You don't have permission
                                to access this page.
                            </p>

                            <button
                                className="btn btn-primary"
                                onClick={() =>
                                    window.location.href =
                                        "/dashboard"
                                }
                            >
                                Back to Dashboard
                            </button>

                        </div>

                    }
                />


                {/* =====================
                    404
                ====================== */}

                <Route
                    path="*"
                    element={

                        <div className="container mt-5 text-center">

                            <h2>
                                404 - Page Not Found
                            </h2>

                            <p className="text-muted">
                                The page you are looking for
                                does not exist.
                            </p>

                            <button
                                className="btn btn-primary"
                                onClick={() =>
                                    window.location.href =
                                        "/dashboard"
                                }
                            >
                                Back to Dashboard
                            </button>

                        </div>

                    }
                />

            </Routes>

        </BrowserRouter>

    );

}

export default AppRouter;



