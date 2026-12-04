/**
 * Script to grant admin privileges to a user
 * 
 * Usage:
 *   npm run make-admin -- user@example.com
 */

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');

// Load environment variables
dotenv.config();

async function makeAdmin() {
  const targetEmail = process.argv[2];

  if (!targetEmail || targetEmail.trim().length === 0) {
    console.error('\n❌ ERROR: Email argument is required.');
    console.error('Usage: npm run make-admin -- <user-email>\n');
    console.error('Example: npm run make-admin -- admin@example.com\n');
    process.exit(1);
  }

  const normalizedEmail = targetEmail.toLowerCase().trim();

  try {
    console.log(`\n[make-admin] Connecting to database...`);
    await connectDB();

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      console.error(`\n❌ ERROR: No user found with email "${normalizedEmail}".`);
      console.error('Please ensure the user is registered first.\n');
      await mongoose.disconnect();
      process.exit(1);
    }

    if (user.role === 'admin') {
      console.log(`\nℹ️  INFO: User "${user.email}" (${user.name}) is ALREADY an admin.\n`);
      await mongoose.disconnect();
      process.exit(0);
    }

    user.role = 'admin';
    await user.save();

    console.log(`\n====================================================`);
    console.log(`🎉 SUCCESS: User promoted to Admin!`);
    console.log(`- Name:  ${user.name}`);
    console.log(`- Email: ${user.email}`);
    console.log(`- Role:  ${user.role}`);
    console.log(`- ID:    ${user._id}`);
    console.log(`====================================================\n`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error(`\n❌ ERROR: Failed to make user admin: ${err.message}\n`);
    await mongoose.disconnect();
    process.exit(1);
  }
}

makeAdmin();
