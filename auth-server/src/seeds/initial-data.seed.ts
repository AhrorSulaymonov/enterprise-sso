import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role } from '../entities/role.entity';
import { User } from '../entities/user.entity';

export async function seedInitialData(dataSource: DataSource) {
  const roleRepository = dataSource.getRepository(Role);
  const userRepository = dataSource.getRepository(User);

  // Create roles
  const superAdminRole = await roleRepository.save({
    name: 'Super_Admin',
    description: 'Full system access',
    permissions: {
      auth: {
        role: ['create', 'get', 'update', 'delete'],
        session: ['create', 'get', 'update', 'delete'],
        user: ['create', 'get', 'update', 'delete'],
      },
      erp: {
        student: ['create', 'get', 'update', 'delete'],
        teacher: ['create', 'get', 'update', 'delete'],
        course: ['create', 'get', 'update', 'delete'],
      },
      crm: {
        customer: ['create', 'get', 'update', 'delete'],
        deal: ['create', 'get', 'update', 'delete'],
        lead: ['create', 'get', 'update', 'delete'],
      },
      hrm: {
        department: ['create', 'get', 'update', 'delete'],
        employee: ['create', 'get', 'update', 'delete'],
        payroll: ['create', 'get', 'update', 'delete'],
      },
    },
  });

  const erpAdminRole = await roleRepository.save({
    name: 'ERP_Admin',
    description: 'ERP system administrator',
    permissions: {
      erp: {
        student: ['create', 'get', 'update', 'delete'],
        teacher: ['create', 'get', 'update', 'delete'],
        course: ['create', 'get', 'update', 'delete'],
      },
    },
  });

  const studentRole = await roleRepository.save({
    name: 'Student',
    description: 'Student user',
    permissions: {
      erp: {
        student: ['get'],
        course: ['get'],
        teacher: ['get'],
      },
    },
  });

  // Create users
  const hashedPassword = await bcrypt.hash('Admin123!', 12);

  await userRepository.save({
    username: 'superadmin',
    email: 'superadmin@company.com',
    password: hashedPassword,
    firstName: 'Super',
    lastName: 'Admin',
    roleId: superAdminRole.id,
  });

  await userRepository.save({
    username: 'erpadmin',
    email: 'erpadmin@company.com',
    password: hashedPassword,
    firstName: 'ERP',
    lastName: 'Admin',
    roleId: erpAdminRole.id,
  });

  console.log('✅ Initial data seeded successfully');
}
