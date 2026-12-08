import { Navigate, useLocation } from "react-router-dom";
import HomePage from "../features/home/pages";
// Lấy role của user từ localStorage hoặc JWT token
const getUserRole = (): string => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("token");
  if (!token) return "";
  try {
    const saved = localStorage.getItem("user");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.role) return String(parsed.role).toUpperCase();
    }
  } catch { /* Ignore invalid saved identity and use the next fallback. */ }
  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (payload?.role) return String(payload.role).toUpperCase();
    }
  } catch { /* Ignore invalid saved identity and use the next fallback. */ }
  return "";
};

// Route bảo vệ: Chỉ người dùng có token mới được phép truy cập
export const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("token");

  if (!token) {
    return <Navigate to={`/login?${new URLSearchParams({redirect:location.pathname+location.search})}`} replace />;
  }
  return <>{children}</>;
};

// Route công khai: Nếu đã đăng nhập, tự động chuyển hướng đúng theo role của mình
export const PublicOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("token");

  if (token) {
    const role = getUserRole();
    if (role === "ADMIN") {
      return <Navigate to="/admin" replace />;
    }
    if (role === "TEACHER") {
      return <Navigate to="/teacher" replace />;
    }
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// Route trang chủ: Điều hướng đúng role về portal của mình, sinh viên/khách xem trang chủ
export const HomeRoute = () => {
  const role = getUserRole();
  if (role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }
  if (role === "TEACHER") {
    return <Navigate to="/teacher" replace />;
  }
  return <HomePage />;
};
