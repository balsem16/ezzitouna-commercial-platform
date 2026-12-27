import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WhatsAppFloat from "../components/WhatsAppFloat";
import ChatWidget from "../components/chat/ChatWidget";


function ClientLayout({ children }) {

    return (
        <>
            <Navbar />
            <main>{children}</main>
            <Footer />
            <WhatsAppFloat />
            <ChatWidget />
        </>
    );
}


export default ClientLayout;
