import jwt from 'jsonwebtoken';
import { Role } from '../types/enums';

export interface TokenPayload {
  id: string;
  email: string;
  role: Role;
  name: string;
  schoolId?: string | null;
  dbName?: string | null;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'RajeshSecretKey_12345!@#', {
    expiresIn: process.env.JWT_EXPIRES_IN || '2d',
  } as jwt.SignOptions);
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET || 'RajeshRefreshKey_12345!@#', {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '2d',
  } as jwt.SignOptions);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'RajeshRefreshKey_12345!@#') as TokenPayload;
};
