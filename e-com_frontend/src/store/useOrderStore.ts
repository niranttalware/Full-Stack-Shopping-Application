// src/store/useOrderStore.ts
import { create } from "zustand";
import toast from "react-hot-toast";
import { apiUrl } from "../api/apiUrl";

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  date: string;
  items: OrderItem[];
  total: number;
  address: any;
  status: "Processing" | "Shipped" | "Delivered" | "Cancelled";
}

interface OrderState {
  orders: Order[];
  loading: boolean;
  fetchOrders: () => Promise<void>;
  addOrder: (order: Partial<Order>) => Promise<boolean>;
  updateOrderStatus: (id: string, status: Order["status"]) => void;
  cancelOrder: (id: string) => Promise<boolean>;
}

const API_URL = apiUrl("/api/orders");

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  loading: false,

  fetchOrders: async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      set({ orders: [], loading: false });
      return;
    }

    set({ loading: true });
    try {
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        set({ orders: data, loading: false });
      } else {
        set({ loading: false });
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      set({ loading: false });
    }
  },

  addOrder: async (order) => {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("You must be logged in to place an order");
      return false;
    }

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(order),
      });

      if (res.ok) {
        await get().fetchOrders(); // Refresh orders after adding
        return true;
      }
      
      toast.error("Failed to place order");
      return false;
    } catch (error) {
      console.error("Add order error:", error);
      toast.error("Server error when placing order");
      return false;
    }
  },

  updateOrderStatus: (id, status) => {
    set((state) => {
      const updated: Order[] = state.orders.map((o) =>
        o.id === id ? { ...o, status } : o
      );
      return { orders: updated };
    });
  },

  cancelOrder: async (id) => {
    const token = localStorage.getItem("token");
    if (!token) return false;

    try {
      const res = await fetch(`${API_URL}/${id}/cancel`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        set((state) => {
          const updated: Order[] = state.orders.map((o) =>
            o.id === id ? { ...o, status: "Cancelled" } : o
          );
          return { orders: updated };
        });
        return true;
      }
      
      toast.error("Failed to cancel order");
      return false;
    } catch (error) {
      console.error("Cancel order error:", error);
      toast.error("Server error cancelling order");
      return false;
    }
  },
}));
