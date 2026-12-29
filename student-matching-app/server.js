const express = require('express');
const mongoose = require('mongoose');
const path = require('node:path');
const { matchJob } = require('./matching');

const app = express();
const educationLevels = ['high-school', 'diploma', 'bachelors', 'masters', 'doctorate'];
const workModes = ['On-site', 'Hybrid', 'Remote'];

const profileSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  },
  educationLevel: { type: String, required: true, enum: educationLevels },
  field: { type: String, required: true, trim: true, maxlength: 100 },
  experienceYears: { type: Number, required: true, min: 0, max: 60 },
  performanceScore: { type: Number, required: true, min: 0, max: 100 },
  skills: { type: [String], default: [], validate: [(skills) => skills.length <= 40, 'Use no more than 40 skills'] },
  preferredLocation: { type: String, trim: true, maxlength: 100, default: '' },
  preferredWorkMode: { type: String, enum: [...workModes, 'Any'], default: 'Any' },
}, { timestamps: true });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: { type: String, required: true },
  workMode: { type: String, required: true, enum: workModes },
  employmentType: { type: String, required: true },
  salary: { type: String, required: true },
  description: { type: String, required: true },
  field: { type: String, default: '' },
  minimumEducation: { type: String, required: true, enum: educationLevels },
  minimumExperienceYears: { type: Number, required: true, min: 0 },
  minimumPerformanceScore: { type: Number, required: true, min: 0, max: 100 },
  requiredSkills: { type: [String], default: [] },
}, { timestamps: true });

const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
const Job = mongoose.models.Job || mongoose.model('Job', jobSchema);

const sampleJobs = [
  {
    title: 'Junior Frontend Developer', company: 'Northstar Studio', location: 'Bengaluru',
    workMode: 'Hybrid', employmentType: 'Full-time', salary: '₹5–8 LPA',
    description: 'Build accessible, responsive product experiences with a collaborative engineering team.',
    field: 'Computer Science', minimumEducation: 'bachelors', minimumExperienceYears: 0,
    minimumPerformanceScore: 65, requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React'],
  },
  {
    title: 'Software Engineer', company: 'Orbit Labs', location: 'Pune',
    workMode: 'Remote', employmentType: 'Full-time', salary: '₹8–14 LPA',
    description: 'Ship dependable web features and work across APIs, data, and modern frontend tooling.',
    field: 'Computer Science', minimumEducation: 'bachelors', minimumExperienceYears: 1,
    minimumPerformanceScore: 75, requiredSkills: ['JavaScript', 'Node.js', 'MongoDB', 'React'],
  },
  {
    title: 'Data Analyst', company: 'Juniper Analytics', location: 'Delhi NCR',
    workMode: 'On-site', employmentType: 'Full-time', salary: '₹6–10 LPA',
    description: 'Turn business questions into useful dashboards, clear analysis, and measurable insights.',
    field: 'Data Analytics', minimumEducation: 'bachelors', minimumExperienceYears: 1,
    minimumPerformanceScore: 70, requiredSkills: ['SQL', 'Excel', 'Python', 'Power BI'],
  },
  {
    title: 'Product Design Associate', company: 'Paperplane', location: 'Mumbai',
    workMode: 'Hybrid', employmentType: 'Full-time', salary: '₹5–9 LPA',
    description: 'Help research, prototype, and refine thoughtful experiences for real customer needs.',
    field: 'Design', minimumEducation: 'bachelors', minimumExperienceYears: 0,
    minimumPerformanceScore: 65, requiredSkills: ['Figma', 'User research', 'Prototyping', 'Communication'],
  },
  {
    title: 'Backend Developer', company: 'Pinecone Systems', location: 'Hyderabad',
    workMode: 'Remote', employmentType: 'Full-time', salary: '₹9–15 LPA',
    description: 'Design and maintain scalable services, data models, and well-tested APIs.',
    field: 'Computer Science', minimumEducation: 'bachelors', minimumExperienceYears: 2,
    minimumPerformanceScore: 80, requiredSkills: ['Node.js', 'MongoDB', 'REST APIs', 'Testing'],
  },
  {
    title: 'Technical Support Engineer', company: 'Brightdesk', location: 'Chennai',
    workMode: 'On-site', employmentType: 'Full-time', salary: '₹4–7 LPA',
    description: 'Solve customer problems with empathy and help teams improve product reliability.',
    field: 'Information Technology', minimumEducation: 'diploma', minimumExperienceYears: 0,
    minimumPerformanceScore: 60, requiredSkills: ['Troubleshooting', 'Communication', 'Networking'],
  },
];

app.use(express.json({ limit: '32kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.get('/api/jobs', async (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const workMode = String(req.query.workMode || '').trim();
  const jobs = (await Job.find().sort({ createdAt: -1 }).lean())
    .filter((job) => !search || [job.title, job.company, job.location, ...(job.requiredSkills || [])]
      .some((value) => value.toLowerCase().includes(search)))
    .filter((job) => !workMode || job.workMode === workMode);
  res.json(jobs);
});

app.post('/api/profiles', async (req, res) => {
  const profile = await Profile.create(profileFromRequest(req.body));
  res.status(201).json(profile);
});

app.get('/api/profiles/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid profile id.' });
  }
  const profile = await Profile.findById(req.params.id).lean();
  if (!profile) return res.status(404).json({ message: 'Profile not found.' });
  res.json(profile);
});

app.put('/api/profiles/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid profile id.' });
  }
  const profile = await Profile.findByIdAndUpdate(
    req.params.id,
    profileFromRequest(req.body),
    { new: true, runValidators: true },
  );
  if (!profile) return res.status(404).json({ message: 'Profile not found.' });
  res.json(profile);
});

app.get('/api/matches/:profileId', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.profileId)) {
    return res.status(400).json({ message: 'Invalid profile id.' });
  }
  const profile = await Profile.findById(req.params.profileId).lean();
  if (!profile) return res.status(404).json({ message: 'Profile not found.' });

  const jobs = await Job.find().lean();
  const search = String(req.query.q || '').trim().toLowerCase();
  const workMode = String(req.query.workMode || '').trim();
  const eligibleOnly = req.query.eligible === 'true';
  const results = jobs
    .map((job) => ({ ...job, match: matchJob(profile, job) }))
    .filter((job) => !search || [job.title, job.company, job.location, ...(job.requiredSkills || [])]
      .some((value) => value.toLowerCase().includes(search)))
    .filter((job) => !workMode || job.workMode === workMode)
    .filter((job) => !eligibleOnly || job.match.qualified)
    .sort((a, b) => b.match.score - a.match.score);

  res.json(results);
});

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found.' }));

app.use((error, req, res, next) => {
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: error.message });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: 'Invalid value.' });
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Request body must be valid JSON.' });
  }
  if (error.status === 400) {
    return res.status(400).json({ message: error.message });
  }
  console.error('Request failed:', error);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

function profileFromRequest(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    const error = new Error('Profile details must be provided as an object.');
    error.status = 400;
    throw error;
  }
  if (body.skills !== undefined && !Array.isArray(body.skills)) {
    const error = new Error('Skills must be provided as a list.');
    error.status = 400;
    throw error;
  }
  return {
    name: body.name,
    email: body.email,
    educationLevel: body.educationLevel,
    field: body.field,
    experienceYears: body.experienceYears,
    performanceScore: body.performanceScore,
    skills: body.skills || [],
    preferredLocation: body.preferredLocation,
    preferredWorkMode: body.preferredWorkMode || 'Any',
  };
}

async function seedJobs() {
  if (await Job.exists()) return;
  await Job.insertMany(sampleJobs);
  console.log(`Added ${sampleJobs.length} example jobs.`);
}

async function startServer() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/talentbridge';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB.');
  await seedJobs();

  const port = Number(process.env.PORT) || 5000;
  const host = process.env.HOST || '127.0.0.1';
  const server = app.listen(port, host);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  console.log(`TalentBridge is running at http://${host}:${port}`);
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Could not start TalentBridge:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
