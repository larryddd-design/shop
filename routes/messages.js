const express = require("express");
const Message = require("../models/Message");
const router = express.Router();

// Public: Submit message (no auth)
router.post("/", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ msg: "All fields required" });
    }
    const newMsg = new Message({ name, email, message });
    await newMsg.save();
    res.status(201).json({ msg: "Message sent successfully" });
  } catch (err) {
    console.error("Message save error:", err);
    res.status(500).json({ msg: "Server error - failed to send" });
  }
});

// Admin only: Get all messages
router.get("/", async (req, res) => {
  // Add auth middleware if not already: require('../middleware/auth')
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

// Admin: Delete message
router.delete("/:id", async (req, res) => {
  try {
    await Message.findByIdAndDelete(req.params.id);
    res.json({ msg: "Message deleted" });
  } catch (err) {
    res.status(500).json({ msg: "Delete failed" });
  }
});

module.exports = router;
