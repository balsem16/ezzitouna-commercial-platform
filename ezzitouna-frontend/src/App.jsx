import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AppRouter from "./routes/AppRouter";
import ThemeSync from "./components/ThemeSync";

function App() {
    return (
        <>
            <ThemeSync />
            <AppRouter />
            <ToastContainer
                position="top-right"
                autoClose={3000}
                newestOnTop
                pauseOnFocusLoss={false}
            />
        </>
    );
}

export default App;
