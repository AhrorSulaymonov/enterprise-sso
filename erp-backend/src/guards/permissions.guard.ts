import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const Permissions = (...actions: string[]) =>
  Reflect.metadata('permissions', actions);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredActions = this.reflector.get<string[]>(
      'permissions',
      context.getHandler(),
    );

    if (!requiredActions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException('User role not found');
    }

    // Get resource name from controller
    const controller = context.getClass().name;
    const resource = controller.replace('Controller', '').toLowerCase();

    // Check ERP permissions
    const userPermissions = user.role.permissions[resource] || [];

    const hasPermission = requiredActions.every((action) =>
      userPermissions.includes(action),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Missing permissions: [${requiredActions.join(', ')}] for resource: ${resource}`,
      );
    }

    return true;
  }
}
