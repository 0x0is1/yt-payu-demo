'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useWebSocketContext } from './WebSocketContext';

export interface PaymentAttempt {
  id: string;
  orderId: string;
  platform: string;
  status: string;
  referenceData?: string | null;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  identifierId: string;
  baseAmount: number;
  programDuration?: string;
  isFreeTrial?: boolean;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  isForeign?: boolean | null;
  nationality?: string | null;
  status: string;
  paymentMethod?: string | null;
  razorpayPaymentLinkId?: string | null;
  razorpayPaymentLinkUrl?: string | null;
  razorpayPaymentId?: string | null;
  razorpayFee?: number | null;
  upiTransactionId?: string | null;
  upiMarkedPaidAt?: string | null;
  upiConfirmedAt?: string | null;
  bankReferenceId?: string | null;
  bankMarkedPaidAt?: string | null;
  bankConfirmedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  attempts: PaymentAttempt[];
}

interface AdminOrdersContextType {
  orders: OrderItem[];
  loading: boolean;
  error: string | null;
  fetchOrders: () => Promise<void>;
  retryOrder: (orderId: string, expiryMinutes?: number) => Promise<boolean>;
  confirmUpi: (orderId: string, upiTransactionId: string) => Promise<boolean>;
  confirmBank: (orderId: string, bankReferenceId: string) => Promise<boolean>;
}

const AdminOrdersContext = createContext<AdminOrdersContextType | undefined>(undefined);

export function AdminOrdersProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, getAuthToken } = useAuth();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { lastMessage } = useWebSocketContext();

  const fetchOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const authToken = await getAuthToken();
      if (!authToken) {
        setOrders([]);
        setLoading(false);
        return;
      }

      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else {
        setError(data?.error || 'Failed to load orders');
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching orders');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, getAuthToken]);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      return;
    }
    fetchOrders();
    const interval = setInterval(fetchOrders, 6000);
    return () => clearInterval(interval);
  }, [isAuthenticated, fetchOrders]);

  useEffect(() => {
    if (isAuthenticated && lastMessage) {
      fetchOrders();
    }
  }, [isAuthenticated, lastMessage, fetchOrders]);

  const retryOrder = async (orderId: string, expiryMinutes: number = 1440): Promise<boolean> => {
    try {
      const authToken = await getAuthToken();
      if (!authToken) return false;
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/orders/${orderId}/retry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ expiryMinutes }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const confirmUpi = async (orderId: string, upiTransactionId: string): Promise<boolean> => {
    try {
      const authToken = await getAuthToken();
      if (!authToken) return false;
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/orders/${orderId}/confirm-upi`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ upiTransactionId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const confirmBank = async (orderId: string, bankReferenceId: string): Promise<boolean> => {
    try {
      const authToken = await getAuthToken();
      if (!authToken) return false;
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/orders/${orderId}/confirm-bank`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ bankReferenceId }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return (
    <AdminOrdersContext.Provider
      value={{
        orders,
        loading,
        error,
        fetchOrders,
        retryOrder,
        confirmUpi,
        confirmBank,
      }}
    >
      {children}
    </AdminOrdersContext.Provider>
  );
}

export function useAdminOrders() {
  const context = useContext(AdminOrdersContext);
  if (!context) {
    throw new Error('useAdminOrders must be used within AdminOrdersProvider');
  }
  return context;
}
