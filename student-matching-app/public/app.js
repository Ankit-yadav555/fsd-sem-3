const profileStorageKey = 'talentbridge-profile-id';
const savedStorageKey = 'talentbridge-saved-jobs';
const educationLabels = {
  'high-school': 'High school',
  diploma: 'Diploma',
  bachelors: "Bachelor's",
  masters: "Master's",
  doctorate: 'Doctorate',
};

const state = {
  profile: null,
  profileId: localStorage.getItem(profileStorageKey),
  jobs: [],
  saved: loadSavedJobs(),
  savedOnly: false,
  toastTimer: null,
};

function loadSavedJobs() {
  try {
    const saved = JSON.parse(localStorage.getItem(savedStorageKey) || '[]');
    return new Set(Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

const elements = {
  jobs: document.querySelector('#jobs-grid'),
  count: document.querySelector('#jobs-count'),
  subtitle: document.querySelector('#jobs-subtitle'),
  notice: document.querySelector('#profile-notice'),
  empty: document.querySelector('#empty-state'),
  search: document.querySelector('#search'),
  workMode: document.querySelector('#work-mode'),
  qualification: document.querySelector('#qualification'),
  profileDialog: document.querySelector('#profile-dialog'),
  profileForm: document.querySelector('#profile-form'),
  formError: document.querySelector('#form-error'),
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function getInitial(name) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

function notify(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}

function openProfileDialog() {
  elements.formError.classList.add('hidden');
  if (state.profile) {
    const profile = state.profile;
    for (const [key, value] of Object.entries(profile)) {
      const input = elements.profileForm.elements.namedItem(key);
      if (input) input.value = Array.isArray(value) ? value.join(', ') : value;
    }
  } else {
    elements.profileForm.reset();
  }
  elements.profileDialog.showModal();
}

function renderProfile() {
  const name = state.profile?.name;
  document.querySelector('#avatar').textContent = getInitial(name);
  document.querySelector('#welcome-title').innerHTML = name
    ? `Good to have you, <span>${escapeHtml(name.split(' ')[0])}.</span>`
    : 'Find work that <span>fits you.</span>';
  document.querySelector('#edit-profile').innerHTML = name
    ? 'Edit your profile <span>↗</span>'
    : 'Set up your profile <span>↗</span>';
  elements.qualification.disabled = !name;
  elements.notice.classList.toggle('hidden', Boolean(name));
  elements.subtitle.textContent = name
    ? `Ranked around your ${escapeHtml(state.profile.field)} background and strengths.`
    : 'A little more you, in every opportunity.';
  document.querySelector('#saved-count').textContent = String(state.saved.size);
}

function jobCard(job) {
  const saved = state.saved.has(job._id);
  const match = job.match;
  const fit = match ? `<div class="match-line">
    <div class="match-score ${match.score >= 75 ? 'score-strong' : ''}"><span>${match.score}%</span><small>fit</small></div>
    <div class="match-copy"><strong>${match.qualified ? 'You meet the requirements' : 'Your potential fit'}</strong><span>${match.matchedSkills.length} of ${match.matchedSkills.length + match.missingSkills.length} key skills match</span></div>
    <div class="match-meter"><span style="width:${match.score}%"></span></div>
  </div>` : '';
  const skills = match?.matchedSkills?.length
    ? match.matchedSkills.slice(0, 3).map((skill) => `<span class="skill-tag">${escapeHtml(skill)}</span>`).join('')
    : (job.requiredSkills || []).slice(0, 3).map((skill) => `<span class="skill-tag">${escapeHtml(skill)}</span>`).join('');

  return `<article class="job-card">
    <div class="job-top"><div class="company-logo logo-${Math.abs(job.company.charCodeAt(0)) % 5}">${escapeHtml(job.company.slice(0, 1))}</div>
      <button class="save-button ${saved ? 'is-saved' : ''}" type="button" data-save="${escapeHtml(job._id)}" aria-label="${saved ? 'Remove saved role' : 'Save role'}">${saved ? '♥' : '♡'}</button>
    </div>
    <div class="job-company">${escapeHtml(job.company)}</div><h3>${escapeHtml(job.title)}</h3>
    <div class="job-meta"><span>⌖ ${escapeHtml(job.location)}</span><span>◷ ${escapeHtml(job.workMode)}</span><span>${escapeHtml(job.employmentType)}</span></div>
    ${fit}
    <div class="job-skills">${skills}</div>
    <div class="job-bottom"><span class="salary">${escapeHtml(job.salary)} <small>/ year</small></span>
      <button class="details-button" type="button" data-details="${escapeHtml(job._id)}">Role details <span>→</span></button></div>
  </article>`;
}

function renderJobs() {
  let jobs = [...state.jobs];
  if (state.savedOnly) jobs = jobs.filter((job) => state.saved.has(job._id));
  elements.jobs.innerHTML = jobs.map(jobCard).join('');
  elements.count.textContent = String(jobs.length).padStart(2, '0');
  elements.empty.classList.toggle('hidden', jobs.length > 0);
  elements.jobs.classList.toggle('hidden', jobs.length === 0);
  document.querySelector('#jobs-heading').firstChild.textContent = state.savedOnly ? 'Your saved roles ' : 'Your opportunity board ';
}

async function loadJobs() {
  const params = new URLSearchParams();
  if (elements.search.value.trim()) params.set('q', elements.search.value.trim());
  if (elements.workMode.value) params.set('workMode', elements.workMode.value);
  if (elements.qualification.value) params.set('eligible', elements.qualification.value);
  try {
    state.jobs = state.profileId
      ? await api(`/api/matches/${encodeURIComponent(state.profileId)}?${params}`)
      : await api(`/api/jobs?${params}`);
    renderJobs();
  } catch (error) {
    elements.jobs.innerHTML = `<div class="load-error"><strong>We couldn't load opportunities.</strong><span>${escapeHtml(error.message)}</span><button class="button button-outline" id="retry-jobs" type="button">Try again</button></div>`;
    elements.jobs.classList.remove('hidden');
    elements.empty.classList.add('hidden');
    document.querySelector('#retry-jobs').addEventListener('click', loadJobs);
  }
}

function showJobDetails(id) {
  const job = state.jobs.find((item) => item._id === id);
  if (!job) return;
  const match = job.match;
  const detail = document.querySelector('#detail-content');
  detail.innerHTML = `<div class="dialog-head"><div><div class="eyebrow section-eyebrow">${escapeHtml(job.company.toUpperCase())}</div><h2 id="detail-title">${escapeHtml(job.title)}</h2><p>${escapeHtml(job.location)} · ${escapeHtml(job.workMode)} · ${escapeHtml(job.employmentType)}</p></div><button class="dialog-close" id="close-detail" type="button" aria-label="Close">×</button></div>
    <p class="detail-description">${escapeHtml(job.description)}</p>
    <div class="detail-salary">${escapeHtml(job.salary)} <span>per year</span></div>
    ${match ? `<div class="detail-match"><strong>${match.score}% match</strong><span>${match.qualified ? 'You meet all listed minimum qualifications.' : 'Your experience may not meet every listed minimum yet.'}</span></div>
    <div class="score-breakdown" aria-label="Match score breakdown">${Object.entries(match.breakdown).map(([label, score]) => `<div class="score-row"><span>${escapeHtml(label)}</span><span class="score-track"><i style="width:${score / ({ skills: 35, education: 20, experience: 15, performance: 30 }[label]) * 100}%"></i></span><b>${score}</b></div>`).join('')}</div>` : ''}
    <h3 class="detail-subhead">What they're looking for</h3>
    <div class="requirements-list"><span>${escapeHtml(educationLabels[job.minimumEducation] || job.minimumEducation)}${job.field ? ` · ${escapeHtml(job.field)}` : ''}</span><span>${job.minimumExperienceYears}+ years experience</span><span>Performance score of ${job.minimumPerformanceScore}+</span></div>
    <h3 class="detail-subhead">Key skills</h3><div class="job-skills detail-skills">${(job.requiredSkills || []).map((skill) => `<span class="skill-tag ${match?.matchedSkills.includes(skill.toLowerCase()) ? 'skill-matched' : ''}">${escapeHtml(skill)}</span>`).join('')}</div>
    <div class="dialog-actions detail-actions"><span>Save this role to come back to it later.</span><button class="button ${state.saved.has(job._id) ? 'button-outline' : 'button-dark'}" id="detail-save" type="button">${state.saved.has(job._id) ? 'Saved ♥' : 'Save this role ♡'}</button></div>`;
  document.querySelector('#close-detail').addEventListener('click', () => document.querySelector('#detail-dialog').close());
  document.querySelector('#detail-save').addEventListener('click', () => toggleSaved(job._id));
  document.querySelector('#detail-dialog').showModal();
}

function toggleSaved(id) {
  if (state.saved.has(id)) {
    state.saved.delete(id);
    notify('Role removed from your saved list.');
  } else {
    state.saved.add(id);
    notify('Role saved for later.');
  }
  localStorage.setItem(savedStorageKey, JSON.stringify([...state.saved]));
  document.querySelector('#saved-count').textContent = String(state.saved.size);
  const openDetail = document.querySelector('#detail-dialog');
  if (openDetail.open) showJobDetails(id);
  else renderJobs();
}

elements.jobs.addEventListener('click', (event) => {
  const saveButton = event.target.closest('[data-save]');
  const detailsButton = event.target.closest('[data-details]');
  if (saveButton) toggleSaved(saveButton.dataset.save);
  if (detailsButton) showJobDetails(detailsButton.dataset.details);
});

elements.profileForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = document.querySelector('#submit-profile');
  submit.disabled = true;
  elements.formError.classList.add('hidden');
  const form = new FormData(elements.profileForm);
  const profile = {
    name: form.get('name').trim(),
    email: form.get('email').trim(),
    educationLevel: form.get('educationLevel'),
    field: form.get('field').trim(),
    experienceYears: Number(form.get('experienceYears')),
    performanceScore: Number(form.get('performanceScore')),
    skills: form.get('skills').split(',').map((skill) => skill.trim()).filter(Boolean),
    preferredLocation: form.get('preferredLocation').trim(),
    preferredWorkMode: form.get('preferredWorkMode'),
  };
  try {
    state.profile = state.profileId
      ? await api(`/api/profiles/${encodeURIComponent(state.profileId)}`, { method: 'PUT', body: JSON.stringify(profile) })
      : await api('/api/profiles', { method: 'POST', body: JSON.stringify(profile) });
    state.profileId = state.profile._id;
    localStorage.setItem(profileStorageKey, state.profileId);
    elements.profileDialog.close();
    renderProfile();
    await loadJobs();
    notify('Your profile is ready. We found your matches.');
  } catch (error) {
    elements.formError.textContent = error.message;
    elements.formError.classList.remove('hidden');
  } finally {
    submit.disabled = false;
  }
});

for (const id of ['welcome-profile', 'edit-profile', 'notice-profile', 'sidebar-profile', 'profile-nav', 'avatar']) {
  document.querySelector(`#${id}`).addEventListener('click', openProfileDialog);
}

document.querySelector('#close-dialog').addEventListener('click', () => elements.profileDialog.close());
document.querySelector('#saved-nav').addEventListener('click', () => {
  state.savedOnly = !state.savedOnly;
  document.querySelector('#saved-nav').classList.toggle('active', state.savedOnly);
  document.querySelector('.side-nav .nav-link:first-child').classList.toggle('active', !state.savedOnly);
  document.querySelector('#saved-nav').setAttribute('aria-pressed', String(state.savedOnly));
  document.querySelector('#jobs-heading').firstChild.textContent = state.savedOnly ? 'Your saved roles ' : 'Your opportunity board ';
  renderJobs();
});
document.querySelector('#clear-filters').addEventListener('click', () => {
  elements.search.value = '';
  elements.workMode.value = '';
  elements.qualification.value = '';
  state.savedOnly = false;
  document.querySelector('#saved-nav').classList.remove('active');
  document.querySelector('.side-nav .nav-link:first-child').classList.add('active');
  loadJobs();
});
document.querySelector('#empty-clear').addEventListener('click', () => document.querySelector('#clear-filters').click());

let searchTimer;
elements.search.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadJobs, 180);
});
elements.workMode.addEventListener('change', loadJobs);
elements.qualification.addEventListener('change', loadJobs);
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    elements.search.focus();
  }
  if (event.key === 'Escape') {
    elements.profileDialog.close();
    document.querySelector('#detail-dialog').close();
  }
});

async function initialize() {
  document.querySelector('#saved-count').textContent = String(state.saved.size);
  if (state.profileId) {
    try {
      state.profile = await api(`/api/profiles/${encodeURIComponent(state.profileId)}`);
    } catch {
      localStorage.removeItem(profileStorageKey);
      state.profileId = null;
      notify('Your saved profile could not be found. Please create it again.');
    }
  }
  renderProfile();
  await loadJobs();
}

initialize();
