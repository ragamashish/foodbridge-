require("dotenv").config(); // MUST be first

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");

const app = express();

// ===== Middlewares =====
app.use(express.json());
app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://foodbridge-rvz8.vercel.app",
    "https://foodbridge-rvz8-kbukuyitc-ashish25.vercel.app"
  ],
  credentials: true
}));

// ===== Routes =====
const authRoutes = require("./routes/authRoutes");
const foodRoutes = require("./routes/foodRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/food", foodRoutes);

// ===== Models =====
const User = require("./models/User");

// ===== MongoDB Connection =====
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    await createDemoUsers();
  })
  .catch((err) => console.error("MongoDB connection error:", err.message));

// ===== Demo Users =====
const createDemoUsers = async () => {
  try {
    await User.deleteMany({
      email: { $in: ["restaurant@example.com", "ngo@example.com"] }
    });

    const restaurantHash = await bcrypt.hash("123456", 10);
    await User.create({
      name: "Demo Restaurant",
      email: "restaurant@example.com",
      password: restaurantHash,
      role: "restaurant",
    });
    console.log("✅ Demo restaurant user created");

    const ngoHash = await bcrypt.hash("123456", 10);
    await User.create({
      name: "Demo NGO",
      email: "ngo@example.com",
      password: ngoHash,
      role: "ngo",
    });
    console.log("✅ Demo NGO user created");
  } catch (err) {
    console.error("❌ Error creating demo users:", err.message);
  }
};

// ===== Start Server =====
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));