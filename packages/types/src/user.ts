import { Role } from './auth.js';

export interface ProfileData {
  id: number;
  userName: string;
  email: string;
  role: Role;
  avatarUrl: string;
  bio: string;
  createdAt: Date;
}
