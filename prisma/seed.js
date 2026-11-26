import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedAdmin } from './seedAdmin.js';

const prisma = new PrismaClient();

async function main() {
  const admin = await seedAdmin(prisma, {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    previousEmail: process.env.ADMIN_PREVIOUS_EMAIL,
  });
  const email = admin.email;

  if (!(await prisma.profile.findFirst())) {
    await prisma.profile.create({
      data: {
        fullName: 'Your Name',
        headline: 'Full Stack Developer',
        tagline: 'I build things for the web.',
        bio: 'Short bio shown in the hero section.',
        about: 'Longer text for the About section.',
        email,
        location: 'Earth',
      },
    });
  }

  const settings = {
    siteTitle: 'My Portfolio',
    heroCta: { label: 'Hire me', href: '#contact' },
    footerText: '© Your Name. All rights reserved.',
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  if ((await prisma.skill.count()) === 0) {
    await prisma.skill.createMany({
      data: [
        { name: 'JavaScript', category: 'Languages', level: 90, order: 0 },
        { name: 'Node.js', category: 'Backend', level: 85, order: 1 },
        { name: 'PostgreSQL', category: 'Database', level: 80, order: 2 },
      ],
    });
  }

  console.log(`Seed complete. Admin login: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
