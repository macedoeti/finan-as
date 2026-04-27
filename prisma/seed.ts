import { PrismaClient, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PERMISSION_DEFINITIONS, ROLE_DEFINITIONS } from '@acme/types';

const prisma = new PrismaClient();

async function main() {
  await prisma.permission.createMany({
    data: PERMISSION_DEFINITIONS,
    skipDuplicates: true,
  });

  for (const role of ROLE_DEFINITIONS) {
    const createdRole = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: {
        name: role.name,
        description: role.description,
      },
    });

    const permissionRecords = await prisma.permission.findMany({
      where: {
        code: { in: role.permissions },
      },
    });

    await prisma.rolePermission.deleteMany({
      where: { roleId: createdRole.id },
    });

    await prisma.rolePermission.createMany({
      data: permissionRecords.map((permission) => ({
        roleId: createdRole.id,
        permissionId: permission.id,
      })),
      skipDuplicates: true,
    });
  }

  const passwordHash = await bcrypt.hash('Admin@12345', 12);
  const superAdminRole = await prisma.role.findUniqueOrThrow({
    where: { name: 'Super Admin' },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {
      name: 'Super Admin',
      passwordHash,
      status: UserStatus.ACTIVE,
    },
    create: {
      name: 'Super Admin',
      email: 'admin@example.com',
      passwordHash,
      status: UserStatus.ACTIVE,
      phone: '+55 11 99999-0000',
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: admin.id,
        roleId: superAdminRole.id,
      },
    },
    update: {},
    create: {
      userId: admin.id,
      roleId: superAdminRole.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
