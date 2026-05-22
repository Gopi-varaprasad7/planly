import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Demo mode: no real auth. Visiting /auth jumps straight into the app.
export default function AuthPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/app", { replace: true });
  }, [navigate]);
  return null;
}
