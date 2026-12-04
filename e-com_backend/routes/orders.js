// backend/routes/orders.js
const express = require("express");
const pool = require("../db");
const { verifyToken, verifyAdmin } = require("../middlewares/auth");

const router = express.Router();

// CREATE order
router.post("/", verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { total, address, items, status } = req.body;
    const userId = req.user.id;

    await connection.beginTransaction();

    // 1. Insert into orders table
    const [orderResult] = await connection.query(
      `INSERT INTO orders 
       (user_id, total, status, addr_fullName, addr_mobile, addr_house, addr_pincode, addr_city, addr_state) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        total,
        status || "Processing",
        address.fullName,
        address.mobile,
        address.house,
        address.pincode,
        address.city,
        address.state,
      ]
    );

    const orderId = orderResult.insertId;

    // 2. Insert into order_items table
    for (const item of items) {
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, title, price, quantity, image) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.productId, item.title, item.price, item.quantity, item.image]
      );
    }

    await connection.commit();

    res.status(201).json({ message: "Order placed successfully", orderId });
  } catch (err) {
    await connection.rollback();
    console.error("Create order error:", err);
    res.status(500).json({ message: "Database error" });
  } finally {
    connection.release();
  }
});

// GET user orders
router.get("/", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [orders] = await pool.query(
      "SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC",
      [userId]
    );

    if (!orders.length) return res.json([]);

    const [items] = await pool.query(
      "SELECT * FROM order_items WHERE order_id IN (?)",
      [orders.map(o => o.id)]
    );

    const formattedOrders = orders.map(o => ({
      id: o.id.toString(), // frontend expects string
      date: o.created_at,
      total: Number(o.total),
      status: o.status,
      address: {
        fullName: o.addr_fullName,
        mobile: o.addr_mobile,
        house: o.addr_house,
        pincode: o.addr_pincode,
        city: o.addr_city,
        state: o.addr_state,
      },
      items: items.filter(i => i.order_id === o.id).map(i => ({
        productId: i.product_id,
        title: i.title,
        price: Number(i.price),
        quantity: i.quantity,
        image: i.image,
      }))
    }));

    res.json(formattedOrders);
  } catch (err) {
    console.error("Get orders error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// CANCEL order
router.put("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const orderId = req.params.id;
    const userId = req.user.id;

    // Optional: add condition that only Processing orders can be cancelled
    const [result] = await pool.query(
      "UPDATE orders SET status = 'Cancelled' WHERE id = ? AND user_id = ?",
      [orderId, userId]
    );

    if (result.affectedRows === 0) {
       return res.status(404).json({ message: "Order not found or unauthorized" });
    }

    res.json({ message: "Order cancelled" });
  } catch (err) {
    console.error("Cancel order error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// GET ALL orders (Admin only)
router.get("/all", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const [orders] = await pool.query("SELECT * FROM orders ORDER BY created_at DESC");

    if (!orders.length) return res.json([]);

    const [items] = await pool.query(
      "SELECT * FROM order_items WHERE order_id IN (?)",
      [orders.map(o => o.id)]
    );

    const formattedOrders = orders.map(o => ({
      id: o.id.toString(),
      date: o.created_at,
      total: Number(o.total),
      status: o.status,
      userId: o.user_id, // include user_id for admin
      address: {
        fullName: o.addr_fullName,
        mobile: o.addr_mobile,
        house: o.addr_house,
        pincode: o.addr_pincode,
        city: o.addr_city,
        state: o.addr_state,
      },
      items: items.filter(i => i.order_id === o.id).map(i => ({
        productId: i.product_id,
        title: i.title,
        price: Number(i.price),
        quantity: i.quantity,
        image: i.image,
      }))
    }));

    res.json(formattedOrders);
  } catch (err) {
    console.error("Get all orders error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

// UPDATE order status (Admin only)
router.put("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    const validStatuses = ["Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const [result] = await pool.query(
      "UPDATE orders SET status = ? WHERE id = ?",
      [status, orderId]
    );

    if (result.affectedRows === 0) {
       return res.status(404).json({ message: "Order not found" });
    }

    res.json({ message: "Order status updated successfully" });
  } catch (err) {
    console.error("Update order status error:", err);
    res.status(500).json({ message: "Database error" });
  }
});

module.exports = router;
