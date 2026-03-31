import React, { useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";

function Deliver() {
  const [foodName, setFoodName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogout = () => { localStorage.clear(); window.location.reload(); };

  const handleSubmit = async () => {
    if (!foodName || !quantity || !location) { alert("Fill all fields"); return; }
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "https://foodbridge-backend-lott.onrender.com/api/food/create",
        { foodName, quantity, location },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Food submitted successfully");
      setFoodName("");
      setQuantity("");
      setLocation("");
    } catch (error) {
      alert("Error submitting food");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navLeft}>
          <span style={styles.navLogo}>🍱</span>
          <span style={styles.navBrand}>FoodBridge</span>
          <span style={styles.navRole}>🚗 Deliver</span>
        </div>
        <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
      </nav>

      <div style={styles.content}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          style={styles.card}
        >
          <div style={styles.cardTop}>
            <span style={styles.cardEmoji}>🚗</span>
            <div>
              <h2 style={styles.cardTitle}>Submit Food Delivery</h2>
              <p style={styles.cardSub}>Register food for delivery to those in need</p>
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Food Name</label>
            <input
              style={styles.input}
              placeholder="e.g. Rice, Curry, Bread..."
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Quantity</label>
            <input
              style={styles.input}
              placeholder="e.g. 10 packets, 5 kg..."
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Delivery Location</label>
            <input
              style={styles.input}
              placeholder="e.g. Shelter name, address..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Submitting..." : "🚀 Submit Delivery"}
          </button>
        </motion.div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
    fontFamily: "'Segoe UI', sans-serif",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 32px",
    background: "rgba(0,0,0,0.3)",
    backdropFilter: "blur(12px)",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  navLeft: { display: "flex", alignItems: "center", gap: "10px" },
  navLogo: { fontSize: "24px" },
  navBrand: { color: "#4ade80", fontWeight: "700", fontSize: "18px" },
  navRole: {
    background: "rgba(74,222,128,0.15)",
    color: "#4ade80",
    padding: "3px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
    border: "1px solid rgba(74,222,128,0.3)",
  },
  logoutBtn: {
    padding: "8px 18px",
    background: "rgba(239,68,68,0.15)",
    border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: "8px",
    color: "#f87171",
    cursor: "pointer",
    fontSize: "14px",
  },
  content: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "calc(100vh - 70px)",
    padding: "32px",
  },
  card: {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "24px",
    padding: "40px",
    width: "100%",
    maxWidth: "480px",
    boxShadow: "0 25px 50px rgba(0,0,0,0.4)",
  },
  cardTop: { display: "flex", alignItems: "center", gap: "16px", marginBottom: "28px" },
  cardEmoji: { fontSize: "40px" },
  cardTitle: { color: "#fff", fontSize: "20px", fontWeight: "600", margin: 0 },
  cardSub: { color: "rgba(255,255,255,0.45)", fontSize: "14px", margin: "4px 0 0 0" },
  field: { marginBottom: "18px" },
  label: { display: "block", color: "rgba(255,255,255,0.65)", fontSize: "13px", fontWeight: "500", marginBottom: "8px" },
  input: {
    width: "100%",
    padding: "12px 16px",
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: "10px",
    color: "#fff",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
  },
  btn: {
    width: "100%",
    padding: "14px",
    background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
    border: "none",
    borderRadius: "12px",
    color: "#fff",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "4px",
  },
};

export default Deliver;