import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.attendance.deleteMany({});
  await prisma.leaveRequest.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.employee.deleteMany({});
  await prisma.user.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);

  const usersData = [
    {
      email: 'jane.admin@hrpilot.com',
      role: 'ADMIN',
      firstName: 'Jane',
      lastName: 'Smith',
      department: 'Management',
      position: 'HR Director',
      salary: 120000,
      mobile: '+1 (555) 019-2834',
      about: 'Director of Human Resources with over 12 years of experience in talent management, organizational development, and compliance. Passionate about designing robust employee systems and fostering positive corporate culture.',
      skills: 'Leadership, Strategic Planning, Labor Law, Performance Management',
      interests: 'Reading, Hiking, Public Speaking',
      certifications: 'SHRM-SCP, SPHR',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuACjeyAEt00S-N0nI9-9AciSxQL3BQ7Ly1kOfQ4gtrVIDAZLliNX-_imQXtWmThrDuztQN7TtRoHQsj7Kfnhk5HK-Yd2PZykEU723cAOGfn63A2wFQeLrfehJWfBQyCnHkAhTFWEpnIAZp7-zQswDaHbli1cz2KCr4fN7eHAW8Ks3tJw-vJPXOeLaQjJlw2cVIbqqPWEuwQ7L4wlsiXtTOBhFi11vtV9snHkE7FvDAy_9HvAmfNiYMxZ3hkLwV7uTXF58oH5mrVsBY',
      emergencyContactName: 'Robert Smith',
      emergencyContactRelation: 'Spouse',
      emergencyContactPhone: '+1 (555) 019-2835'
    },
    {
      email: 'john.employee@hrpilot.com',
      role: 'EMPLOYEE',
      firstName: 'John',
      lastName: 'Doe',
      department: 'Engineering',
      position: 'Associate Developer',
      salary: 50000,
      mobile: '+1 (555) 321-4567',
      about: 'Junior Full Stack Engineer focusing on developing corporate operations tools. Experienced in React, Node.js, and SQLite databases.',
      skills: 'React, TypeScript, SQL, Node.js',
      interests: 'Gaming, Chess, Running',
      certifications: 'AWS Certified Cloud Practitioner',
      avatarUrl: '',
      emergencyContactName: 'Mary Doe',
      emergencyContactRelation: 'Mother',
      emergencyContactPhone: '+1 (555) 321-4568'
    },
    {
      email: 'elena.rodriguez@hrpilot.com',
      role: 'HR',
      firstName: 'Elena',
      lastName: 'Rodriguez',
      department: 'People & Culture',
      position: 'Senior HR Partner',
      salary: 85000,
      mobile: '+1 (555) 123-4567',
      about: 'Experienced HR professional with over 8 years in tech recruitment and organizational development. Elena specializes in building high-performing teams and fostering inclusive workplace cultures. At HRPilot, she leads strategic hiring initiatives and employee engagement programs.',
      skills: 'Strategic Recruitment, Employee Engagement, Data Analysis, Labor Law',
      interests: 'Rock Climbing, Modern Jazz, Urban Gardening, Photography',
      certifications: 'SHRM-CP Certified, PHR Professional',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBRcuyDr0sL7fz0ocri9zQQNdol3GQ9ql7aN_KEO3n66l9xacgIiGsO3X6wdBoHhE3u5_VqQj6q4WHXix4IwSx_fE3d_nfHSI3JNOWfJOuEeILMlVuYY_uM0WMoUTUgbAtE9sRIrGAzSvXqY8YS5c0QO2aS3ybD0-AYkCRD0TN-E61MysaQV2So3irn5jX2cMYpArsf9c5DUrIWkaj7KGI1ZGwz4F6lbyxvgMT40Uqfm8VpMHupx1FgbnVy8qwjtc3TLHmndSg82Ug',
      emergencyContactName: 'Roberto Rodriguez',
      emergencyContactRelation: 'Husband',
      emergencyContactPhone: '+1 (555) 123-9999'
    },
    {
      email: 'arjun.deshmukh@hrpilot.com',
      role: 'EMPLOYEE',
      firstName: 'Arjun',
      lastName: 'Deshmukh',
      department: 'Engineering',
      position: 'Senior Software Engineer',
      salary: 110000,
      mobile: '+91 98765 43210',
      about: 'Senior Backend Engineer leading infrastructure migration to SQLite and Prisma client database optimization. Enjoys system design and performance fine-tuning.',
      skills: 'Prisma, SQLite, Redis, Express, Docker, Architecture',
      interests: 'Biking, Cricket, Playing Guitar',
      certifications: 'Certified Kubernetes Administrator (CKA)',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAoNy_12sUdwhkI69J6CZjegZHV4ERM8f8s-8rzgB65QwJecZROL2hmRp0hZK4V6jkvDdmGzjxfw1BOJm_6tVYJtk7XdZOdr2SznaxPRjAXeQj_CADXOMbbh6vjWNd9kPFrjzhlHvm0WUG7ASUwbdeZ2UMGtoH4HOVf59RS8kKRnltxnlK68oUrrwZ6WabySyXt8d5FUCo2lvGITHP3bMTTNteqnTT7MHf0V8_zydnyZkPVPNuHNCphcDKAq4mP0zXgLZB-yng6O4g',
      emergencyContactName: 'Meera Deshmukh',
      emergencyContactRelation: 'Spouse',
      emergencyContactPhone: '+91 98765 99999'
    },
    {
      email: 'marcus.thorne@hrpilot.com',
      role: 'EMPLOYEE',
      firstName: 'Marcus',
      lastName: 'Thorne',
      department: 'Design',
      position: 'Senior Product Designer',
      salary: 95000,
      mobile: '+1 (555) 890-1234',
      about: 'Creative designer specializing in building clean, linear, high-density enterprise SaaS layouts. Creator of the HRPilot design language.',
      skills: 'UI/UX Design, Figma, Tailwind CSS, Motion Design',
      interests: 'Sketching, Architecture, Typography',
      certifications: 'Figma Professional Designer',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDNpu1GcIvF3EfHIq07y-jfSf8GZZhw5arFxImbKZQudMyFtsJ_3zMFcjQlC0An5e4IdL9gN-aiB8PWIeDQ202HeStddya42HiPzJx5ENiVyBPl1l2fEvSlxhH2MYmWg83jjxz14OzTiEl3KuWkAHydVrhFtetAsC4nprhYCq1pb9E-d9nRmx2S8OqsaRuWDKCgb9oA1xsKrb-N6u5bk-EJSrZXevPGeM-zPw6xLn8K76Sj8aqAdtWMGW0uuWR7TryFKZwYpeJKEc4',
      emergencyContactName: 'Sarah Jenkins',
      emergencyContactRelation: 'Sister',
      emergencyContactPhone: '+1 (555) 890-5678'
    }
  ];

  for (const u of usersData) {
    const user = await prisma.user.create({
      data: {
        email: u.email,
        password: passwordHash,
        role: u.role,
        employee: {
          create: {
            firstName: u.firstName,
            lastName: u.lastName,
            department: u.department,
            position: u.position,
            salary: u.salary,
            mobile: u.mobile,
            about: u.about,
            skills: u.skills,
            interests: u.interests,
            certifications: u.certifications,
            avatarUrl: u.avatarUrl,
            emergencyContactName: u.emergencyContactName,
            emergencyContactRelation: u.emergencyContactRelation,
            emergencyContactPhone: u.emergencyContactPhone
          }
        }
      }
    });
    console.log(`Created user ${user.email} with role ${user.role}`);
  }

  // Create some initial attendance logs
  const arjun = await prisma.employee.findFirst({ where: { firstName: 'Arjun' } });
  const marcus = await prisma.employee.findFirst({ where: { firstName: 'Marcus' } });

  if (arjun && marcus) {
    // Arjun attendances
    await prisma.attendance.createMany({
      data: [
        {
          employeeId: arjun.id,
          date: new Date(Date.now() - 24 * 60 * 60 * 1000), // yesterday
          clockIn: new Date(new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(9, 15, 0)),
          clockOut: new Date(new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(18, 15, 0)),
          status: 'PRESENT'
        },
        {
          employeeId: arjun.id,
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          clockIn: new Date(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).setHours(10, 45, 0)),
          clockOut: new Date(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).setHours(19, 45, 0)),
          status: 'LATE'
        }
      ]
    });

    // Marcus attendances
    await prisma.attendance.createMany({
      data: [
        {
          employeeId: marcus.id,
          date: new Date(Date.now() - 24 * 60 * 60 * 1000),
          clockIn: new Date(new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(8, 55, 0)),
          clockOut: new Date(new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(17, 30, 0)),
          status: 'PRESENT'
        }
      ]
    });

    // Create a pending leave request for Marcus
    await prisma.leaveRequest.create({
      data: {
        employeeId: marcus.id,
        type: 'ANNUAL',
        startDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
        reason: 'Family event and Q4 prep',
        status: 'PENDING'
      }
    });

    // Create an approved leave request for Arjun
    await prisma.leaveRequest.create({
      data: {
        employeeId: arjun.id,
        type: 'SICK',
        startDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        reason: 'Medical checkup',
        status: 'APPROVED'
      }
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
