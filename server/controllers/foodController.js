const Food = require("../models/Food");

// ➤ CREATE FOOD (Restaurant)
exports.createFood = async (req, res) => {
  try {
    const { name, quantity, place } = req.body;

    if (!name || !quantity || !place) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const food = new Food({
      name,
      quantity,
      place,
      addedBy: req.user.id,
      status: "available"
    });

    await food.save();

    res.status(201).json({
      message: "Food added successfully",
      food
    });

  } catch (error) {
    console.error("CREATE FOOD ERROR:", error);
    res.status(500).json({ message: "Error adding food" });
  }
};


// ➤ GET FOOD (NGO) — FIXED
exports.getAvailableFood = async (req, res) => {
  try {
    const foods = await Food.find({
      $or: [
        { status: "available" },
        { claimedBy: req.user.id }
      ],
      status: { $ne: "delivered" }
    })
      .populate("addedBy", "name email")
      .populate("claimedBy", "_id");

    res.status(200).json(foods);

  } catch (error) {
    console.error("GET FOOD ERROR:", error);
    res.status(500).json({ message: "Error fetching food" });
  }
};


// ➤ CLAIM FOOD (NGO)
exports.claimFood = async (req, res) => {
  try {
    const food = await Food.findById(req.params.foodId);

    if (!food) {
      return res.status(404).json({ message: "Food not found" });
    }

    if (food.status !== "available") {
      return res.status(400).json({ message: "Food is not available to claim" });
    }

    if (food.claimedBy) {
      return res.status(400).json({ message: "Food already claimed" });
    }

    food.status = "claimed";
    food.claimedBy = req.user.id;

    await food.save();

    res.status(200).json({
      message: "Food claimed successfully",
      food
    });

  } catch (error) {
    console.error("CLAIM FOOD ERROR:", error);
    res.status(500).json({ message: "Error claiming food" });
  }
};


// ➤ PICKUP FOOD (NGO)
exports.pickupFood = async (req, res) => {
  try {
    const food = await Food.findById(req.params.foodId);

    if (!food) {
      return res.status(404).json({ message: "Food not found" });
    }

    if (food.status !== "claimed") {
      return res.status(400).json({ message: "Food must be claimed first" });
    }

    if (!food.claimedBy || food.claimedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to pick this food" });
    }

    food.status = "picked";

    await food.save();

    res.status(200).json({
      message: "Food picked up",
      food
    });

  } catch (error) {
    console.error("PICKUP FOOD ERROR:", error);
    res.status(500).json({ message: "Error picking food" });
  }
};


// ➤ DELIVER FOOD (NGO)
exports.deliverFood = async (req, res) => {
  try {
    const food = await Food.findById(req.params.foodId);

    if (!food) {
      return res.status(404).json({ message: "Food not found" });
    }

    if (food.status !== "picked") {
      return res.status(400).json({ message: "Food must be picked up first" });
    }

    if (!food.claimedBy || food.claimedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to deliver this food" });
    }

    food.status = "delivered";

    await food.save();

    res.status(200).json({
      message: "Food delivered successfully",
      food
    });

  } catch (error) {
    console.error("DELIVER FOOD ERROR:", error);
    res.status(500).json({ message: "Error delivering food" });
  }
};