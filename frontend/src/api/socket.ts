import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const socketApi = {
  connect: (token: string) => {
    if (socket) return socket;
    
    // Connect to the NestJS WebSocket Gateway running on VITE_API_URL
    const url = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    socket = io(url, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
    });

    return socket;
  },

  disconnect: () => {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  },

  getSocket: () => socket,
};
