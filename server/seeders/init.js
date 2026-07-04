const bcrypt = require('bcryptjs');
const { sequelize, Employee, User, Attendance, LeaveRequest, Notification, Payslip } = require('../models');

async function seed() {
  try {
    console.log('Connecting to database...');
    await sequelize.authenticate();
    console.log('Database connected successfully. Syncing database (force=true)...');
    await sequelize.sync({ force: true });
    console.log('Database tables recreated.');

    // Password hashing helper
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    console.log('Seeding employees and users...');

    const employeeData = [
      {
        employeeId: 'EMP001',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@hrpilot.com',
        phone: '+1-555-0101',
        address: '123 HR Lane, Suite A, Austin, TX',
        avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
        department: 'HR',
        designation: 'HR Director',
        role: 'Admin',
        status: 'Active',
        hireDate: '2023-01-15',
        salary: 95000.00,
        hourlyRate: 45.67,
        bankAccount: 'US12345678901234',
        taxId: 'TX-9876543'
      },
      {
        employeeId: 'EMP002',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@hrpilot.com',
        phone: '+1-555-0102',
        address: '456 Tech Blvd, Apt 4B, Austin, TX',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
        department: 'Engineering',
        designation: 'Sr Frontend Engineer',
        role: 'Employee',
        status: 'Active',
        hireDate: '2023-06-10',
        salary: 120000.00,
        hourlyRate: 57.69,
        bankAccount: 'US98765432109876',
        taxId: 'TX-1234567'
      },
      {
        employeeId: 'EMP003',
        firstName: 'Bob',
        lastName: 'Johnson',
        email: 'bob.johnson@hrpilot.com',
        phone: '+1-555-0103',
        address: '789 Deal Street, Dallas, TX',
        avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=120',
        department: 'Sales',
        designation: 'Sales Exec',
        role: 'Employee',
        status: 'Active',
        hireDate: '2024-02-01',
        salary: 70000.00,
        hourlyRate: 33.65,
        bankAccount: 'US11223344556677',
        taxId: 'TX-4455667'
      },
      {
        employeeId: 'EMP004',
        firstName: 'Alice',
        lastName: 'Williams',
        email: 'alice.williams@hrpilot.com',
        phone: '+1-555-0104',
        address: '321 Cloud Way, Austin, TX',
        avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120',
        department: 'Engineering',
        designation: 'Principal Architect',
        role: 'Employee',
        status: 'Active',
        hireDate: '2022-10-05',
        salary: 160000.00,
        hourlyRate: 76.92,
        bankAccount: 'US55667788990011',
        taxId: 'TX-8899001'
      },
      {
        employeeId: 'EMP005',
        firstName: 'Charlie',
        lastName: 'Brown',
        email: 'charlie.brown@hrpilot.com',
        phone: '+1-555-0105',
        address: '555 Creative Ave, Houston, TX',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
        department: 'Marketing',
        designation: 'Marketing Specialist',
        role: 'Employee',
        status: 'Active',
        hireDate: '2024-05-15',
        salary: 65000.00,
        hourlyRate: 31.25,
        bankAccount: 'US99887766554433',
        taxId: 'TX-2233445'
      }
    ];

    const employees = [];
    const users = [];

    for (const emp of employeeData) {
      const createdEmp = await Employee.create(emp);
      employees.push(createdEmp);

      const createdUser = await User.create({
        email: emp.email,
        password: hashedPassword,
        role: emp.role,
        isVerified: true,
        verificationCode: null,
        employeeId: createdEmp.id
      });
      users.push(createdUser);
    }

    console.log(`Seeded ${employees.length} employees and corresponding users.`);

    // Seed recent attendance clocks (last 5 business days: June 29, 2026 to July 3, 2026)
    console.log('Seeding attendance data...');
    const dates = ['2026-06-29', '2026-06-30', '2026-07-01', '2026-07-02', '2026-07-03'];
    
    for (const emp of employees) {
      for (let i = 0; i < dates.length; i++) {
        const date = dates[i];
        
        // Random check-in between 08:30 and 09:30
        const inHour = Math.floor(Math.random() * 2) === 0 ? 8 : 9;
        const inMinute = inHour === 8 ? Math.floor(Math.random() * 30) + 30 : Math.floor(Math.random() * 15);
        const clockIn = new Date(`${date}T0${inHour}:${inMinute < 10 ? '0' + inMinute : inMinute}:00.000Z`);

        // Random check-out between 17:00 and 18:30
        const outHour = 17 + Math.floor(Math.random() * 2); // 17 or 18
        const outMinute = Math.floor(Math.random() * 60);
        const clockOut = new Date(`${date}T${outHour}:${outMinute < 10 ? '0' + outMinute : outMinute}:00.000Z`);

        // Check status (if clockIn is after 09:05, marked as Late, otherwise Present)
        let status = 'Present';
        if (inHour === 9 && inMinute > 5) {
          status = 'Late';
        }

        // Calculate hours worked (difference in milliseconds)
        const hoursWorked = (clockOut - clockIn) / (1000 * 60 * 60);
        const overtimeHours = hoursWorked > 8 ? parseFloat((hoursWorked - 8).toFixed(2)) : 0;

        await Attendance.create({
          employeeId: emp.id,
          date,
          clockIn,
          clockOut,
          status,
          overtimeHours,
          isManualOverride: false,
          overrideReason: null
        });
      }
    }
    console.log('Seeded recent attendance clocks.');

    // Seed historic leave requests
    console.log('Seeding historic leaves...');
    const leaves = [
      {
        employeeId: employees[1].id, // John Doe
        leaveType: 'Annual',
        startDate: '2026-05-10',
        endDate: '2026-05-15',
        durationDays: 5,
        reason: 'Family vacation to Hawaii.',
        status: 'Approved',
        remarks: 'Approved by Jane Smith. Enjoy your time off!',
        appliedDate: '2026-04-15'
      },
      {
        employeeId: employees[2].id, // Bob Johnson
        leaveType: 'Sick',
        startDate: '2026-06-18',
        endDate: '2026-06-19',
        durationDays: 2,
        reason: 'Flu symptoms and fever.',
        status: 'Approved',
        remarks: 'Recover soon!',
        appliedDate: '2026-06-18'
      },
      {
        employeeId: employees[3].id, // Alice Williams
        leaveType: 'Casual',
        startDate: '2026-07-15',
        endDate: '2026-07-16',
        durationDays: 2,
        reason: 'Personal appointments.',
        status: 'Pending',
        remarks: null,
        appliedDate: '2026-07-02'
      },
      {
        employeeId: employees[4].id, // Charlie Brown
        leaveType: 'Unpaid',
        startDate: '2026-08-01',
        endDate: '2026-08-05',
        durationDays: 5,
        reason: 'Personal creative project development.',
        status: 'Pending',
        remarks: null,
        appliedDate: '2026-07-03'
      }
    ];

    for (const leave of leaves) {
      await LeaveRequest.create(leave);
    }
    console.log('Seeded historic leave requests.');

    // Seed some notifications
    console.log('Seeding notifications...');
    const notifications = [
      {
        employeeId: employees[0].id, // Jane
        title: 'New Leave Request',
        message: 'Alice Williams has requested 2 days of Casual Leave starting on 2026-07-15.',
        type: 'Leave',
        isRead: false
      },
      {
        employeeId: employees[0].id, // Jane
        title: 'New Leave Request',
        message: 'Charlie Brown has requested 5 days of Unpaid Leave starting on 2026-08-01.',
        type: 'Leave',
        isRead: false
      },
      {
        employeeId: employees[1].id, // John
        title: 'Leave Approved',
        message: 'Your leave request for 2026-05-10 to 2026-05-15 has been approved.',
        type: 'Leave',
        isRead: true
      },
      {
        employeeId: employees[2].id, // Bob
        title: 'Leave Approved',
        message: 'Your sick leave request for 2026-06-18 to 2026-06-19 has been approved.',
        type: 'Leave',
        isRead: true
      }
    ];

    for (const notif of notifications) {
      await Notification.create(notif);
    }
    console.log('Seeded notifications.');

    // Seed historic Payslips (May and June 2026)
    console.log('Seeding historic payslips...');
    for (const emp of employees) {
      // May 2026 Payslip
      const basicSalaryMay = parseFloat((emp.salary / 12).toFixed(2));
      const allowancesMay = parseFloat((emp.salary * 0.05 / 12).toFixed(2)); // 5% allowance
      const deductionsMay = parseFloat((emp.salary * 0.10 / 12).toFixed(2)); // 10% tax/deductions
      const netPayMay = parseFloat((basicSalaryMay + allowancesMay - deductionsMay).toFixed(2));

      await Payslip.create({
        employeeId: emp.id,
        payPeriodStart: '2026-05-01',
        payPeriodEnd: '2026-05-31',
        basicSalary: basicSalaryMay,
        allowances: allowancesMay,
        deductions: deductionsMay,
        netPay: netPayMay,
        status: 'Paid',
        generatedDate: '2026-05-28'
      });

      // June 2026 Payslip
      const basicSalaryJune = parseFloat((emp.salary / 12).toFixed(2));
      const allowancesJune = parseFloat((emp.salary * 0.05 / 12).toFixed(2));
      const deductionsJune = parseFloat((emp.salary * 0.10 / 12).toFixed(2));
      const netPayJune = parseFloat((basicSalaryJune + allowancesJune - deductionsJune).toFixed(2));

      await Payslip.create({
        employeeId: emp.id,
        payPeriodStart: '2026-06-01',
        payPeriodEnd: '2026-06-30',
        basicSalary: basicSalaryJune,
        allowances: allowancesJune,
        deductions: deductionsJune,
        netPay: netPayJune,
        status: 'Paid',
        generatedDate: '2026-06-28'
      });
    }
    console.log('Seeded historic payslips.');

    console.log('Database initialization and seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

// Check if run directly
if (require.main === module) {
  seed();
}

module.exports = seed;
