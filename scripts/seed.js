/**
 * Seed script — creates demo admin + user accounts and sample tasks
 * Run: node scripts/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Inline minimal models for seeding
const userSchema = new mongoose.Schema({
  name: String, email: String, password: String,
  role: { type: String, default: 'user' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});
const User = mongoose.model('User', userSchema);

const taskSchema = new mongoose.Schema({
  title: String, description: String,
  status: { type: String, default: 'todo' },
  priority: { type: String, default: 'medium' },
  owner: mongoose.Schema.Types.ObjectId,
  tags: [String],
}, { timestamps: true });
const Task = mongoose.model('Task', taskSchema);

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  await User.deleteMany({});
  await Task.deleteMany({});
  console.log('Cleared existing data');

  // Create admin
  const admin = new User({
    name: 'Super Admin',
    email: 'admin@taskflow.dev',
    password: 'Admin123',
    role: 'admin',
  });
  await admin.save();

  // Create regular user
  const user = new User({
    name: 'Jane Doe',
    email: 'user@taskflow.dev',
    password: 'User1234',
    role: 'user',
  });
  await user.save();

  // Create sample tasks
  const tasks = [
    { title: 'Set up CI/CD pipeline', description: 'Configure GitHub Actions for automated deployment', status: 'in_progress', priority: 'high', owner: admin._id, tags: ['devops', 'automation'] },
    { title: 'Write API documentation', description: 'Document all endpoints using Swagger/OpenAPI spec', status: 'todo', priority: 'medium', owner: admin._id, tags: ['docs'] },
    { title: 'Add Redis caching', description: 'Cache frequent queries to improve response time', status: 'todo', priority: 'low', owner: admin._id, tags: ['performance', 'redis'] },
    { title: 'Build dashboard UI', description: 'Create React frontend for task management', status: 'done', priority: 'high', owner: user._id, tags: ['frontend', 'react'] },
    { title: 'Write unit tests', description: 'Add Jest tests for auth and task controllers', status: 'todo', priority: 'medium', owner: user._id, tags: ['testing'] },
    { title: 'Setup rate limiting', description: 'Protect auth endpoints from brute force attacks', status: 'done', priority: 'high', owner: user._id, tags: ['security'] },
  ];

  await Task.insertMany(tasks);
  console.log('✅ Seeded:');
  console.log('   Admin — admin@taskflow.dev / Admin123');
  console.log('   User  — user@taskflow.dev / User1234');
  console.log(`   ${tasks.length} sample tasks created`);

  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
