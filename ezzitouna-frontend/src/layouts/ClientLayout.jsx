import Navbar from "../components/Navbar";
import Footer from "../components/Footer";


function ClientLayout({ children }) {


    return (

        <>

            <Navbar />


            <main>

                {children}

            </main>


            <Footer />


        </>

    );


}


export default ClientLayout;