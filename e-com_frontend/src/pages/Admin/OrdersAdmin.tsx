import React, { useEffect, useState } from "react";
import { apiUrl } from "../../api/apiUrl";
import { useAuthStore } from "../../store/useAuthStore";
import toast from "react-hot-toast";

interface OrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

interface Order {
  id: string;
  userId: number;
  date: string;
  total: number;
  status: string;
  address: any;
  items: OrderItem[];
}

const OrdersAdmin = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuthStore();

  const fetchOrders = async () => {
    try {
      const res = await fetch(apiUrl("/api/orders/all"), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(apiUrl(`/api/orders/${orderId}/status`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        toast.success("Order status updated");
        setOrders(orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
      } else {
        toast.error("Failed to update status");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating status");
    }
  };

  if (loading) {
    return <p className="text-gray-600">Loading orders...</p>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Manage Orders</h2>

      {orders.length === 0 ? (
        <p className="text-gray-600">No orders found.</p>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-6 rounded-xl shadow-md flex flex-col md:flex-row gap-6 justify-between items-start">
              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-4">
                  <h3 className="font-bold text-lg text-gray-800">Order #{order.id}</h3>
                  <span className="text-sm text-gray-500">{new Date(order.date).toLocaleString()}</span>
                </div>
                
                <p className="text-sm text-gray-600 mb-2"><strong>User ID:</strong> {order.userId}</p>
                <p className="text-sm text-gray-600 mb-4">
                  <strong>Address:</strong> {order.address.house}, {order.address.city}, {order.address.state} - {order.address.pincode}
                </p>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-700">Items:</p>
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 bg-gray-50 p-2 rounded-lg">
                      <img src={item.image} alt={item.title} className="w-12 h-12 object-contain rounded border" />
                      <div className="text-sm">
                        <p className="font-semibold text-gray-800 line-clamp-1">{item.title}</p>
                        <p className="text-gray-600">Qty: {item.quantity} | ₹{item.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full md:w-auto flex flex-col items-start md:items-end gap-4 min-w-[200px]">
                <div className="bg-green-50 text-green-700 font-bold px-4 py-2 rounded-lg w-full text-center md:text-right border border-green-200">
                  Total: ₹{order.total}
                </div>
                
                <div className="w-full">
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Update Status</label>
                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className="w-full border px-3 py-2 rounded-lg bg-gray-50 focus:ring-blue-500"
                  >
                    <option value="Processing">Processing</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Out for Delivery">Out for Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersAdmin;
