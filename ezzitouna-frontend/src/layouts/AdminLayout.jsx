import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

function AdminLayout({ children }) {

    return (
        <>
            <Navbar />

            <Sidebar />

            <main className="admin-content">
                {children}
            </main>
        </>
    );

}

export default AdminLayout;