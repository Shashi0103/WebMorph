import { io, type Socket } from 'socket.io-client';
import { getStoredToken } from './api';

let socket: Socket | null = null;

export function connectWorkspaceSocket(userId?: string): Socket {
  if (socket && socket.connected) {
    return socket;
  }

  const url = import.meta.env.VITE_SOCKET_URL || window.location.origin;
  socket = io(url, {
    auth: { token: getStoredToken() },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });

  socket.on('connect', () => {
    if (userId) {
      socket?.emit('join:workspace', userId);
    }
  });

  return socket;
}

export function disconnectWorkspaceSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
