import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { System } from '../entities/system.entity';
import { Role } from '../entities/role.entity';
import { User } from '../entities/user.entity';
import { Logger } from '@nestjs/common';

export async function seedInitialData(dataSource: DataSource) {
  const logger = new Logger('SeedData');

  const systemRepo = dataSource.getRepository(System);
  const roleRepo = dataSource.getRepository(Role);
  const userRepo = dataSource.getRepository(User);

  try {
    // Execution within a transaction
    await dataSource.transaction(async (manager) => {
      // 1. Creating Systems
      logger.log('Creating systems...');

      const systems = await manager.save(System, [
        {
          code: 'auth',
          name: 'Authentication System',
          description: 'User and role management',
          url: 'http://localhost:4000',
          icon: '🔐',
          isActive: true,
        },
        {
          code: 'erp',
          name: 'Enterprise Resource Planning',
          description: 'Educational resource management',
          url: 'http://localhost:5001',
          icon: '📊',
          isActive: true,
        },
        {
          code: 'crm',
          name: 'Customer Relationship Management',
          description: 'Customer and sales management',
          url: 'http://localhost:5002',
          icon: '👥',
          isActive: true,
        },
        {
          code: 'hrm',
          name: 'Human Resource Management',
          description: 'Employee and payroll management',
          url: 'http://localhost:5003',
          icon: '👨‍💼',
          isActive: true,
        },
      ]);

      const [authSystem, erpSystem, crmSystem, hrmSystem] = systems;

      // 2. Create roles
      logger.log('Creating roles...');

      const roles = await manager.save(Role, [
        {
          name: 'Admin',
          description: 'Auth system administrator',
          systemId: authSystem.id,
          permissions: {
            user: ['create', 'get', 'update', 'delete'],
            role: ['create', 'get', 'update', 'delete'],
            session: ['create', 'get', 'update', 'delete'],
            system: ['get', 'update'],
          },
        },
        {
          name: 'Admin',
          description: 'ERP administrator',
          systemId: erpSystem.id,
          permissions: {
            student: ['create', 'get', 'update', 'delete'],
            teacher: ['create', 'get', 'update', 'delete'],
            course: ['create', 'get', 'update', 'delete'],
          },
        },
        {
          name: 'Student',
          description: 'Student user',
          systemId: erpSystem.id,
          permissions: {
            student: ['get'],
            course: ['get'],
            teacher: ['get'],
          },
        },
        {
          name: 'Manager',
          description: 'CRM manager',
          systemId: crmSystem.id,
          permissions: {
            customer: ['create', 'get', 'update', 'delete'],
            deal: ['create', 'get', 'update', 'delete'],
            lead: ['create', 'get', 'update', 'delete'],
          },
        },
        {
          name: 'HR Manager',
          description: 'HR manager',
          systemId: hrmSystem.id,
          permissions: {
            employee: ['create', 'get', 'update', 'delete'],
            department: ['create', 'get', 'update', 'delete'],
            payroll: ['create', 'get', 'update'],
          },
        },
      ]);

      const [
        authAdminRole,
        erpAdminRole,
        erpStudentRole,
        crmManagerRole,
        hrmHRRole,
      ] = roles;

      // 3. Creating users and assigning them to roles
      logger.log('Creating users...');

      const hashedPassword = await bcrypt.hash(
        process.env.DEFAULT_ADMIN_PASSWORD || 'Admin123!',
        12,
      );

      // Super Admin
      const superAdmin = manager.create(User, {
        username: 'superadmin',
        email: 'superadmin@company.com',
        password: hashedPassword,
        firstName: 'Super',
        lastName: 'Admin',
        isActive: true,
        roles: [authAdminRole, erpAdminRole, crmManagerRole, hrmHRRole],
      });
      await manager.save(User, superAdmin);

      // ERP Admin
      const erpAdmin = manager.create(User, {
        username: 'erpadmin',
        email: 'erpadmin@company.com',
        password: hashedPassword,
        firstName: 'ERP',
        lastName: 'Admin',
        isActive: true,
        roles: [erpAdminRole],
      });
      await manager.save(User, erpAdmin);

      // Student
      const student = manager.create(User, {
        username: 'student',
        email: 'student@company.com',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Doe',
        isActive: true,
        roles: [erpStudentRole],
      });
      await manager.save(User, student);

      logger.log('✅ Seed data created successfully');
    });

    // Verify data
    const userCount = await userRepo.count();
    const roleCount = await roleRepo.count();
    const systemCount = await systemRepo.count();

    logger.log(
      `Created: ${systemCount} systems, ${roleCount} roles, ${userCount} users`,
    );
  } catch (error) {
    logger.error('❌ Error seeding data:', error);
    throw error;
  }
}
