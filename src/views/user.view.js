export class UserView {
  static toPublic(user) {
    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  static toList(users = []) {
    return users.map((user) => UserView.toPublic(user));
  }

  static toAuthPayload(user, tokens) {
    return {
      user: UserView.toPublic(user),
      tokens,
    };
  }
}
