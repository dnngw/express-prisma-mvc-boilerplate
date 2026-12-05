import { Role } from '../generated/prisma/index.js';

export { Role };

export const USER_SAFE_FIELDS = Object.freeze({
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
});

export class UserModel {
  static normalizeEmail(email) {
    return email.toLowerCase().trim();
  }

  static normalizeName(name) {
    return name.trim();
  }

  static toPublic(user) {
    if (!user) return null;
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }
}
