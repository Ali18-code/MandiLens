import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRole } from '../enums/user.enums';

export interface AuthenticatedUser {
  id: number;
  role: UserRole;
  email: string | null;
  phone: string | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
