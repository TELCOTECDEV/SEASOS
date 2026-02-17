import React, { Suspense } from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
// Bootstrap / CSS
import "bootstrap/dist/css/bootstrap.min.css";
import { store } from "./store"; // ✅ Utilisation de l'export nommé
import App from "./App";
import reportWebVitals from "./reportWebVitals";
// Route pour les pages d'auth (SignIn, ResetPwd)
import ProtectedAuthRoute from "./routes/ProtectedAuthRoute";
import AppLoader from "./components/AppLoader";

// Lazy loading des pages / composants
import PrivateRoute from "./routes/PrivateRoute"; // utilise le hook useSelector
const Default = React.lazy(() => import("./layouts/dashboard/default"));
const UserList = React.lazy(() => import("./views/dashboard/app/user-list"));
const BoatList = React.lazy(() => import("./views/dashboard/app/boat-list"));
const Recoverpw = React.lazy(() => import("./views/dashboard/auth/recoverpw"));
const Resetpwd = React.lazy(() => import("./views/dashboard/auth/resetpwd"));
const Error404 = React.lazy(() => import("./views/dashboard/errors/error404"));
const SignIn = React.lazy(() => import("./views/dashboard/auth/sign-in"));
const Dashboard = React.lazy(() => import("./views/dashboard/dashboard"));
const Google = React.lazy(() => import("./views/dashboard/maps/leafletMaps/google"));
const EmergenciesList = React.lazy(() => import("./views/dashboard/app/enclosed-missions-history"));
const CompletedReview = React.lazy(() => import("./views/dashboard/app/completed-emergencies-review"));
const OwnerKycReview = React.lazy(() => import("./views/dashboard/app/owner-kyc-review"));
const SeaAccessReview = React.lazy(() => import("./views/dashboard/app/sea-access-review"));
const OwnerBoatsAudit = React.lazy(() => import("./views/dashboard/app/owner-boats-audit"));
const ContactPage = React.lazy(() => import("./views/dashboard/app/contact"));
const Terms = React.lazy(() => import("./views/dashboard/app/terms"));
const router = createBrowserRouter(
  [
    {
  path: "/",
  element: <PrivateRoute element={<Default />} />,
  children: [
    { index: true, element: <Dashboard /> },
    { path: "dashboard", element: <Dashboard /> },
    { path: "map", element: <Google /> },                
    { path: "emergencies-history", element: <EmergenciesList /> },
    { path: "completed-review", element: <CompletedReview /> },
    { path: "owners-review", element: <OwnerKycReview /> },
    { path: "sea-access-review", element: <SeaAccessReview /> },
    { path: "owner-boats-audit", element: <OwnerBoatsAudit /> },
    { path: "user-list", element: <UserList /> },
    { path: "boat-list", element: <BoatList /> },
    {path: "terms", element: <Terms/>},
  ],
},
    // Auth routes
    { path: "auth/sign-in", element: <ProtectedAuthRoute element={<SignIn />} /> },
    { path: "auth/reset-password", element: <ProtectedAuthRoute element={<Recoverpw />} /> },
    { path: "resetpwd/:token", element: <ProtectedAuthRoute element={<Resetpwd />} /> },
    // 404
    { path: "*", element: <Error404 /> },
    {path:"contact", element: <ContactPage />},

  ],
  { basename: process.env.PUBLIC_URL ,
    future: { v7_startTransition: true } 
  },
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App>
          <Suspense fallback={<AppLoader text="Chargement du module..." />}>
          <RouterProvider router={router} />
         </Suspense>
      </App>
    </Provider>
  </React.StrictMode>
);

reportWebVitals();
