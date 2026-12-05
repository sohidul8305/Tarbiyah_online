import { Navigate, useLocation } from "react-router-dom";

const TOKEN_KEY = "manager_token";

const ManagerRoute = ({ children }) => {
  const location = useLocation();

  const token =
    localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);

  if (!token) {
    return <Navigate to="/manager-login" state={{ from: location }} replace />;
  }

  return children;
};

export default ManagerRoute;
