const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
  createFood,
  getAvailableFood,
  claimFood,
  pickupFood,
  deliverFood,
} = require("../controllers/foodController");

// Restaurant only - Add food
router.post("/", verifyToken, roleMiddleware("restaurant"), createFood);

// Anyone logged in - Get all food
router.get("/", verifyToken, getAvailableFood);

// NGO only - Claim, Pickup, Deliver
router.patch("/claim/:foodId", verifyToken, roleMiddleware("ngo"), claimFood);
router.patch("/pickup/:foodId", verifyToken, roleMiddleware("ngo"), pickupFood);
router.patch("/deliver/:foodId", verifyToken, roleMiddleware("ngo"), deliverFood);

module.exports = router;