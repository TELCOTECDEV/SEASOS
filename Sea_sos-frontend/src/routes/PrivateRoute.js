import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

const PrivateRoute = ({ element }) => {
  const { isAuthenticated, authChecked } = useSelector(state => state.auth);

  if (!authChecked) {   
    return <div>Loading...</div>;
  }

  return isAuthenticated ? element : <Navigate to="/auth/sign-in" replace />;
};

export default PrivateRoute;


