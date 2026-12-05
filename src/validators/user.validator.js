import { z } from 'zod';
import { Role } from '../generated/prisma/index.js';

const roleEnum = z.enum([Role.USER, Role.ADMIN]);

export const listUsersSchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().min(1).optional(),
    role: roleEnum.optional(),
    isActive: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
  }),
};

export const userIdParamSchema = {
  params: z.object({
    id: z.uuid('Invalid user ID format'),
  }),
};

export const createUserSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.email('Please provide a valid email address').max(255),
    password: z.string().min(8).max(72),
    role: roleEnum.default(Role.USER),
  }),
};

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      email: z.email('Please provide a valid email address').max(255).optional(),
      currentPassword: z.string().min(1).optional(),
      newPassword: z.string().min(8).max(72).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    })
    .refine(
      (data) => {
        if (data.newPassword && !data.currentPassword) return false;
        return true;
      },
      {
        message: 'currentPassword is required when setting a newPassword',
        path: ['currentPassword'],
      },
    ),
};

export const updateUserByAdminSchema = {
  params: userIdParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      email: z.email('Please provide a valid email address').max(255).optional(),
      role: roleEnum.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};
