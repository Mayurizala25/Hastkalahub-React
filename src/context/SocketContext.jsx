import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children, user }) => {
  const [socket, setSocket] = useState(null);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    if (!user?._id && !user?.id) return;

    const userId = user?._id || user?.id;
    const role = user?.role;

    // Use current host and port 5000 (standard backend)
    const socketInstance = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('Connected to socket server');
      setOnline(true);
      socketInstance.emit('join', { userId, role });
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from socket server');
      setOnline(false);
    });

    socketInstance.on('order_update', (data) => {
      const { order } = data;
      toast.success(`Order ${order.orderNumber || order._id} status updated to ${order.status.replace(/_/g, ' ')}`, {
        duration: 5000,
        position: 'top-right',
      });
      // Global event for components to listen to
      window.dispatchEvent(new CustomEvent('order_updated', { detail: order }));
    });

    socketInstance.on('new_order', (data) => {
      const { order } = data;
      toast.success(`New Order Received: ${order.orderNumber || order._id}`, {
        duration: 6000,
        position: 'top-right',
        icon: '🛍️'
      });
      window.dispatchEvent(new CustomEvent('new_order_received', { detail: order }));
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, online }}>
      {children}
    </SocketContext.Provider>
  );
};
