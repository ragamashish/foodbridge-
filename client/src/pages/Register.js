import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";

const ROLES = [
  { value: "ngo", label: "NGO", icon: "🏛️", desc: "Claim, pickup & deliver" },
  { value: "restaurant", label: "Restaurant", icon: "🍽️", desc: "Donate surplus food" },
  { value: "volunteer", label: "Volunteer", icon: "🙋", desc: "Claim, pickup & deliver" },
];

// Reverse geocode coords → full English address using OpenStreetMap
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

// Location Input Component (GPS + Search dropdown)
function LocationInput({ value, onChange, placeholder = "Street, City, State..." }) {
  const [query, setQuery] = useState(value || "");
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => { setQuery(value || ""); }, [value]);

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowDropdown(false);
    };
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
      () => {
        alert("Location access denied. Please allow location or enter manually.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <div style={styles.locationWrap}>
        <input
          style={styles.locationInput}
          placeholder={placeholder}
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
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
            <div
              key={i}
              style={styles.dropdownItem}
              onMouseDown={() => handleSelect(s)}
            >
              <span style={{ marginRight: "8px", flexShrink: 0 }}>📍</span>
              <span style={styles.dropdownLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ngo");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!name.trim()) { alert("Please enter your full name"); return; }
    if (!email.trim()) { alert("Please enter your email"); return; }
    if (!password.trim()) { alert("Please enter a password"); return; }
    if (!role) { alert("Please select a role"); return; }

    setLoading(true);
    try {
      const payload = { name, email, password, role, phone, location };
      console.log("Registering with:", payload);

      const res = await axios.post("https://foodbridge-backend-lott.onrender.com/api/auth/register", payload);
      console.log("Register response:", res.data);

      alert("Registered successfully! Please login.");
      navigate("/login");
    } catch (err) {
      console.error("Register error:", err);
      alert(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logoWrap}>
          <div style={styles.logoIcon}>🍱</div>
          <h1 style={styles.logoText}>FoodBridge</h1>
        </div>

        <h2 style={styles.title}>Create account</h2>
        <p style={styles.subtitle}>Join the food redistribution network</p>

        {/* Role Selector */}
        <div style={styles.roleSection}>
          <label style={styles.label}>I am a...</label>
          <div style={styles.roleGrid}>
            {ROLES.map((r) => (
              <div
                key={r.value}
                onClick={() => setRole(r.value)}
                style={{ ...styles.roleCard, ...(role === r.value ? styles.roleCardActive : {}) }}
              >
                <span style={styles.roleIcon}>{r.icon}</span>
                <span style={styles.roleName}>{r.label}</span>
                <span style={styles.roleDesc}>{r.desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Full Name *</label>
          <input
            style={styles.input}
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Email *</label>
          <input
            style={styles.input}
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Password *</label>
          <input
            style={styles.input}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Phone</label>
          <input
            style={styles.input}
            placeholder="+91 9999999999"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        {/* Location with GPS + Search */}
        <div style={styles.field}>
          <label style={styles.label}>Location</label>
          <LocationInput value={location} onChange={setLocation} />
        </div>

        {/* Selected role indicator */}
        <div style={styles.selectedRole}>
          Registering as: <strong style={{ color: "#4ade80" }}>
            {ROLES.find(r => r.value === role)?.icon} {ROLES.find(r => r.value === role)?.label}
          </strong>
        </div>

        <button
          onClick={handleRegister}
          disabled={loading}
          style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "Creating account..." : "Create Account →"}
        </button>

        <p style={styles.footer}>
          Already have an account?{" "}
          <Link to="/login" style={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", padding: "24px" },
  card: { background: "rgba(255,255,255,0.06)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "24px", padding: "40px", width: "100%", maxWidth: "480px", boxShadow: "0 25px 50px rgba(0,0,0,0.4)" },
  logoWrap: { textAlign: "center", marginBottom: "24px" },
  logoIcon: { fontSize: "36px", marginBottom: "6px" },
  logoText: { color: "#4ade80", fontSize: "22px", fontWeight: "700", margin: 0 },
  title: { color: "#fff", fontSize: "22px", fontWeight: "600", margin: "0 0 4px 0" },
  subtitle: { color: "rgba(255,255,255,0.45)", fontSize: "14px", margin: "0 0 24px 0" },
  roleSection: { marginBottom: "20px" },
  roleGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginTop: "8px" },
  roleCard: { display: "flex", flexDirection: "column", alignItems: "center", padding: "14px 8px", background: "rgba(255,255,255,0.05)", border: "1.5px solid rgba(255,255,255,0.1)", borderRadius: "12px", cursor: "pointer", textAlign: "center", transition: "all 0.2s" },
  roleCardActive: { background: "rgba(74,222,128,0.12)", border: "1.5px solid #4ade80" },
  roleIcon: { fontSize: "22px", marginBottom: "6px" },
  roleName: { color: "#fff", fontSize: "13px", fontWeight: "600" },
  roleDesc: { color: "rgba(255,255,255,0.4)", fontSize: "11px", marginTop: "3px" },
  field: { marginBottom: "14px" },
  label: { display: "block", color: "rgba(255,255,255,0.65)", fontSize: "13px", fontWeight: "500", marginBottom: "7px" },
  input: { width: "100%", padding: "11px 14px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "10px", color: "#fff", fontSize: "14px", outline: "none", boxSizing: "border-box" },
  locationWrap: { display: "flex", alignItems: "stretch" },
  locationInput: { flex: 1, padding: "11px 14px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRight: "none", borderRadius: "10px 0 0 10px", color: "#fff", fontSize: "14px", outline: "none", boxSizing: "border-box" },
  gpsBtn: { padding: "0 14px", background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.35)", borderRadius: "0 10px 10px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", minWidth: "46px", flexShrink: 0 },
  spinner: { width: "13px", height: "13px", borderRadius: "50%", border: "2px solid #4ade80", borderTop: "2px solid transparent", display: "inline-block", animation: "spin 0.8s linear infinite" },
  locatingText: { color: "#4ade80", fontSize: "12px", margin: "6px 0 0 0" },
  hintText: { color: "rgba(255,255,255,0.3)", fontSize: "12px", margin: "6px 0 0 0" },
  dropdown: { position: "absolute", top: "100%", left: 0, right: 0, background: "#1a2e3a", border: "1px solid rgba(74,222,128,0.3)", borderRadius: "10px", zIndex: 999, marginTop: "4px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" },
  dropdownItem: { display: "flex", alignItems: "flex-start", padding: "10px 14px", cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.06)", color: "#fff", fontSize: "13px" },
  dropdownLabel: { flex: 1, lineHeight: "1.4" },
  selectedRole: { color: "rgba(255,255,255,0.5)", fontSize: "13px", textAlign: "center", marginBottom: "14px", padding: "10px", background: "rgba(74,222,128,0.06)", borderRadius: "8px", border: "1px solid rgba(74,222,128,0.15)" },
  btn: { width: "100%", padding: "14px", background: "linear-gradient(135deg, #22c55e, #16a34a)", border: "none", borderRadius: "12px", color: "#fff", fontSize: "15px", fontWeight: "600", cursor: "pointer", marginTop: "6px" },
  footer: { textAlign: "center", color: "rgba(255,255,255,0.45)", fontSize: "14px", marginTop: "20px", marginBottom: 0 },
  link: { color: "#4ade80", textDecoration: "none", fontWeight: "600" },
};

export default Register;