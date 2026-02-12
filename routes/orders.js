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

// Customer submits order (proof optional)
router.post("/", upload.any(), createOrder); // ← .any() fixes the crash

// Admin routes
router.get("/", auth, getOrders);
router.put("/:id/status", auth, updateOrderStatus);
router.delete("/:id", auth, deleteOrder);

module.exports = router;
