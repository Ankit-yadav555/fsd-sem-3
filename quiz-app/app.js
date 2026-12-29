const questions = [
  {
    topic: 'HTML',
    prompt: 'Which element is intended for the main, unique content of a page?',
    options: ['<section>', '<main>', '<article>', '<div>'],
    answer: 1,
    explanation: 'A page should have one <main> landmark for its primary content. It helps assistive technology skip repeated navigation.',
  },
  {
    topic: 'HTML',
    prompt: 'What does the `label` element do when its `for` value matches an input id?',
    options: ['It makes the input required.', 'It gives the input an accessible name and a larger click target.', 'It submits the form automatically.', 'It changes how the input is validated.'],
    answer: 1,
    explanation: 'An explicitly associated label names its control for assistive technology, and clicking the label focuses that control.',
  },
  {
    topic: 'HTML',
    prompt: 'Which attribute provides alternative text for an informative image?',
    options: ['title', 'caption', 'alt', 'description'],
    answer: 2,
    explanation: 'The `alt` attribute provides a text alternative. Decorative images should generally use an empty alt value.',
  },
  {
    topic: 'CSS',
    prompt: 'Which declaration makes an element a flex container?',
    options: ['position: flex;', 'display: flex;', 'flex: container;', 'layout: flex;'],
    answer: 1,
    explanation: '`display: flex` creates a flex formatting context, allowing the element to lay out its direct children with flexbox.',
  },
  {
    topic: 'CSS',
    prompt: 'In the default box model, what does `box-sizing: border-box` change?',
    options: ['Padding and border are included in the declared width and height.', 'Margins are included in the declared width and height.', 'The element cannot grow beyond its width.', 'Borders become part of the content area.'],
    answer: 0,
    explanation: 'With border-box sizing, the declared dimensions include content, padding, and border, which makes layouts easier to reason about.',
  },
  {
    topic: 'JavaScript',
    prompt: 'What does `Array.prototype.map()` return?',
    options: ['The first item that passes a test.', 'A new array containing each callback result.', 'The original array sorted in place.', 'A single combined value.'],
    answer: 1,
    explanation: '`map()` builds a new array from the callback result for each element; it does not change the original array.',
  },
  {
    topic: 'JavaScript',
    prompt: 'What is the purpose of `event.preventDefault()` in a form submit handler?',
    options: ['It removes the submit event listener.', 'It stops the browser’s default submission behavior.', 'It validates every field automatically.', 'It prevents all other event listeners from running.'],
    answer: 1,
    explanation: 'Calling `preventDefault()` cancels the browser’s default navigation or submission so your handler can manage the form.',
  },
  {
    topic: 'JavaScript',
    prompt: 'Which statement about `const` is correct?',
    options: ['A const object can never have its properties changed.', 'A const binding cannot be reassigned after initialization.', 'Const variables are available before declaration.', 'Const can only store strings and numbers.'],
    answer: 1,
    explanation: '`const` prevents reassignment of the binding. If it refers to an object, that object’s properties can still be changed.',
  },
];

const elements = {
  card: document.querySelector('.quiz-card'),
  topic: document.querySelector('#question-topic'),
  count: document.querySelector('#question-count'),
  kicker: document.querySelector('#question-kicker'),
  title: document.querySelector('#question-title'),
  answers: document.querySelector('#answer-list'),
  feedback: document.querySelector('#feedback'),
  next: document.querySelector('#next-button'),
  fill: document.querySelector('#progress-fill'),
  progress: document.querySelector('.progress-track'),
  restart: document.querySelector('#restart-link'),
};

let currentIndex = 0;
let selectedIndex = null;
let score = 0;

function renderQuestion() {
  const question = questions[currentIndex];
  selectedIndex = null;
  elements.topic.textContent = question.topic;
  elements.count.textContent = `Question ${currentIndex + 1} of ${questions.length}`;
  elements.kicker.textContent = `FOUNDATION ${String(currentIndex + 1).padStart(2, '0')}`;
  elements.title.textContent = question.prompt;
  elements.answers.replaceChildren();
  elements.feedback.hidden = true;
  elements.feedback.className = 'feedback';
  elements.next.disabled = true;
  elements.next.innerHTML = 'Check answer <span aria-hidden="true">→</span>';
  elements.progress.setAttribute('aria-valuenow', String(currentIndex));
  elements.fill.style.width = `${(currentIndex / questions.length) * 100}%`;

  question.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.className = 'answer-option';
    button.type = 'button';
    button.dataset.answerIndex = String(index);
    const letter = document.createElement('span');
    letter.className = 'answer-letter';
    letter.setAttribute('aria-hidden', 'true');
    letter.textContent = String.fromCharCode(65 + index);
    const text = document.createElement('span');
    text.textContent = option;
    button.append(letter, text);
    elements.answers.append(button);
  });
}

function checkAnswer() {
  if (selectedIndex === null) return;
  const question = questions[currentIndex];
  const isCorrect = selectedIndex === question.answer;
  if (isCorrect) score += 1;

  for (const button of elements.answers.querySelectorAll('.answer-option')) {
    const answerIndex = Number(button.dataset.answerIndex);
    button.disabled = true;
    if (answerIndex === question.answer) button.classList.add('correct');
    else if (answerIndex === selectedIndex) button.classList.add('incorrect');
  }

  elements.feedback.textContent = `${isCorrect ? 'Correct.' : 'Not quite.'} ${question.explanation}`;
  elements.feedback.classList.toggle('incorrect', !isCorrect);
  elements.feedback.hidden = false;
  elements.progress.setAttribute('aria-valuenow', String(currentIndex + 1));
  elements.fill.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;
  elements.next.disabled = false;
  elements.next.innerHTML = currentIndex === questions.length - 1
    ? 'See your score <span aria-hidden="true">→</span>'
    : 'Next question <span aria-hidden="true">→</span>';
}

function showResults() {
  const percent = Math.round((score / questions.length) * 100);
  const message = percent === 100
    ? 'A perfect run. Your fundamentals are in great shape.'
    : percent >= 75
      ? 'Strong work. You have a solid grasp of the essentials.'
      : percent >= 50
        ? 'Good progress. Review the explanations and give it another go.'
        : 'Every run is practice. Revisit the basics, then try again.';
  elements.card.innerHTML = `<div class="result-panel">
    <span class="result-badge" aria-hidden="true">${percent >= 75 ? '✦' : '✓'}</span>
    <p class="eyebrow">QUIZ COMPLETE</p>
    <h2>Your web fundamentals</h2>
    <div class="result-score">${score} <span>/ ${questions.length}</span></div>
    <p>${message}</p>
    <button class="next-button" id="play-again" type="button">Try again <span aria-hidden="true">↻</span></button>
  </div>`;
  elements.progress.setAttribute('aria-valuenow', String(questions.length));
  elements.fill.style.width = '100%';
  document.querySelector('#play-again').addEventListener('click', restartQuiz);
}

function restartQuiz() {
  currentIndex = 0;
  score = 0;
  elements.card.innerHTML = `<div class="quiz-topline"><span id="question-topic" class="topic-pill">HTML</span><span id="question-count">Question 1 of 8</span></div>
    <div class="progress-track" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="8" aria-valuenow="0"><span id="progress-fill"></span></div>
    <p class="question-kicker" id="question-kicker">FOUNDATION 01</p>
    <h2 id="question-title"></h2><div class="answer-list" id="answer-list" role="group" aria-labelledby="question-title"></div>
    <div class="feedback" id="feedback" aria-live="polite" hidden></div>
    <div class="quiz-actions"><span class="keyboard-hint">Pick one answer to continue</span><button class="next-button" id="next-button" type="button" disabled>Check answer <span aria-hidden="true">→</span></button></div>`;
  elements.topic = document.querySelector('#question-topic');
  elements.count = document.querySelector('#question-count');
  elements.kicker = document.querySelector('#question-kicker');
  elements.title = document.querySelector('#question-title');
  elements.answers = document.querySelector('#answer-list');
  elements.feedback = document.querySelector('#feedback');
  elements.next = document.querySelector('#next-button');
  elements.progress = document.querySelector('.progress-track');
  elements.fill = document.querySelector('#progress-fill');
  attachQuizEvents();
  renderQuestion();
}

function attachQuizEvents() {
  elements.answers.addEventListener('click', (event) => {
    const button = event.target.closest('[data-answer-index]');
    if (!button || selectedIndex !== null) return;
    selectedIndex = Number(button.dataset.answerIndex);
    for (const option of elements.answers.querySelectorAll('.answer-option')) {
      option.classList.toggle('selected', option === button);
    }
    elements.next.disabled = false;
  });

  elements.next.addEventListener('click', () => {
    if (selectedIndex === null) return;
    if (elements.feedback.hidden) {
      checkAnswer();
      return;
    }
    currentIndex += 1;
    if (currentIndex === questions.length) showResults();
    else renderQuestion();
  });
}

elements.restart.addEventListener('click', restartQuiz);
attachQuizEvents();
renderQuestion();
