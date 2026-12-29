const test = require('node:test');
const assert = require('node:assert/strict');
const { matchJob } = require('../matching');

const job = {
  requiredSkills: ['JavaScript', 'React'],
  minimumEducation: 'bachelors',
  minimumExperienceYears: 2,
  minimumPerformanceScore: 70,
  field: 'Computer Science',
};

test('scores a candidate and explains a fully qualified match', () => {
  const result = matchJob({
    skills: ['javascript', 'React'],
    educationLevel: 'bachelors',
    experienceYears: 3,
    performanceScore: 90,
    field: 'computer science',
  }, job);

  assert.equal(result.score, 97);
  assert.deepEqual(result.breakdown, {
    skills: 35,
    education: 20,
    experience: 15,
    performance: 27,
  });
  assert.equal(result.qualified, true);
  assert.deepEqual(result.matchedSkills, ['javascript', 'react']);
  assert.deepEqual(result.missingSkills, []);
  assert.deepEqual(Object.values(result.requirements), [true, true, true, true]);
});

test('keeps a partial match visible and reports which requirements are missing', () => {
  const result = matchJob({
    skills: ['JavaScript'],
    educationLevel: 'diploma',
    experienceYears: 1,
    performanceScore: 60,
    field: 'Computer Science',
  }, job);

  assert.equal(result.score, 44);
  assert.equal(result.score, Object.values(result.breakdown).reduce((total, value) => total + value, 0));
  assert.equal(result.qualified, false);
  assert.deepEqual(result.missingSkills, ['react']);
  assert.deepEqual(result.requirements, {
    education: false,
    field: true,
    experience: false,
    performance: false,
  });
});

test('handles jobs with no skill or experience minimums', () => {
  const result = matchJob({ skills: [], educationLevel: 'high-school', performanceScore: 0 }, {
    requiredSkills: [],
    minimumEducation: 'high-school',
    minimumExperienceYears: 0,
    minimumPerformanceScore: 0,
  });

  assert.equal(result.score, 70);
  assert.equal(result.qualified, true);
});
