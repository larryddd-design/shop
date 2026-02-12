// controllers/orderController.js
const Order = require("../models/Order");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

exports.createOrder = async (req, res) => {
  try {
    console.log("Creating new order...");
    console.log("Body fields:", Object.keys(req.body));
    console.log("File:", req.file ? req.file.originalname : "No proof file");

    const { name, email, phone, address, method, items, total } = req.body;

    // Required fields validation
    if (!name || !email || !address || !method || !items || !total) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    let proofUrl = "";
    if (req.file) {
      console.log("Uploading proof to Cloudinary...");
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "marketplace/orders/proofs",
        resource_type: "image",
      });
      proofUrl = result.secure_url;
      fs.unlinkSync(req.file.path); // cleanup temp file
      console.log("Proof uploaded:", proofUrl);
    } else {
      console.warn("No payment proof uploaded");
    }

    // Parse items safely
    let parsedItems;
    try {
      parsedItems = JSON.parse(items);
      if (!Array.isArray(parsedItems))
        throw new Error("Items must be an array");
    } catch (parseErr) {
      console.error("Invalid items JSON:", parseErr);
      return res.status(400).json({ message: "Invalid items format" });
    }

    const order = new Order({
      name: name.trim(),
      email: email.trim(),
      phone: phone?.trim() || "",
      address: address.trim(),
      method,
      items: parsedItems,
      total: Number(total),
      proof: proofUrl,
      status: "Pending", // default
    });

    await order.save();
    console.log("Order created successfully:", order._id);

    res.status(201).json({
      message: "Order submitted successfully",
      order,
    });
  } catch (err) {
    console.error("Order creation error:", err.message, err.stack);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: "Failed to create order" });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean(); // faster, removes mongoose docs overhead
    res.json(orders);
  } catch (err) {
    console.error("Get orders error:", err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = [
      "Pending",
      "Paid",
      "Shipped",
      "Completed",
      "Cancelled",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true },
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (err) {
    console.error("Status update error:", err);
    res.status(500).json({ message: "Failed to update order status" });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Delete proof from Cloudinary if exists
    if (order.proof) {
      try {
        // Extract public_id (e.g. marketplace/orders/proofs/filename)
        const publicId = order.proof
          .split("/")
          .slice(-2)
          .join("/")
          .split(".")[0];
        await cloudinary.uploader.destroy(publicId);
        console.log("Deleted Cloudinary proof:", publicId);
      } catch (cloudErr) {
        console.warn("Failed to delete Cloudinary proof:", cloudErr);
        // Continue anyway — don't fail delete
      }
    }

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: "Order deleted successfully" });
  } catch (err) {
    console.error("Delete order error:", err);
    res.status(500).json({ message: "Failed to delete order" });
  }
};
