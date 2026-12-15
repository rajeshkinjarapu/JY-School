import { Server as HttpServer } from 'http';
import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { TokenPayload } from '../utils/jwt';
import { getCurrentDbKey, isValidTenantDbName } from '../utils/prisma';

let io: SocketServer;

const getJwtSecret = () => process.env.JWT_SECRET || 'RajeshSecretKey_12345!@#';

const resolveTenantRoom = (tenantKey: string, userId: string): string =>
  `tenant:${tenantKey}:user:${userId}`;

const verifySocketJwt = (rawToken?: string | null): { userId: string; tenantKey: string } | null => {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const cleaned = rawToken.replace(/^Bearer\s+/i, '').trim();
  if (!cleaned) return null;
  try {
    const decoded = jwt.verify(cleaned, getJwtSecret()) as TokenPayload;
    if (!decoded?.id) return null;
    const tenantKey =
      decoded.dbName && isValidTenantDbName(decoded.dbName) ? decoded.dbName : 'MASTER';
    return { userId: String(decoded.id), tenantKey };
  } catch {
    return null;
  }
};

export const initSocket = (server: HttpServer): SocketServer => {
  io = new SocketServer(server, {
    cors: {
      origin: true,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket: Socket, next) => {
    const rawToken =
      (socket.handshake.auth?.token as string | undefined) ||
      (socket.handshake.headers?.authorization as string | undefined) ||
      (typeof socket.handshake.query?.token === 'string' ? socket.handshake.query.token : undefined);

    if (rawToken) {
      const verified = verifySocketJwt(rawToken);
      if (!verified) {
        return next(new Error('Unauthorized socket token'));
      }
      socket.data.verified = true;
      socket.data.userId = verified.userId;
      socket.data.tenantKey = verified.tenantKey;
    } else {
      socket.data.verified = false;
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.data.verified && socket.data.userId && socket.data.tenantKey) {
      socket.join(resolveTenantRoom(socket.data.tenantKey, socket.data.userId));
    }

    socket.on('join', (payload: string | { userId?: string; token?: string }) => {
      if (!socket.data.verified && typeof payload === 'object' && payload?.token) {
        const verified = verifySocketJwt(payload.token);
        if (verified) {
          socket.data.verified = true;
          socket.data.userId = verified.userId;
          socket.data.tenantKey = verified.tenantKey;
        }
      }

      if (!socket.data.verified || !socket.data.userId || !socket.data.tenantKey) {
        socket.emit('socket_error', { message: 'Authentication required to join socket room' });
        return;
      }

      // Always bind to the JWT-authenticated userId & tenantKey (prevent cross-tenant room spoofing)
      const room = resolveTenantRoom(socket.data.tenantKey, socket.data.userId);
      socket.join(room);
    });

    socket.on('send_message', (data: { receiverId: string; content: string; senderId?: string; senderName?: string }) => {
      if (!socket.data.verified || !socket.data.userId || !socket.data.tenantKey) {
        return;
      }
      if (!data?.receiverId || !data?.content) return;
      const targetRoom = resolveTenantRoom(socket.data.tenantKey, String(data.receiverId));
      io.to(targetRoom).emit('new_message', {
        senderId: socket.data.userId,
        senderName: data.senderName || 'User',
        content: data.content,
        sentAt: new Date().toISOString(),
      });
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });

  return io;
};

export const getIO = (): SocketServer => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

export const emitToUser = (userId: string, event: string, data: unknown): void => {
  const tenantKey = getCurrentDbKey();
  getIO().to(resolveTenantRoom(tenantKey, userId)).emit(event, data);
};
