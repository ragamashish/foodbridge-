const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/VerifyToken");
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

// NGO and Volunteer - Claim, Pickup, Deliver
router.patch("/claim/:foodId", verifyToken, claimFood);
router.patch("/pickup/:foodId", verifyToken, pickupFood);
router.patch("/deliver/:foodId", verifyToken, deliverFood);

module.exports = router;