const EDUCATION_LEVELS = ['high-school', 'diploma', 'bachelors', 'masters', 'doctorate'];
const EDUCATION_RANK = new Map(EDUCATION_LEVELS.map((level, index) => [level, index]));

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function matchJob(profile, job) {
  const profileSkills = new Set((profile.skills || []).map(normalize));
  const requiredSkills = [...new Set((job.requiredSkills || []).map(normalize))];
  const matchedSkills = requiredSkills.filter((skill) => profileSkills.has(skill));
  const missingSkills = requiredSkills.filter((skill) => !profileSkills.has(skill));
  const skillScore = requiredSkills.length === 0
    ? 35
    : (matchedSkills.length / requiredSkills.length) * 35;

  const candidateEducation = EDUCATION_RANK.get(normalize(profile.educationLevel)) ?? -1;
  const requiredEducation = EDUCATION_RANK.get(normalize(job.minimumEducation)) ?? 0;
  const educationQualified = candidateEducation >= requiredEducation;
  const educationScore = educationQualified ? 20 : 0;

  const experience = Math.max(0, Number(profile.experienceYears) || 0);
  const minimumExperience = Math.max(0, Number(job.minimumExperienceYears) || 0);
  const experienceQualified = experience >= minimumExperience;
  const experienceScore = minimumExperience === 0
    ? 15
    : Math.min(experience / minimumExperience, 1) * 15;

  const performance = Math.min(100, Math.max(0, Number(profile.performanceScore) || 0));
  const minimumPerformance = Math.min(100, Math.max(0, Number(job.minimumPerformanceScore) || 0));
  const performanceQualified = performance >= minimumPerformance;
  const performanceScore = performance * 0.3;
  const fieldQualified = !job.field || normalize(profile.field) === normalize(job.field);
  const breakdown = {
    skills: Math.round(skillScore),
    education: educationScore,
    experience: Math.round(experienceScore),
    performance: Math.round(performanceScore),
  };

  return {
    score: Object.values(breakdown).reduce((total, value) => total + value, 0),
    breakdown,
    qualified: educationQualified && experienceQualified && performanceQualified && fieldQualified,
    matchedSkills,
    missingSkills,
    requirements: {
      education: educationQualified,
      field: fieldQualified,
      experience: experienceQualified,
      performance: performanceQualified,
    },
  };
}

module.exports = { matchJob };
