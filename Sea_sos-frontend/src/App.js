import "./assets/scss/hope-ui.scss";
import "./assets/scss/customizer.scss";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { setSetting } from "./store/setting/actions";
import { initializeAuth } from "./store/authSlice";
import AppLoader from "./components/AppLoader";
import { SocketProvider } from "./context/SocketContext";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
function App({ children }) {
  const dispatch = useDispatch();
  const authChecked = useSelector(state => state.auth.authChecked);
  const [fadeOut, setFadeOut] = useState(false);
  
  useEffect(() => {
    dispatch(setSetting());
    dispatch(initializeAuth());
  }, [dispatch]);

  useEffect(() => {
    if (authChecked) {
      setFadeOut(true);
      const timer = setTimeout(() => setFadeOut(false), 500);
      return () => clearTimeout(timer);
    }
  }, [authChecked]);

  if (!authChecked || fadeOut) {
    return (
      <>
      <div className={`app-loader ${!authChecked ? "" : "fade-out"}`}>
        <AppLoader text="Initialisation de la session..." />
      </div>
      </>
    );
  }
  return (
  <SocketProvider>

  <div className="App">
        <ToastContainer />
    {children}
  </div>
    </SocketProvider>
    );
}
export default App;



