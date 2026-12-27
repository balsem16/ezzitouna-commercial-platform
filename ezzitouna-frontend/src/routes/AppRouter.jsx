import { lazy, Suspense } from "react";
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
import ProtectedRoute from "../components/ProtectedRoute";
import RouteTitle from "../components/RouteTitle";

// =====================
// CLIENT
// =====================

const Landing = lazy(() => import("../pages/client/Landing"));
const Collection = lazy(() => import("../pages/client/Collection"));
const ProductDetails = lazy(() => import("../pages/client/ProductDetails"));
const Cart = lazy(() => import("../pages/client/Cart"));
const Checkout = lazy(() => import("../pages/client/Checkout"));
const ThankYou = lazy(() => import("../pages/client/ThankYou"));
const TrackOrder = lazy(() => import("../pages/client/TrackOrder"));
const Contact = lazy(() => import("../pages/client/Contact"));
const AccountAuth = lazy(() => import("../pages/client/AccountAuth"));
const MyAccount = lazy(() => import("../pages/client/MyAccount"));
const Favorites = lazy(() => import("../pages/client/Favorites"));

// =====================
// NOS OFFRES
// =====================

const NosOffres = lazy(() => import("../pages/client/NosOffres"));

// =====================
// AUTH
// =====================

const Login = lazy(() => import("../pages/auth/Login"));
const ForgotPassword = lazy(() => import("../pages/auth/PasswordPages").then(m => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import("../pages/auth/PasswordPages").then(m => ({ default: m.ResetPassword })));
const CourierPage = lazy(() => import("../pages/courier/CourierPage"));

// =====================
// ADMIN
// =====================

const Dashboard = lazy(() => import("../pages/admin/Dashboard"));
const Products = lazy(() => import("../pages/admin/Products"));
const Categories = lazy(() => import("../pages/admin/Categories"));
const Orders = lazy(() => import("../pages/admin/Orders"));
const OrderHistory = lazy(() => import("../pages/admin/OrderHistory"));
const Customization = lazy(() => import("../pages/admin/Customization"));
const StockMovement = lazy(() => import("../pages/admin/StockMovement"));
const Insights = lazy(() => import("../pages/admin/Insights"));
const Messages = lazy(() => import("../pages/admin/Messages"));
const Reviews = lazy(() => import("../pages/admin/Reviews"));
const Purchases = lazy(() => import("../pages/admin/Purchases"));
const Returns = lazy(() => import("../pages/admin/Returns"));
const Account = lazy(() => import("../pages/admin/Account"));
const Coupons = lazy(() => import("../pages/admin/Coupons"));
const Couriers = lazy(() => import("../pages/admin/Couriers"));

// =====================
// SUPER ADMIN
// =====================

const SuperAdminUsers = lazy(() => import("../pages/superadmin/Users"));
const Audit = lazy(() => import("../pages/superadmin/Audit"));
const History = lazy(() => import("../pages/superadmin/History"));

// =====================
// SECURITY
// =====================


const NotFound = lazy(() => import("../pages/NotFound"));


const PageLoader = () => (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "50vh" }}>
        <div className="spinner-border text-success" role="status" />
    </div>
);


function AppRouter() {

    return (

        <BrowserRouter>

            <RouteTitle />

            <Suspense fallback={<PageLoader />}>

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


                <Route
                    path="/suivi-commande"
                    element={
                        <ClientLayout>
                            <TrackOrder />
                        </ClientLayout>
                    }
                />


                <Route path="/compte" element={<ClientLayout><MyAccount /></ClientLayout>} />
                <Route path="/favoris" element={<ClientLayout><Favorites /></ClientLayout>} />
                <Route path="/compte/connexion" element={<ClientLayout><AccountAuth /></ClientLayout>} />

                <Route
                    path="/contact"
                    element={
                        <ClientLayout>
                            <Contact />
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

                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Page du livreur (lien secret, sans compte) */}
                <Route path="/livreur/:token" element={<CourierPage />} />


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
                    AI INSIGHTS
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/insights"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Insights />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                {/* =====================
                    ORDER HISTORY
                    ADMIN + SUPER ADMIN
                ====================== */}

                <Route
                    path="/orders/history"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <OrderHistory />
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
                        <Navigate
                            to="/superadmin/users"
                            replace
                        />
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


                <Route
                    path="/messages"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Messages />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/avis"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Reviews />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/achats"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Purchases />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/retours"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Returns />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/coupons"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Coupons />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/couriers"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Couriers />
                            </AdminLayout>
                        </ProtectedRoute>
                    }
                />


                <Route
                    path="/account"
                    element={
                        <ProtectedRoute>
                            <AdminLayout>
                                <Account />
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
                        <ClientLayout>
                            <NotFound
                                code="403"
                                title="Accès refusé"
                                message="Vous n'avez pas la permission d'accéder à cette page."
                            />
                        </ClientLayout>
                    }
                />


                {/* =====================
                    404
                ====================== */}

                <Route
                    path="*"
                    element={
                        <ClientLayout>
                            <NotFound />
                        </ClientLayout>
                    }
                />

            </Routes>

            </Suspense>

        </BrowserRouter>

    );

}

export default AppRouter;



