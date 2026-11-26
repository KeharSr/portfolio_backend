import bcrypt from 'bcryptjs';

// An explicit previous email identifies the account to rename; never guess by row order.
export async function seedAdmin(prisma, { email, password, previousEmail } = {}) {
  email = email?.trim().toLowerCase();
  previousEmail = previousEmail?.trim().toLowerCase();
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running the seed');
  }

  const credentials = { email, password: await bcrypt.hash(password, 10) };
  if (previousEmail && previousEmail !== email) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email: previousEmail } });
      if (!existing) {
        throw new Error('ADMIN_PREVIOUS_EMAIL was not found. After a successful rename, remove ADMIN_PREVIOUS_EMAIL before seeding again.');
      }
      // Replace the duplicate created by earlier seeds while preserving the original admin ID.
      const duplicate = await tx.user.findUnique({ where: { email } });
      if (duplicate && duplicate.id !== existing.id) {
        await tx.user.delete({ where: { id: duplicate.id } });
      }
      return tx.user.update({ where: { id: existing.id }, data: credentials });
    });
  }

  return prisma.user.upsert({
    where: { email },
    update: credentials,
    create: { ...credentials, name: 'Admin' },
  });
}
