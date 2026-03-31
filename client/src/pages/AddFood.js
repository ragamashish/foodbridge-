import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";

// Reverse geocode coords → full English address
async function getAddressFromCoords(lat, lon) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=en&addressdetails=1`
  );
  const data = await res.json();
  const a = data.address || {};
  const parts = [
    a.house_number && a.road ? `${a.house_number} ${a.road}` : a.road || a.neighbourhood || a.suburb,
    a.city || a.town || a.village || a.county,
    a.state_district || a.district,
    a.state,
    a.postcode,
    a.country,
  ].filter(Boolean);
  return parts.join(", ");
}

// Search addresses (India biased, English)
async function searchAddress(query) {
  if (!query || query.length < 3) return [];
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=6&accept-language=en&countrycodes=in`
  );
  const data = await res.json();
  return data.map((item) => {
    const a = item.address || {};
    const parts = [
      a.house_number && a.road ? `${a.house_number} ${a.road}` : a.road || a.neighbourhood || a.suburb,
      a.city || a.town || a.village || a.county,
      a.state_district || a.district,
      a.state,
      a.postcode,
    ].filter(Boolean);
    return { label: parts.join(", "), full: item.display_name };
  });
}

// Reusable LocationInput component
function LocationInput({ value, onChange, placeholder = "Street, City, State..." }) {
  const [query, setQuery] = useState(value || "");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => { setQuery(value || ""); }, [value]);

  useEffect(() => {
    const handleClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowDropdown(false); };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleChange = (val) => {
    setQuery(val);
    onChange(val);
    clearTimeout(debounceRef.current);
    if (val.length >= 3) {
      debounceRef.current = setTimeout(async () => {
        const results = await searchAddress(val);
        setSuggestions(results);
        setShowDropdown(results.length > 0);
      }, 400);
    } else {
      setSuggestions([]);
      setShowDropdown(false);
    }
  };

  const handleSelect = (item) => {
    setQuery(item.label);
    onChange(item.label);
    setSuggestions([]);
    setShowDropdown(false);
  };

  const handleGPS = () => {
    if (!navigator.geolocation) { alert("Geolocation not supported by your browser"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const address = await getAddressFromCoords(pos.coords.latitude, pos.coords.longitude);
          setQuery(address);
          onChange(address);
          setSuggestions([]);
          setShowDropdown(false);
        } catch { alert("Could not fetch address. Please enter manually."); }
        finally { setLocating(false); }
      },
      () => { alert("Location access denied. Please allow location or enter manually."); setLocating(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <div style={styles.locationWrap}>
        <input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          style={styles.locationInput}
          autoComplete="off"
        />
        <button type="button" onClick={handleGPS} disabled={locating} style={styles.gpsBtn} title="Use my device location">
          {locating ? <span style={styles.spinner} /> : <span style={{ fontSize: "18px" }}>📍</span>}
        </button>
      </div>
      {locating && <p style={styles.locatingText}>📡 Detecting your location...</p>}
      {!locating && <p style={styles.hintText}>Tap 📍 for GPS or type to search your address</p>}
      {showDropdown && (
        <div style={styles.dropdown}>
          {suggestions.map((s, i) => (
            <div key={i} style={styles.dropdownItem} onMouseDown={() => handleSelect(s)}>
              <span style={{ marginRight: "8px", flexShrink: 0 }}>📍</span>
              <span style={styles.dropdownLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AddFood() {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [place, setPlace] = useState("");
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState([]);

  const handleLogout = () => { localStorage.clear(); window.location.reload(); };

  const handleAddFood = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) { alert("Login first as Restaurant"); return; }
    if (!name || !quantity || !place) { alert("Fill all fields"); return; }
    setLoading(true);
    try {
      const res = await axios.post(
        "https://foodbridge-backend-lott.onrender.com/api/food",
        { name, quantity, place },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAdded((prev) => [{ name, quantity, place, id: Date.now() }, ...prev]);
      setName(""); setQuantity(""); setPlace("");
      alert(res.data.message || "Food added successfully");
    } catch (err) {
      alert(err.response?.data?.message || "Error adding food");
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
          <span style={styles.navRole}>🍽️ Restaurant</span>
        </div>
        <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
      </nav>

      <div style={styles.content}>
        <div style={styles.layout}>
          <div style={styles.formSide}>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} style={styles.card}>
              <div style={styles.cardTop}>
                <span style={styles.cardEmoji}>➕</span>
                <div>
                  <h2 style={styles.cardTitle}>Donate Food</h2>
                  <p style={styles.cardSub}>List your surplus food for NGOs to claim</p>
                </div>
              </div>

              <form onSubmit={handleAddFood}>
                <div style={styles.field}>
                  <label style={styles.label}>Food Name *</label>
                  <input type="text" placeholder="e.g. Biryani, Chapati, Rice..." value={name} onChange={(e) => setName(e.target.value)} style={styles.input} required />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Quantity *</label>
                  <input type="text" placeholder="e.g. 20 plates, 5 kg..." value={quantity} onChange={(e) => setQuantity(e.target.value)} style={styles.input} required />
                </div>

                {/* Location with GPS + Search Dropdown */}
                <div style={styles.field}>
                  <label style={styles.label}>Pickup Location *</label>
                  <LocationInput value={place} onChange={setPlace} />
                </div>

                <button type="submit" disabled={loading} style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}>
                  {loading ? "Adding..." : "🍽️ Add Food Donation"}
                </button>
              </form>
            </motion.div>

            <div style={styles.tipsCard}>
              <h4 style={styles.tipsTitle}>💡 Tips for faster pickup</h4>
              <ul style={styles.tipsList}>
                <li>Tap 📍 for an accurate auto-detected address</li>
                <li>Or type your address in the box for suggestions</li>
                <li>Be specific about quantity (e.g. "15 plates" not "some")</li>
                <li>Add food name clearly so NGOs can plan ahead</li>
              </ul>
            </div>
          </div>

          <div style={styles.rightSide}>
            <h3 style={styles.recentTitle}>Recently Added</h3>
            {added.length === 0 ? (
              <div style={styles.emptyRight}>
                <span style={{ fontSize: "40px" }}>🥡</span>
                <p style={styles.emptyText}>Your food donations will appear here</p>
              </div>
            ) : (
              <div style={styles.recentList}>
                {added.map((item, i) => (
                  <motion.div key={item.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: i * 0.05 }} style={styles.recentCard}>
                    <span style={styles.recentEmoji}>🥘</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={styles.recentName}>{item.name}</p>
                      <p style={styles.recentInfo}>{item.quantity}</p>
                      <p style={{ ...styles.recentInfo, fontSize: "11px" }}>📍 {item.place}</p>
                    </div>
                    <span style={styles.liveTag}>✅ Listed</span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)", fontFamily: "'Segoe UI', sans-serif" },
  nav: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 32px", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255,255,255,0.08)", position: "sticky", top: 0, zIndex: 100 },
  navLeft: { display: "flex", alignItems: "center", gap: "10px" },
  navLogo: { fontSize: "24px" },
  navBrand: { color: "#4ade80", fontWeight: "700", fontSize: "18px" },
  navRole: { background: "rgba(74,222,128,0.15)", color: "#4ade80", padding: "3px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "600", border: "1px solid rgba(74,222,128,0.3)" },
  logoutBtn: { padding: "8px 18px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", color: "#f87171", cursor: "pointer", fontSize: "14px" },
  content: { padding: "32px", maxWidth: "1100px", margin: "0 auto" },
  layout: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px", alignItems: "start" },
  formSide: { display: "flex", flexDirection: "column", gap: "16px" },
  card: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "20px", padding: "32px" },
  cardTop: { display: "flex", alignItems: "center", gap: "16px", marginBottom: "28px" },
  cardEmoji: { fontSize: "36px" },
  cardTitle: { color: "#fff", fontSize: "20px", fontWeight: "600", margin: 0 },
  cardSub: { color: "rgba(255,255,255,0.45)", fontSize: "14px", margin: "4px 0 0 0" },
  field: { marginBottom: "18px" },
  label: { display: "block", color: "rgba(255,255,255,0.65)", fontSize: "13px", fontWeight: "500", marginBottom: "8px" },
  input: { width: "100%", padding: "12px 16px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "10px", color: "#fff", fontSize: "15px", outline: "none", boxSizing: "border-box" },
  locationWrap: { display: "flex", alignItems: "stretch" },
  locationInput: { flex: 1, padding: "12px 16px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRight: "none", borderRadius: "10px 0 0 10px", color: "#fff", fontSize: "15px", outline: "none", boxSizing: "border-box" },
  gpsBtn: { padding: "0 16px", background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.35)", borderRadius: "0 10px 10px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", minWidth: "50px", flexShrink: 0 },
  spinner: { width: "14px", height: "14px", borderRadius: "50%", border: "2px solid #4ade80", borderTop: "2px solid transparent", display: "inline-block", animation: "spin 0.8s linear infinite" },
  locatingText: { color: "#4ade80", fontSize: "12px", margin: "6px 0 0 0" },
  hintText: { color: "rgba(255,255,255,0.3)", fontSize: "12px", margin: "6px 0 0 0" },
  dropdown: { position: "absolute", top: "100%", left: 0, right: 0, background: "#1a2e3a", border: "1px solid rgba(74,222,128,0.3)", borderRadius: "10px", zIndex: 999, marginTop: "4px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" },
  dropdownItem: { display: "flex", alignItems: "flex-start", padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.06)", color: "#fff", fontSize: "13px" },
  dropdownLabel: { flex: 1, lineHeight: "1.4" },
  btn: { width: "100%", padding: "14px", background: "linear-gradient(135deg, #22c55e, #16a34a)", border: "none", borderRadius: "12px", color: "#fff", fontSize: "15px", fontWeight: "600", cursor: "pointer", marginTop: "4px" },
  tipsCard: { background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: "16px", padding: "20px 24px" },
  tipsTitle: { color: "#4ade80", fontSize: "14px", fontWeight: "600", margin: "0 0 12px 0" },
  tipsList: { color: "rgba(255,255,255,0.5)", fontSize: "13px", margin: 0, paddingLeft: "18px", lineHeight: "1.9" },
  rightSide: {},
  recentTitle: { color: "#fff", fontSize: "18px", fontWeight: "600", margin: "0 0 16px 0" },
  emptyRight: { background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.15)", borderRadius: "16px", padding: "48px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" },
  emptyText: { color: "rgba(255,255,255,0.35)", fontSize: "14px", margin: 0 },
  recentList: { display: "flex", flexDirection: "column", gap: "12px" },
  recentCard: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "14px", padding: "16px", display: "flex", alignItems: "flex-start", gap: "14px" },
  recentEmoji: { fontSize: "28px", flexShrink: 0 },
  recentName: { color: "#fff", fontWeight: "600", margin: "0 0 3px 0", fontSize: "15px" },
  recentInfo: { color: "rgba(255,255,255,0.45)", fontSize: "13px", margin: 0 },
  liveTag: { marginLeft: "auto", background: "rgba(34,197,94,0.15)", color: "#4ade80", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600", whiteSpace: "nowrap", border: "1px solid rgba(74,222,128,0.3)", flexShrink: 0 },
};

export default AddFood;