import { create } from 'zustand';
import type { Socket } from 'socket.io-client';
import { io } from 'socket.io-client';

/**
 * Zustand-backed Socket.IO connection manager.
 *
 * One socket per app session — shared across all chat screens.
 * Connect after login, disconnect on logout.
 *
 * Usage:
 *   const { socket, isConnected } = useSocketStore();
 *   useSocketStore.getState().connect(accessToken);
 */

interface SocketStore {
  socket: Socket | null;
  isConnected: boolean;
  connect: (token: string) => void;
  disconnect: () => void;
}

const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,
  isConnected: false,

  connect: (token: string) => {
    const existing = get().socket;
    if (existing?.connected) return;

    const socket = io(`${SOCKET_URL}/chat`, {
      query: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 30_000,
    });

    socket.on('connect', () => set({ isConnected: true }));
    socket.on('disconnect', () => set({ isConnected: false }));
    socket.on('connect_error', (err) => {
      console.warn('[socket] connect_error:', err.message);
    });

    set({ socket });
  },

  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null, isConnected: false });
  },
}));
