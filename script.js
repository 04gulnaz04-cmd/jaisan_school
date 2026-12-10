'use strict';

const lang = document.documentElement.lang;
const messages = {
  kk: {start: 'Іздеу үшін бір сөз жазыңыз.', none: 'Сәйкес нәтиже табылмады. Басқа сөзді қолданып көріңіз.', count: 'Табылған нәтижелер', correct: 'Дұрыс.', wrong: 'Дұрыс жауап', score: 'Нәтиже'},
  ru: {start: 'Введите слово для поиска.', none: 'Ничего не найдено. Попробуйте другое слово.', count: 'Найдено результатов', correct: 'Верно.', wrong: 'Правильный ответ', score: 'Результат'},
  en: {start: 'Enter a word to search.', none: 'No matches. Try a different word.', count: 'Results found', correct: 'Correct.', wrong: 'Correct answer', score: 'Score'}
}[lang];

const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  nav.classList.remove('open');
}
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
for (const link of document.querySelectorAll('.lang')) {
  link.addEventListener('click', () => { link.hash = location.hash; });
}
for (const action of ['find', 'display']) {
  const panel = document.querySelector('#' + action + '-panel');
  document.getElementById(action).addEventListener('click', () => {
    closeMenu();
    panel.showModal();
    if (action === 'find') document.querySelector('#query').focus();
  });
  panel.querySelector('.exit').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    const box = panel.getBoundingClientRect();
    if (event.target === panel && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) panel.close();
  });
}

function getSetting(key, fallback) {
  try {return localStorage.getItem(key) ?? fallback;} catch {return fallback;}
}
function setSetting(key, value) {
  try {localStorage.setItem(key, value);} catch {}
}
const size = document.querySelector('#size');
const oldSize = String(100 + 12 * Number(getSetting('jaisan-font-level', '0')));
size.value = getSetting('jaisan-size', oldSize === '124' ? '125' : oldSize);
if (!size.value) size.value = '100';
function applySize() {
  document.documentElement.style.fontSize = size.value + '%';
  document.documentElement.classList.toggle('large-text', Number(size.value) > 100);
}
applySize();
size.addEventListener('change', () => {applySize(); setSetting('jaisan-size', size.value);});
for (const [id, key] of [['contrast', 'jaisan-high-contrast'], ['under', 'jaisan-underline-links']]) {
  const input = document.getElementById(id);
  input.checked = getSetting(key, 'false') === 'true';
  document.documentElement.classList.toggle(id, input.checked);
  input.addEventListener('change', () => {
    document.documentElement.classList.toggle(id, input.checked);
    setSetting(key, String(input.checked));
  });
}

const query = document.querySelector('#query');
const results = document.querySelector('#results');
const count = document.querySelector('#result-count');
function normalize(text) {
  return text.toLocaleLowerCase(lang).replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function searchSite() {
  const clean = normalize(query.value);
  results.replaceChildren();
  if (!clean) {count.textContent = messages.start; return;}
  const terms = clean.split(/\s+/);
  const matches = (window.schoolIndex || []).map(entry => {
    const title = normalize(entry.title), body = normalize(entry.text + ' ' + entry.section);
    if (!terms.every(term => (title + ' ' + body).includes(term))) return null;
    const score = (title === clean ? 12 : 0) + terms.filter(term => title.includes(term)).length * 3;
    return {entry, score};
  }).filter(Boolean).sort((a,b) => b.score - a.score);
  count.textContent = matches.length ? messages.count + ': ' + matches.length : messages.none;
  for (const {entry} of matches) {
    const link = document.createElement('a');
    link.href = entry.url;
    link.textContent = entry.title;
    const context = document.createElement('small');
    context.textContent = entry.section;
    link.append(context);
    link.addEventListener('click', () => document.querySelector('#find-panel').close());
    results.append(link);
  }
}
searchSite();
query.addEventListener('input', searchSite);
function revealAnswerAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (target && target.tagName === 'DETAILS') target.open = true;
}
revealAnswerAnchor();
window.addEventListener('hashchange', revealAnswerAnchor);

const denominator = document.querySelector('#den');
if (denominator) {
  const numerator = document.querySelector('#num');
  function drawFraction() {
    numerator.max = denominator.value;
    const whole = Number(denominator.value), colour = Number(numerator.value);
    document.querySelector('#den-text').textContent = whole;
    document.querySelector('#num-text').textContent = colour;
    document.querySelector('#fraction-value').textContent = colour + '/' + whole;
    const parts = Array.from({length:whole}, (_, i) => {
      const part = document.createElement('i');
      if (i >= colour) part.className = 'empty';
      return part;
    });
    document.querySelector('#strip').replaceChildren(...parts);
  }
  denominator.addEventListener('input', drawFraction);
  numerator.addEventListener('input', drawFraction);
  drawFraction();
}

for (const form of document.querySelectorAll('.quiz')) {
  const questions = [...form.querySelectorAll('fieldset')];
  const submit = form.querySelector('[type=submit]'), redo = form.querySelector('.redo');
  form.addEventListener('submit', event => {
    event.preventDefault();
    let score = 0;
    for (const group of questions) {
      const inputs = [...group.querySelectorAll('input')];
      const correct = inputs[Number(group.dataset.correct)];
      const explanation = group.querySelector('.explanation');
      const label = document.createElement('strong');
      if (correct.checked) {score++; label.textContent = messages.correct + ' ';}
      else {label.textContent = messages.wrong + ': ' + correct.nextElementSibling.textContent + '. ';}
      explanation.prepend(label);
      explanation.hidden = false;
      inputs.forEach(input => {input.disabled = true;});
    }
    form.querySelector('.score').textContent = messages.score + ': ' + score + ' / ' + questions.length;
    submit.hidden = true;
    redo.hidden = false;
    redo.focus({preventScroll:true});
  });
  form.addEventListener('reset', () => {
    for (const group of questions) {
      group.querySelectorAll('input').forEach(input => {input.disabled = false;});
      const explanation = group.querySelector('.explanation');
      explanation.querySelector('strong')?.remove();
      explanation.hidden = true;
    }
    form.querySelector('.score').textContent = '';
    submit.hidden = false;
    redo.hidden = true;
    questions[0].querySelector('input').focus({preventScroll:true});
  });
}
