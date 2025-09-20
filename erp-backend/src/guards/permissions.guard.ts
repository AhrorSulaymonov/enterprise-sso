import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export const Permissions = (resource: string, ...actions: string[]) =>
  Reflect.metadata('permissions', { resource, actions });

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permissionData = this.reflector.get<{
      resource: string;
      actions: string[];
    }>('permissions', context.getHandler());

    if (!permissionData) {
      return true;
    }

    const { resource, actions } = permissionData;
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.erpPermissions) {
      throw new ForbiddenException('User permissions not found');
    }

    // Check ERP permissions
    const userPermissions = user.erpPermissions[resource] || [];

    const hasPermission = actions.every((action) =>
      userPermissions.includes(action),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Missing permissions: [${actions.join(', ')}] for resource: ${resource}`,
      );
    }

    return true;
  }
}
