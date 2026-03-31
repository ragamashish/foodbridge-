import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { motion } from "framer-motion";

const STATUS_CONFIG = {
  available: { color: "#22c55e", bg: "rgba(34,197,94,0.15)",   label: "Available", icon: "✅" },
  claimed:   { color: "#f59e0b", bg: "rgba(245,158,11,0.15)",  label: "Claimed",   icon: "🤝" },
  picked:    { color: "#3b82f6", bg: "rgba(59,130,246,0.15)",  label: "Picked Up", icon: "🚗" },
  delivered: { color: "#6b7280", bg: "rgba(107,114,128,0.15)", label: "Delivered", icon: "🎉" },
};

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

// Reusable LocationInput component (GPS + search dropdown)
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
          {locating ? <span style={styles.spinnerSm} /> : <span style={{ fontSize: "16px" }}>📍</span>}
        </button>
      </div>
      {locating && <p style={styles.locatingText}>📡 Detecting your location...</p>}
      {showDropdown && (
        <div style={styles.dropdown}>
          {suggestions.map((s, i) => (
            <div key={i} style={styles.dropdownItem} onMouseDown={() => handleSelect(s)}>
              <span style={{ marginRight: "8px", flexShrink: 0, fontSize: "13px" }}>📍</span>
              <span style={styles.dropdownLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const [foods, setFoods] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [locationFilter, setLocationFilter] = useState("");
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");
  const userId = localStorage.getItem("userId");

  const fetchFoods = async () => {
    try {
      const res = await axios.get("https://foodbridge-backend-lott.onrender.com/api/food", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFoods(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Error fetching foods");
    } finally {
      setLoading(false);
    }
  };

// eslint-disable-next-line react-hooks/exhaustive-deps
useEffect(() => { fetchFoods(); }, []);  

  const claimFood = async (id) => {
    try {
      await axios.patch(`https://foodbridge-backend-lott.onrender.com/api/food/claim/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setFoods((prev) => prev.map((f) => f._id === id ? { ...f, status: "claimed", claimedBy: { _id: userId } } : f));
    } catch (err) { alert(err.response?.data?.message || "Error claiming food"); }
  };

  const pickupFood = async (id) => {
    try {
      await axios.patch(`https://foodbridge-backend-lott.onrender.com/api/food/pickup/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setFoods((prev) => prev.map((f) => f._id === id ? { ...f, status: "picked" } : f));
    } catch (err) { alert(err.response?.data?.message || "Error picking up food"); }
  };

  const deliverFood = async (id) => {
    try {
      await axios.patch(`https://foodbridge-backend-lott.onrender.com/api/food/deliver/${id}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setFoods((prev) => prev.map((f) => f._id === id ? { ...f, status: "delivered" } : f));
    } catch (err) { alert(err.response?.data?.message || "Error delivering food"); }
  };

  const handleLogout = () => { localStorage.clear(); window.location.reload(); };

  // Both NGO and Volunteer get full claim → pickup → deliver flow
  const canAct = userRole === "ngo" || userRole === "volunteer";

  // Filter by status and optionally by location text
  const filtered = foods.filter((f) => {
    const statusMatch = filter === "all" || f.status === filter;
    const locMatch = !locationFilter || f.place?.toLowerCase().includes(locationFilter.toLowerCase());
    return statusMatch && locMatch;
  });

  const counts = {
    available: foods.filter((f) => f.status === "available").length,
    claimed:   foods.filter((f) => f.status === "claimed").length,
    picked:    foods.filter((f) => f.status === "picked").length,
    delivered: foods.filter((f) => f.status === "delivered").length,
  };

  const roleLabel = userRole === "ngo" ? "🏛️ NGO" : userRole === "volunteer" ? "🙋 Volunteer" : "Dashboard";

  return (
    <div style={styles.page}>
      {/* Navbar */}
      <nav style={styles.nav}>
        <div style={styles.navLeft}>
          <span style={styles.navLogo}>🍱</span>
          <span style={styles.navBrand}>FoodBridge</span>
          <span style={styles.navRole}>{roleLabel}</span>
        </div>
        <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
      </nav>

      <div style={styles.content}>
        {/* Stats Row */}
        <div style={styles.statsRow}>
          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
            <div key={key} style={styles.statCard}>
              <span style={styles.statIcon}>{cfg.icon}</span>
              <span style={{ ...styles.statCount, color: cfg.color }}>{counts[key] || 0}</span>
              <span style={styles.statLabel}>{cfg.label}</span>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div style={styles.filterRow}>
          {["all", "available", "claimed", "picked", "delivered"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{ ...styles.filterBtn, ...(filter === f ? styles.filterBtnActive : {}) }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== "all" && <span style={styles.filterCount}>{counts[f] || 0}</span>}
            </button>
          ))}
        </div>

        {/* Location Filter */}
        <div style={styles.locationFilterRow}>
          <span style={styles.locationFilterLabel}>🔍 Filter by location:</span>
          <div style={styles.locationFilterInput}>
            <LocationInput
              value={locationFilter}
              onChange={setLocationFilter}
              placeholder="Search by city, area, street..."
            />
          </div>
          {locationFilter && (
            <button onClick={() => setLocationFilter("")} style={styles.clearBtn}>✕ Clear</button>
          )}
        </div>

        {/* Food Grid */}
        {loading ? (
          <div style={styles.emptyState}>
            <div style={styles.spinner} />
            <p style={styles.emptyText}>Loading food listings...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div style={styles.emptyState}>
            <span style={{ fontSize: "48px" }}>🍽️</span>
            <p style={styles.emptyText}>No food listings found</p>
          </div>
        ) : (
          <div style={styles.grid}>
            {filtered.map((food, i) => {
              const cfg = STATUS_CONFIG[food.status] || STATUS_CONFIG.available;
              const isMyClaim = food.claimedBy?._id?.toString() === userId;

              return (
                <motion.div
                  key={food._id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  style={styles.card}
                >
                  {/* Card Header */}
                  <div style={{ ...styles.cardHeader, background: cfg.bg }}>
                    <span style={styles.foodEmoji}>🥘</span>
                    <span style={{ ...styles.statusBadge, color: cfg.color, border: `1px solid ${cfg.color}` }}>
                      {cfg.icon} {cfg.label}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div style={styles.cardBody}>
                    <h3 style={styles.foodName}>{food.name}</h3>

                    <div style={styles.infoRow}>
                      <div style={styles.infoItem}>
                        <span style={styles.infoIcon}>📦</span>
                        <span style={styles.infoText}>{food.quantity}</span>
                      </div>
                      <div style={styles.infoItem}>
                        <span style={styles.infoIcon}>📍</span>
                        <span style={styles.infoText}>{food.place}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={styles.actions}>

                      {/* CLAIM — NGO and Volunteer */}
                      {canAct && food.status === "available" && (
                        <button onClick={() => claimFood(food._id)} style={{ ...styles.actionBtn, background: "#22c55e" }}>
                          🤝 Claim Food
                        </button>
                      )}

                      {/* PICKUP — only who claimed it */}
                      {canAct && food.status === "claimed" && isMyClaim && (
                        <button onClick={() => pickupFood(food._id)} style={{ ...styles.actionBtn, background: "#3b82f6" }}>
                          🚗 Mark Picked Up
                        </button>
                      )}

                      {/* DELIVER — both NGO and Volunteer can deliver */}
                      {canAct && food.status === "picked" && isMyClaim && (
                        <button onClick={() => deliverFood(food._id)} style={{ ...styles.actionBtn, background: "#8b5cf6" }}>
                          🎉 Mark Delivered
                        </button>
                      )}

                      {/* Claimed by someone else */}
                      {canAct && food.status === "claimed" && !isMyClaim && (
                        <div style={styles.infoTag}>🤝 Claimed by another</div>
                      )}

                      {/* Picked by someone else */}
                      {canAct && food.status === "picked" && !isMyClaim && (
                        <div style={styles.infoTag}>🚗 Picked up by another</div>
                      )}

                      {/* Delivered */}
                      {food.status === "delivered" && (
                        <div style={styles.infoTag}>✅ Successfully Delivered</div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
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
  logoutBtn: { padding: "8px 18px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", color: "#f87171", cursor: "pointer", fontSize: "14px", fontWeight: "500" },
  content: { padding: "28px 32px", maxWidth: "1200px", margin: "0 auto" },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" },
  statCard: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "16px", padding: "20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" },
  statIcon: { fontSize: "24px" },
  statCount: { fontSize: "28px", fontWeight: "700" },
  statLabel: { color: "rgba(255,255,255,0.5)", fontSize: "13px" },
  filterRow: { display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" },
  filterBtn: { padding: "8px 18px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "20px", color: "rgba(255,255,255,0.6)", cursor: "pointer", fontSize: "14px", display: "flex", alignItems: "center", gap: "6px" },
  filterBtnActive: { background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.4)", color: "#4ade80" },
  filterCount: { background: "rgba(255,255,255,0.15)", borderRadius: "10px", padding: "1px 7px", fontSize: "11px" },
  locationFilterRow: { display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px", flexWrap: "wrap" },
  locationFilterLabel: { color: "rgba(255,255,255,0.5)", fontSize: "13px", whiteSpace: "nowrap" },
  locationFilterInput: { flex: 1, minWidth: "220px", maxWidth: "380px", position: "relative" },
  clearBtn: { padding: "8px 14px", background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: "8px", color: "#f87171", cursor: "pointer", fontSize: "12px", whiteSpace: "nowrap" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" },
  card: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "20px", overflow: "hidden" },
  cardHeader: { padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" },
  foodEmoji: { fontSize: "36px" },
  statusBadge: { padding: "4px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: "600", background: "rgba(0,0,0,0.2)" },
  cardBody: { padding: "16px 20px 20px" },
  foodName: { color: "#fff", fontSize: "18px", fontWeight: "600", margin: "0 0 12px 0" },
  infoRow: { display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" },
  infoItem: { display: "flex", alignItems: "center", gap: "8px" },
  infoIcon: { fontSize: "14px" },
  infoText: { color: "rgba(255,255,255,0.6)", fontSize: "14px" },
  actions: {},
  actionBtn: { width: "100%", padding: "11px", border: "none", borderRadius: "10px", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer", letterSpacing: "0.3px" },
  infoTag: { textAlign: "center", padding: "10px", border: "1px solid rgba(107,114,128,0.4)", borderRadius: "10px", color: "rgba(255,255,255,0.4)", fontSize: "13px" },
  emptyState: { textAlign: "center", padding: "80px 20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" },
  emptyText: { color: "rgba(255,255,255,0.4)", fontSize: "16px", margin: 0 },
  spinner: { width: "40px", height: "40px", border: "3px solid rgba(255,255,255,0.1)", borderTop: "3px solid #4ade80", borderRadius: "50%", animation: "spin 1s linear infinite" },
  // Location input styles
  locationWrap: { display: "flex", alignItems: "stretch" },
  locationInput: { flex: 1, padding: "9px 12px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRight: "none", borderRadius: "10px 0 0 10px", color: "#fff", fontSize: "13px", outline: "none", boxSizing: "border-box" },
  gpsBtn: { padding: "0 12px", background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.35)", borderRadius: "0 10px 10px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", minWidth: "40px", flexShrink: 0 },
  spinnerSm: { width: "12px", height: "12px", borderRadius: "50%", border: "2px solid #4ade80", borderTop: "2px solid transparent", display: "inline-block", animation: "spin 0.8s linear infinite" },
  locatingText: { color: "#4ade80", fontSize: "11px", margin: "4px 0 0 0" },
  dropdown: { position: "absolute", top: "100%", left: 0, right: 0, background: "#1a2e3a", border: "1px solid rgba(74,222,128,0.3)", borderRadius: "10px", zIndex: 999, marginTop: "4px", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" },
  dropdownItem: { display: "flex", alignItems: "flex-start", padding: "9px 12px", cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.06)", color: "#fff", fontSize: "12px" },
  dropdownLabel: { flex: 1, lineHeight: "1.4" },
};

export default Dashboard;