import { Link, useNavigate, useLocation } from "react-router-dom";
import AuthService from "../services/AuthService";
import "./Sidebar.css";

import {
    FaHome,
    FaBox,
    FaTags,
    FaShoppingCart,
    FaWarehouse,
    FaPalette,
    FaUsers,
    FaHistory,
    FaClipboardList,
    FaSignOutAlt
} from "react-icons/fa";


function Sidebar() {


    const navigate = useNavigate();

    const location = useLocation();



    const logout = () => {

        AuthService.logout();

        navigate("/");

    };



    // =========================
    // GET ROLE JWT
    // =========================


    const token = localStorage.getItem("token");
    let role = null;
    try {
        if (token) {
            const payload = JSON.parse(atob(token.split(".")[1]));
            role = payload.role?.replace("ROLE_", "");
    }
} catch (error) {

    console.error("Erreur lors du décodage du token :", error);
}



    const menuItem = (path, label, icon) => (
    <Link
        to={path}
        className={`sidebar-link ${location.pathname === path ? "active" : ""}`}
    >
        <span className="icon">{icon}</span>
        <span>{label}</span>
    </Link>
);



    return (


        <aside className="sidebar">


            {/* LOGO */}

            <div className="sidebar-logo">


                <div className="logo-circle">

                    EC

                </div>


                <div>

                    <h4>
                        Ezzitouna
                    </h4>

                    <small>
                        Admin Panel
                    </small>

                </div>


            </div>





            <div className="menu">


                {
                    menuItem(
                        "/dashboard",
                        "Dashboard",
                        <FaHome/>
                    )
                }



                {
                    menuItem(
                        "/products",
                        "Products",
                        <FaBox/>
                    )
                }



                {
                    menuItem(
                        "/categories",
                        "Categories",
                        <FaTags/>
                    )
                }



                {
                    menuItem(
                        "/orders",
                        "Orders",
                        <FaShoppingCart/>
                    )
                }




                {
                    menuItem(
                        "/stock",
                        "Stock Management",
                        <FaWarehouse/>
                    )
                }





                {
                    menuItem(
                        "/customization",
                        "Customization",
                        <FaPalette/>
                    )
                }





                {
                    role==="SUPER_ADMIN" &&

                    <>


                    <hr/>


                    {
                        menuItem(
                            "/superadmin/users",
                            "Users",
                            <FaUsers/>
                        )
                    }



                    {
                        menuItem(
                            "/audit",
                            "Audit",
                            <FaClipboardList/>
                        )
                    }




                    {
                        menuItem(
                            "/superadmin/history",
                            "History",
                            <FaHistory/>
                        )
                    }



                    </>


                }



            </div>





            {/* USER AREA */}


            <div className="sidebar-footer">


                <button

                    className="logout-btn"

                    onClick={logout}

                >

                    <FaSignOutAlt/>

                    Logout


                </button>



            </div>




        </aside>


    )


}


export default Sidebar;

