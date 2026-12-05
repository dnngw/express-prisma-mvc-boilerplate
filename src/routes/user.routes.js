import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { Role } from '../generated/prisma/index.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createUserSchema,
  listUsersSchema,
  updateProfileSchema,
  updateUserByAdminSchema,
  userIdParamSchema,
} from '../validators/user.validator.js';

const router = Router();

router.use(authenticate);

router.patch('/me', validate(updateProfileSchema), UserController.updateMe);

router
  .route('/')
  .get(authorize(Role.ADMIN), validate(listUsersSchema), UserController.list)
  .post(authorize(Role.ADMIN), validate(createUserSchema), UserController.create);

router
  .route('/:id')
  .get(validate(userIdParamSchema), UserController.getById)
  .patch(
    authorize(Role.ADMIN),
    validate(updateUserByAdminSchema),
    UserController.updateById,
  )
  .delete(authorize(Role.ADMIN), validate(userIdParamSchema), UserController.deleteById);

export default router;
