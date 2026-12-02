'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';

export interface WebSocketMessage {
  event: string;
  orderId?: string;
  identifierId?: string;
  amount?: number;
  customerName?: string | null;
  platform?: string;
  timestamp: string;
  data?: Record<string, any>;
}

interface WebSocketContextType {
  isConnected: boolean;
  lastMessage: WebSocketMessage | null;
}

const WebSocketContext = createContext<WebSocketContextType>({
  isConnected: false,
  lastMessage: null,
});

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !token || typeof window === 'undefined') {
      setIsConnected(false);
      return;
    }

    const baseWsUrl = process.env.NEXT_PUBLIC_BACKEND_WS_URL || 'ws://localhost:4000/ws/admin';
    const wsUrl = `${baseWsUrl}?token=${encodeURIComponent(token)}`;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    function connect() {
      if (disposed) return;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setLastMessage(data);
          } catch {
            return;
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          if (!disposed) {
            timeoutId = setTimeout(connect, 8000);
          }
        };

        ws.onerror = () => {
          setIsConnected(false);
          try {
            ws.close();
          } catch {
            return;
          }
        };
      } catch {
        setIsConnected(false);
      }
    }

    connect();

    return () => {
      disposed = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          return;
        }
      }
    };
  }, [isAuthenticated, token]);

  return (
    <WebSocketContext.Provider value={{ isConnected, lastMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext() {
  return useContext(WebSocketContext);
}
