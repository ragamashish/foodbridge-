import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async () => {
    if (!email || !password) {
      alert("Fill all fields");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post("https://foodbridge-backend-lott.onrender.com/api/auth/login", { email, password });
      const { token, user } = res.data;
      localStorage.setItem("token", token);
      localStorage.setItem("role", user.role);
      // Backend sends user.id — store it as userId for Dashboard to use
      localStorage.setItem("userId", user.id || user._id);
      if (user.role === "restaurant") {
        navigate("/add-food");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Logo */}
        <div style={styles.logoWrap}>
          <div style={styles.logoIcon}>🍱</div>
          <h1 style={styles.logoText}>FoodBridge</h1>
          <p style={styles.tagline}>Connecting surplus to smiles</p>
        </div>

        <h2 style={styles.title}>Welcome back</h2>
        <p style={styles.subtitle}>Sign in to continue</p>

        <div style={styles.field}>
          <label style={styles.label}>Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleKeyDown}
            style={styles.input}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            style={styles.input}
          />
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "Signing in..." : "Sign In →"}
        </button>

        <p style={styles.footer}>
          Don't have an account?{" "}
          <Link to="/register" style={styles.link}>Create one</Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Segoe UI', sans-serif",
    padding: "20px",
  },
  card: {
    background: "rgba(255,255,255,0.06)",
    backdropFilter: "blur(20px)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "24px",
    padding: "48px 40px",
    width: "100%",
    maxWidth: "400px",
    boxShadow: "0 25px 50px rgba(0,0,0,0.4)",
  },
  logoWrap: {
    textAlign: "center",
    marginBottom: "32px",
  },
  logoIcon: {
    fontSize: "40px",
    marginBottom: "8px",
  },
  logoText: {
    color: "#4ade80",
    fontSize: "24px",
    fontWeight: "700",
    margin: "0 0 4px 0",
    letterSpacing: "-0.5px",
  },
  tagline: {
    color: "rgba(255,255,255,0.45)",
    fontSize: "13px",
    margin: 0,
  },
  title: {
    color: "#fff",
    fontSize: "22px",
    fontWeight: "600",
    margin: "0 0 4px 0",
  },
  subtitle: {
    color: "rgba(255,255,255,0.45)",
    fontSize: "14px",
    margin: "0 0 28px 0",
  },
  field: {
    marginBottom: "18px",
  },
  label: {
    display: "block",
    color: "rgba(255,255,255,0.65)",
    fontSize: "13px",
    fontWeight: "500",
    marginBottom: "8px",
    letterSpacing: "0.3px",
  },
  input: {
    width: "100%",
    padding: "12px 16px",
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: "12px",
    color: "#fff",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
  },
  btn: {
    width: "100%",
    padding: "14px",
    background: "linear-gradient(135deg, #22c55e, #16a34a)",
    border: "none",
    borderRadius: "12px",
    color: "#fff",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "8px",
    letterSpacing: "0.3px",
    transition: "transform 0.1s",
  },
  footer: {
    textAlign: "center",
    color: "rgba(255,255,255,0.45)",
    fontSize: "14px",
    marginTop: "24px",
    marginBottom: 0,
  },
  link: {
    color: "#4ade80",
    textDecoration: "none",
    fontWeight: "600",
  },
};

export default Login;