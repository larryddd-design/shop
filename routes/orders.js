const express = require("express");
const router = express.Router();
const {
  createOrder,
  getOrders,
  updateOrderStatus,
  deleteOrder,
} = require("../controllers/orderController");
const upload = require("../middleware/upload");
const auth = require("../middleware/auth");

// Customer submits order (public)
router.post("/", upload.single("proof"), createOrder);

// Admin routes
router.get("/", auth, getOrders);
router.put("/:id/status", auth, updateOrderStatus);
router.delete("/:id", auth, deleteOrder);

module.exports = router;
