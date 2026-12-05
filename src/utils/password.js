import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';

const SALT_ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function comparePassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}
