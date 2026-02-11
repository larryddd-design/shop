const Order = require("../models/Order");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

exports.createOrder = async (req, res) => {
  try {
    const { name, email, address, method, items, total } = req.body;

    let proofUrl = "";
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "marketplace/orders/proofs",
      });
      proofUrl = result.secure_url;
      fs.unlinkSync(req.file.path); // cleanup
    }

    const order = new Order({
      name,
      email,
      address,
      method,
      items: JSON.parse(items),
      total: Number(total),
      proof: proofUrl,
      status: "Pending", // default
    });

    await order.save();

    res.status(201).json({ message: "Order submitted successfully", order });
  } catch (err) {
    console.error("Order creation error:", err);
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: "Failed to create order" });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// ... (keep your existing createOrder, getOrders, deleteOrder)

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['Pending', 'Paid', 'Shipped', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Optional: send email notification about status change
    // await sendStatusEmail(order, status); // if you want

    res.json(order);
  } catch (err) {
    console.error('Status update error:', err);
    res.status(500).json({ message: 'Failed to update order status' });
  }
};

exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Optional: delete proof from Cloudinary if exists
    if (order.proof) {
      // Extract public_id from secure_url (example: https://res.cloudinary.com/.../folder/filename.jpg)
      const publicId = order.proof.split("/").slice(-2).join("/").split(".")[0];
      await cloudinary.uploader.destroy(publicId);
    }

    await Order.findByIdAndDelete(req.params.id);
    res.json({ message: "Order deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete order" });
  }
};
