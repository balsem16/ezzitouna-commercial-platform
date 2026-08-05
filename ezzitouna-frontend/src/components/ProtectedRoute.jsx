import { Navigate, useLocation } from "react-router-dom";

function ProtectedRoute({
    children,
    roles = []
}) {

    const token = localStorage.getItem("token");
    const location = useLocation();


    // =========================
    // NO TOKEN
    // =========================

    if (!token) {

        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );

    }


    // =========================
    // GET ROLE FROM JWT
    // =========================

    let userRole = null;

    try {

        const payload = JSON.parse(
            atob(token.split(".")[1])
        );

        console.log("JWT PAYLOAD :", payload);

        userRole = payload.role;


        // =========================
        // REMOVE ROLE_ PREFIX
        // =========================

        if (
            userRole &&
            userRole.startsWith("ROLE_")
        ) {

            userRole = userRole.substring(5);

        }

        console.log("USER ROLE :", userRole);

    }
    catch (error) {

        console.log("Invalid token :", error);

        localStorage.removeItem("token");

        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }


    // =========================
    // CHECK ROLE
    // =========================

    if (roles.length > 0) {

        // No role found
        if (!userRole) {

            return (
                <Navigate
                    to="/login"
                    replace
                />
            );

        }


        // User doesn't have permission
        if (!roles.includes(userRole)) {

            return (
                <Navigate
                    to="/unauthorized"
                    replace
                />
            );

        }

    }


    // =========================
    // ACCESS GRANTED
    // =========================

    return children;

}

export default ProtectedRoute;

