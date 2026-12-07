function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const $ = (id) => document.getElementById(id);



class Question {
  constructor(data) {
    this.id = data.id;
    this.text = data.text;
    this.type = data.type;
    this.hint = data.hint || '';
  }

  render() {
    throw new Error('render() must be implemented');
  }

  check() {
    throw new Error('check() must be implemented');
  }

  wrap(innerHTML) {
    const hintHTML = this.hint
      ? `<div class="question-hint">💡 ${this.hint}</div>`
      : '';

    return `
      <div class="question" data-id="${this.id}">
        <div class="question-title">${this.text}</div>
        ${hintHTML}
        ${innerHTML}
      </div>
    `;
  }
    static createFromData(data) {
      return new Question(data);
}
}



class RadioQuestion extends Question {
  constructor(data) {
    super(data);
    this.options = data.options;
    this.shuffledOptions = shuffle(this.options);
  }

  render() {
    const answersHTML = this.shuffledOptions
      .map((opt, idx) => `
        <label class="answer-btn">
          <input type="radio" name="q_${this.id}" value="${idx}">
          <span>${opt.text}</span>
        </label>
      `)
      .join('');

    return this.wrap(`<div class="answers">${answersHTML}</div>`);
  }

  check() {
    const selected = document.querySelector(
      `input[name="q_${this.id}"]:checked`
    );
    if (!selected) return false;

    const idx = parseInt(selected.value);
    return this.shuffledOptions[idx].correct === true;
  }
}



class CheckboxQuestion extends Question {
  constructor(data) {
    super(data);
    this.options = data.options;
    this.shuffledOptions = shuffle(this.options);
  }

  render() {
    const answersHTML = this.shuffledOptions
      .map((opt, idx) => `
        <label class="answer-btn">
          <input type="checkbox" name="q_${this.id}" value="${idx}">
          <span>${opt.text}</span>
        </label>
      `)
      .join('');

    return this.wrap(`<div class="answers">${answersHTML}</div>`);
  }

  check() {
    const selected = [
      ...document.querySelectorAll(`input[name="q_${this.id}"]:checked`)
    ];
    const selectedIdx = selected.map((el) => parseInt(el.value));

    const correctIdx = this.shuffledOptions
      .map((opt, i) => (opt.correct ? i : -1))
      .filter((i) => i !== -1);

    if (selectedIdx.length !== correctIdx.length) return false;
    return correctIdx.every((i) => selectedIdx.includes(i));
  }
}



class SelectQuestion extends Question {
  constructor(data) {
    super(data);
    this.options = data.options;
    this.shuffledOptions = shuffle(this.options);
  }

  render() {
    const optionsHTML = this.shuffledOptions
      .map((opt, idx) => `<option value="${idx}">${opt.text}</option>`)
      .join('');

    return this.wrap(`
      <select class="code-input" name="q_${this.id}">
        <option value="">— Оберіть відповідь —</option>
        ${optionsHTML}
      </select>
    `);
  }

  check() {
    const select = document.querySelector(`select[name="q_${this.id}"]`);
    if (!select || !select.value) return false;

    const idx = parseInt(select.value);
    return this.shuffledOptions[idx].correct === true;
  }
}



class TextQuestion extends Question {
  constructor(data) {
    super(data);
    this.correct = data.correct;
    this.multiline = data.multiline || false;
  }

  render() {
    const input = this.multiline
      ? `<textarea class="code-textarea" name="q_${this.id}"
           placeholder="Введіть код..."></textarea>`
      : `<input type="text" class="code-input" name="q_${this.id}"
           placeholder="Введіть відповідь...">`;

    return this.wrap(input);
  }

  check() {
    const input = document.querySelector(`[name="q_${this.id}"]`);
    if (!input) return false;

    const userAnswer = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
    return this.correct.some(
      (ans) => ans.toLowerCase().replace(/\s+/g, ' ') === userAnswer
    );
  }
}


class FillBlankQuestion extends Question {
  constructor(data) {
    super(data);
    this.codeTemplate = data.codeTemplate;
    this.correct = data.correct;
  }

  render() {
    const codeHTML = this.codeTemplate.replace(/___/g, '____');

    return this.wrap(`
      <div class="code-block">${codeHTML}</div>
      <input type="text" class="code-input" name="q_${this.id}"
             placeholder="Впишіть пропущене...">
    `);
  }

  check() {
    const input = document.querySelector(`[name="q_${this.id}"]`);
    if (!input) return false;

    const userAnswer = input.value.trim().toLowerCase();
    return this.correct.some((ans) => ans.toLowerCase() === userAnswer);
  }
}


class DebugQuestion extends Question {
  constructor(data) {
    super(data);
    this.buggyCode = data.buggyCode;
    this.correct = data.correct;
  }

  render() {
    return this.wrap(`
      <div class="code-block">${this.buggyCode}</div>
      <input type="text" class="code-input" name="q_${this.id}"
             placeholder="Введіть виправлений код...">
    `);
  }

  check() {
    const input = document.querySelector(`[name="q_${this.id}"]`);
    if (!input) return false;

    const userAnswer = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
    return this.correct.some(
      (ans) => ans.toLowerCase().replace(/\s+/g, ' ') === userAnswer
    );
  }
}


class DragDropQuestion extends Question {
  constructor(data) {
    super(data);
    this.pairs = data.pairs;
  }

  render() {
    const shuffledRights = shuffle(this.pairs.map((p) => p.right));

    const bankHTML = shuffledRights
      .map((right) => `
        <div class="drag-item" draggable="true"
             data-value="${right}" data-qid="${this.id}">
          ${right}
        </div>
      `)
      .join('');

    const zonesHTML = this.pairs
      .map((pair) => `
        <div class="dropzone" data-expected="${pair.right}" data-qid="${this.id}">
          <span class="zone-label">${pair.left} →</span>
        </div>
      `)
      .join('');

    return this.wrap(`
      <div class="drag-section">
        <div class="drag-bank">
          <h4>Перетягніть у правильну зону:</h4>
          ${bankHTML}
        </div>
        <div class="drag-targets">
          <h4>Зони відповідності:</h4>
          ${zonesHTML}
        </div>
      </div>
    `);
  }

  bindDragDrop() {
    const qEl = document.querySelector(`.question[data-id="${this.id}"]`);
    if (!qEl) return;

    const items = qEl.querySelectorAll('.drag-item');
    const zones = qEl.querySelectorAll('.dropzone');
    let draggedEl = null;

    items.forEach((item) => {
      item.addEventListener('dragstart', (e) => {
        draggedEl = item;
        item.classList.add('dragging');
        e.dataTransfer.setData('text/plain', item.dataset.value);
      });

      item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
      });
    });

    zones.forEach((zone) => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('dragover');
      });

      zone.addEventListener('dragleave', () => {
        zone.classList.remove('dragover');
      });

      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        if (!draggedEl) return;

        const existing = zone.querySelector('.drag-item');
        if (existing) {
          const bank = qEl.querySelector('.drag-bank');
          bank.appendChild(existing);
        }

        zone.appendChild(draggedEl);
        zone.classList.add('filled');
        draggedEl = null;
      });
    });

    zones.forEach((zone) => {
      zone.addEventListener('click', () => {
        const item = zone.querySelector('.drag-item');
        if (item) {
          qEl.querySelector('.drag-bank').appendChild(item);
          zone.classList.remove('filled');
        }
      });
    });
  }

  check() {
    const qEl = document.querySelector(`.question[data-id="${this.id}"]`);
    if (!qEl) return false;

    const zones = qEl.querySelectorAll('.dropzone');
    let allCorrect = true;

    zones.forEach((zone) => {
      const item = zone.querySelector('.drag-item');
      if (!item || item.dataset.value !== zone.dataset.expected) {
        allCorrect = false;
      }
    });

    return allCorrect;
  }
}


class Quiz {
  constructor(questions, user) {
    this.allQuestions = questions;
    this.selectedQuestions = [];
    this.currentIndex = 0;
    this.score = 0;
    this.user = user;
    this.results = [];
  }

  start() {
    this.selectedQuestions = shuffle(this.allQuestions).slice(0, 10);

    this.instances = this.selectedQuestions.map((q) => {
      switch (q.type) {
        case 'radio':    return new RadioQuestion(q);
        case 'checkbox': return new CheckboxQuestion(q);
        case 'select':   return new SelectQuestion(q);
        case 'text':     return new TextQuestion(q);
        case 'fill':     return new FillBlankQuestion(q);
        case 'debug':    return new DebugQuestion(q);
        case 'dragdrop': return new DragDropQuestion(q);
        default: throw new Error(`Unknown type: ${q.type}`);
      }
    });

    this.currentIndex = 0;
    this.score = 0;
    this.results = [];
  }

  getCurrent() {
    return this.instances[this.currentIndex];
  }

  renderCurrent() {
    const q = this.getCurrent();
    const container = $('questionContainer');
    container.innerHTML = q.render();

    if (q instanceof DragDropQuestion) {
      q.bindDragDrop();
    }

    $('progress').textContent =
      `Питання ${this.currentIndex + 1} з ${this.instances.length}`;

    this.bindAnswerTracking();
  }

  bindAnswerTracking() {
    const container = $('questionContainer');
    const nextBtn = $('nextBtn');

    const inputs = container.querySelectorAll(
      'input[type="radio"], input[type="checkbox"]'
    );

    inputs.forEach((inp) => {
      inp.addEventListener('change', () => {
        nextBtn.disabled = false;

        container.querySelectorAll('.answer-btn').forEach((lbl) =>
          lbl.classList.remove('selected')
        );
        inputs.forEach((i) => {
          if (i.checked) i.closest('.answer-btn').classList.add('selected');
        });
      });
    });

    const textInputs = container.querySelectorAll(
      'input[type="text"], textarea, select'
    );

    textInputs.forEach((inp) => {
      inp.addEventListener('input', () => {
        nextBtn.disabled = inp.value.trim() === '';
      });

      if (inp.tagName === 'SELECT') {
        inp.addEventListener('change', () => {
          nextBtn.disabled = inp.value === '';
        });
      }
    });

    if (this.getCurrent() instanceof DragDropQuestion) {
      const qEl = container.querySelector('.question');
      qEl.addEventListener('drop', () => {
        nextBtn.disabled = false;
      });
      const filled = qEl.querySelectorAll('.dropzone.filled');
      nextBtn.disabled = filled.length === 0;
    } else {
      nextBtn.disabled = true;
    }

    if (inputs.length > 0) {
      const anyChecked = [...inputs].some((i) => i.checked);
      nextBtn.disabled = !anyChecked;
    }
  }

  submitAnswer() {
    const q = this.getCurrent();
    const isCorrect = q.check();

    this.highlightAnswer(q, isCorrect);

    if (isCorrect) this.score++;
    this.results.push({
      text: q.text,
      type: q.type,
      correct: isCorrect
    });

    $('scoreLive').textContent = `Бали: ${this.score}`;

    if (this.currentIndex < this.instances.length - 1) {
      this.currentIndex++;
      setTimeout(() => this.renderCurrent(), 400);
    } else {
      setTimeout(() => this.finish(), 400);
    }
  }

  highlightAnswer(q, isCorrect) {
    const container = $('questionContainer');

    if (q instanceof RadioQuestion || q instanceof CheckboxQuestion) {
      container.querySelectorAll('.answer-btn').forEach((btn) => {
        const input = btn.querySelector('input');
        if (!input) return;

        const optIdx = parseInt(input.value);
        const opt = q.shuffledOptions[optIdx];

        if (opt.correct) btn.classList.add('correct');
        else if (input.checked) btn.classList.add('wrong');

        input.disabled = true;
      });
    } else if (q instanceof DragDropQuestion) {
      const zones = container.querySelectorAll('.dropzone');
      zones.forEach((zone) => {
        const item = zone.querySelector('.drag-item');
        if (item && item.dataset.value === zone.dataset.expected) {
          zone.style.borderColor = '#27ae60';
          zone.style.background = '#d4edda';
        } else {
          zone.style.borderColor = '#e74c3c';
          zone.style.background = '#f8d7da';
        }
      });
    } else {
      const input = container.querySelector('input, textarea, select');
      if (input) {
        input.style.borderColor = isCorrect ? '#27ae60' : '#e74c3c';
        input.style.background = isCorrect ? '#d4edda' : '#f8d7da';
        input.disabled = true;
      }
    }

    $('nextBtn').disabled = true;
  }

  finish() {
    $('screen-quiz').classList.add('hidden');
    $('screen-result').classList.remove('hidden');

    const total = this.instances.length;
    const correctCount = this.results.reduce((acc, res) => acc + (res.correct ? 1 : 0), 0);
    const percent = Math.round((correctCount / total) * 100);

    let grade;
    if (percent >= 90) grade = 'Відмінно';
    else if (percent >= 75) grade = 'Добре';
    else if (percent >= 60) grade = 'Задовільно';
    else grade = 'Незадовільно';

    $('resultText').textContent =
      `${this.user.name} (${this.user.group}) — ${correctCount} з ${total} (${percent}%) — ${grade}`;

    $('resultDetails').innerHTML = this.results
      .map((r, i) => `
        <div class="detail-row">
          <span>${i + 1}. ${r.text.substring(0, 60)}${r.text.length > 60 ? '…' : ''}</span>
          <span style="color: ${r.correct ? '#27ae60' : '#e74c3c'}; font-weight: bold;">
            ${r.correct ? '✓' : '✗'}
          </span>
        </div>
      `)
      .join('');

    this.saveToHistory();
  }

  saveToHistory() {
    const key = 'quiz_history_v17';
    const history = JSON.parse(localStorage.getItem(key) || '[]');

    history.push({
      name: this.user.name,
      group: this.user.group,
      difficulty: this.user.difficulty,
      score: this.score,
      total: this.instances.length,
      date: new Date().toLocaleString('uk-UA')
    });

    localStorage.setItem(key, JSON.stringify(history));
    this.renderHistory();
  }

  renderHistory() {
    const key = 'quiz_history_v17';
    const history = JSON.parse(localStorage.getItem(key) || '[]') 
      .sort((a, b) => b.score - a.score);
    const container = $('history');

    if (history.length === 0) {
      container.innerHTML = '<p>Ще немає спроб.</p>';
      return;
    }

    container.innerHTML = history
      .map((h, i) => `
        <div class="history-row">
          <strong>${i + 1}.</strong> ${h.name} (${h.group}) —
          ${h.score}/${h.total} · ${h.difficulty} · ${h.date}
        </div>
      `)
      .join('');
  }
}
/* Умова тесту для 17 варіанту*/

const QUESTION_BANK = {

  easy: [
    {
      id: 'e1',
      type: 'radio',
      text: 'Який оператор використовується для перевірки рівності з приведенням типів?',
      options: [
        { text: '===', correct: false },
        { text: '==', correct: true },
        { text: '=', correct: false },
        { text: '!=', correct: false }
      ]
    },
    {
      id: 'e2',
      type: 'radio',
      text: 'Що виведе: console.log(5 > 3 ? "так" : "ні")?',
      options: [
        { text: 'так', correct: true },
        { text: 'ні', correct: false },
        { text: 'undefined', correct: false },
        { text: 'помилка', correct: false }
      ]
    },
    {
      id: 'e3',
      type: 'checkbox',
      text: 'Які з цих значень є falsy?',
      options: [
        { text: '0', correct: true },
        { text: '""', correct: true },
        { text: '[]', correct: false },
        { text: 'null', correct: true },
        { text: '"0"', correct: false }
      ]
    },
    {
      id: 'e4',
      type: 'select',
      text: 'Який цикл виконується мінімум один раз?',
      options: [
        { text: 'for', correct: false },
        { text: 'while', correct: false },
        { text: 'do...while', correct: true },
        { text: 'for...of', correct: false }
      ]
    },
    {
      id: 'e5',
      type: 'fill',
      text: 'Заповніть пропуск: цикл, що виконується, поки умова істинна',
      codeTemplate: 'while (i < 10) {\n  console.log(i);\n  ___.__;\n}',
      correct: ['i++', 'i += 1', 'i = i + 1']
    },
    {
      id: 'e6',
      type: 'radio',
      text: 'Що робить оператор break у циклі?',
      options: [
        { text: 'Пропускає поточну ітерацію', correct: false },
        { text: 'Повністю виходить з циклу', correct: true },
        { text: 'Повертає значення', correct: false },
        { text: 'Нічого не робить', correct: false }
      ]
    },
    {
      id: 'e7',
      type: 'radio',
      text: 'Що робить оператор continue у циклі?',
      options: [
        { text: 'Виходить з циклу', correct: false },
        { text: 'Пропускає поточну ітерацію і переходить до наступної', correct: true },
        { text: 'Зупиняє програму', correct: false },
        { text: 'Повертає до початку циклу', correct: false }
      ]
    },
    {
      id: 'e8',
      type: 'checkbox',
      text: 'Які оператори порівняння існують у JavaScript?',
      options: [
        { text: '===', correct: true },
        { text: '!==', correct: true },
        { text: '>=', correct: true },
        { text: '=>', correct: false },
        { text: '<', correct: true }
      ]
    },
    {
      id: 'e9',
      type: 'fill',
      text: 'Заповніть пропуск: умовний оператор',
      codeTemplate: '___ (age >= 18) {\n  console.log("Дорослий");\n}',
      correct: ['if']
    },
    {
      id: 'e10',
      type: 'select',
      text: 'Який оператор використовується для логічного І?',
      options: [
        { text: '||', correct: false },
        { text: '&&', correct: true },
        { text: '!', correct: false },
        { text: '??', correct: false }
      ]
    },
    {
      id: 'e11',
      type: 'radio',
      text: 'Що виведе: console.log(0 || "default")?',
      options: [
        { text: '0', correct: false },
        { text: 'default', correct: true },
        { text: 'undefined', correct: false },
        { text: 'false', correct: false }
      ]
    },
    {
      id: 'e12',
      type: 'debug',
      text: 'Знайдіть і виправте помилку (безкінечний цикл):',
      buggyCode: 'let i = 0;\nwhile (i < 5) {\n  console.log(i);\n}',
      correct: ['let i = 0; while (i < 5) { console.log(i); i++; }', 'i++']
    },
    {
      id: 'e13',
      type: 'radio',
      text: 'Скільки разів виконається тіло циклу: for (let i = 0; i < 3; i++)?',
      options: [
        { text: '2', correct: false },
        { text: '3', correct: true },
        { text: '4', correct: false },
        { text: 'нескінченно', correct: false }
      ]
    },
    {
      id: 'e14',
      type: 'text',
      text: 'Який результат: 5 === "5"? (введіть true або false)',
      correct: ['false']
    },
    {
      id: 'e15',
      type: 'radio',
      text: 'Який тип даних повертає оператор порівняння (>, <, ===)?',
      options: [
        { text: 'number', correct: false },
        { text: 'string', correct: false },
        { text: 'boolean', correct: true },
        { text: 'object', correct: false }
      ]
    }
  ],

  medium: [
    {
      id: 'm1',
      type: 'radio',
      text: 'Що виведе: switch(2) { case 1: "a"; case 2: "b"; case 3: "c"; default: "d"; } (без break)',
      options: [
        { text: 'b', correct: false },
        { text: 'bc', correct: false },
        { text: 'bcd', correct: true },
        { text: 'd', correct: false }
      ]
    },
    {
      id: 'm2',
      type: 'checkbox',
      text: 'Які цикли існують у JavaScript?',
      options: [
        { text: 'for', correct: true },
        { text: 'while', correct: true },
        { text: 'do...while', correct: true },
        { text: 'repeat...until', correct: false },
        { text: 'for...of', correct: true }
      ]
    },
    {
      id: 'm3',
      type: 'fill',
      text: 'Заповніть пропуск: цикл для перебору значень масиву',
      codeTemplate: 'const arr = [1, 2, 3];\nfor (const x ___ arr) {\n  console.log(x);\n}',
      correct: ['of']
    },
    {
      id: 'm4',
      type: 'fill',
      text: 'Заповніть пропуск: цикл для перебору ключів об\'єкта',
      codeTemplate: 'const obj = {a: 1, b: 2};\nfor (const key ___ obj) {\n  console.log(key);\n}',
      correct: ['in']
    },
    {
      id: 'm5',
      type: 'radio',
      text: 'Що виведе: let x = 5; console.log(x > 3 && x < 10)',
      options: [
        { text: 'true', correct: true },
        { text: 'false', correct: false },
        { text: '5', correct: false },
        { text: 'undefined', correct: false }
      ]
    },
    {
      id: 'm6',
      type: 'radio',
      text: 'Що виведе: console.log(0 ?? "default")?',
      options: [
        { text: '0', correct: true },
        { text: 'default', correct: false },
        { text: 'null', correct: false },
        { text: 'undefined', correct: false }
      ]
    },
    {
      id: 'm7',
      type: 'checkbox',
      text: 'Які твердження про var/let/const правильні?',
      options: [
        { text: 'let має блочну область видимості', correct: true },
        { text: 'const не можна переприсвоїти', correct: true },
        { text: 'var має функціональну область видимості', correct: true },
        { text: 'const можна змінити через =', correct: false },
        { text: 'var блочно-scoped', correct: false }
      ]
    },
    {
      id: 'm8',
      type: 'debug',
      text: 'Знайдіть помилку в switch:',
      buggyCode: 'switch (x) {\n  case 1:\n    console.log("one");\n  case 2:\n    console.log("two");\n    break;\n}',
      correct: ['додати break після case 1', 'break', 'case 1: console.log("one"); break;']
    },
    {
      id: 'm9',
      type: 'radio',
      text: 'Скільки разів виконається цикл: for (let i = 10; i > 0; i -= 3)?',
      options: [
        { text: '3', correct: false },
        { text: '4', correct: true },
        { text: '5', correct: false },
        { text: '10', correct: false }
      ]
    },
    {
      id: 'm10',
      type: 'select',
      text: 'Який результат: "5" + 3?',
      options: [
        { text: '8', correct: false },
        { text: '"53"', correct: true },
        { text: 'NaN', correct: false },
        { text: 'помилка', correct: false }
      ]
    },
    {
      id: 'm11',
      type: 'text',
      text: 'Що поверне: typeof (5 > 3)? (введіть тип)',
      correct: ['boolean']
    },
    {
      id: 'm12',
      type: 'dragdrop',
      text: 'Встановіть відповідність між оператором та його дією:',
      pairs: [
        { left: 'break', right: 'вихід з циклу' },
        { left: 'continue', right: 'пропуск ітерації' },
        { left: '&&', right: 'логічне І' },
        { left: '||', right: 'логічне АБО' }
      ]
    },
    {
      id: 'm13',
      type: 'radio',
      text: 'Що виведе: let i = 0; while (i < 3) { i++; } console.log(i);',
      options: [
        { text: '0', correct: false },
        { text: '2', correct: false },
        { text: '3', correct: true },
        { text: 'undefined', correct: false }
      ]
    },
    {
      id: 'm14',
      type: 'fill',
      text: 'Заповніть пропуск: тернарний оператор',
      codeTemplate: 'const result = score > 50 ___ "pass" : "fail";',
      correct: ['?']
    },
    {
      id: 'm15',
      type: 'checkbox',
      text: 'Які з наведених виразів truthy?',
      options: [
        { text: '"hello"', correct: true },
        { text: '[]', correct: true },
        { text: '{}', correct: true },
        { text: '0', correct: false },
        { text: 'NaN', correct: false }
      ]
    }
  ],

  hard: [
    {
      id: 'h1',
      type: 'radio',
      text: 'Що виведе: for (var i = 0; i < 3; i++) {} console.log(i);',
      options: [
        { text: 'undefined', correct: false },
        { text: '0', correct: false },
        { text: '3', correct: true },
        { text: 'ReferenceError', correct: false }
      ]
    },
    {
      id: 'h2',
      type: 'radio',
      text: 'Що виведе: for (let i = 0; i < 3; i++) {} console.log(i);',
      options: [
        { text: '3', correct: false },
        { text: 'ReferenceError', correct: true },
        { text: 'undefined', correct: false },
        { text: '0', correct: false }
      ]
    },
    {
      id: 'h3',
      type: 'checkbox',
      text: 'Які твердження про switch правильні?',
      options: [
        { text: 'Без break виконуються наступні case (fall-through)', correct: true },
        { text: 'default виконується, якщо жоден case не збігся', correct: true },
        { text: 'Порівняння в switch використовує ===', correct: true },
        { text: 'switch може працювати з будь-якими типами', correct: false },
        { text: 'break обов\'язковий у кожному case', correct: false }
      ]
    },
    {
      id: 'h4',
      type: 'debug',
      text: 'Знайдіть помилку в циклі:',
      buggyCode: 'for (let i = 0; i < 5; i--) {\n  console.log(i);\n}',
      correct: ['i++', 'for (let i = 0; i < 5; i++) { console.log(i); }']
    },
    {
      id: 'h5',
      type: 'fill',
      text: 'Заповніть пропуск: мітка для break',
      codeTemplate: 'outer: for (let i = 0; i < 3; i++) {\n  for (let j = 0; j < 3; j++) {\n    if (i === 1) ___ outer;\n  }\n}',
      correct: ['break']
    },
    {
      id: 'h6',
      type: 'radio',
      text: 'Що виведе: console.log(1 || 0 && 2)',
      options: [
        { text: '0', correct: false },
        { text: '1', correct: true },
        { text: '2', correct: false },
        { text: 'true', correct: false }
      ]
    },
    {
      id: 'h7',
      type: 'radio',
      text: 'Що виведе: console.log(1 && 0 || 2)',
      options: [
        { text: '1', correct: false },
        { text: '0', correct: false },
        { text: '2', correct: true },
        { text: 'false', correct: false }
      ]
    },
    {
      id: 'h8',
      type: 'text',
      text: 'Скільки разів виконається тіло: for (let i = 0; i < 10; i += 2)? (введіть число)',
      correct: ['5']
    },
    {
      id: 'h9',
      type: 'debug',
      text: 'Знайдіть помилку (switch без break):',
      buggyCode: 'switch (day) {\n  case 1:\n    console.log("Mon");\n  case 2:\n    console.log("Tue");\n    break;\n}',
      correct: ['додати break після case 1', 'break', 'case 1: console.log("Mon"); break;']
    },
    {
      id: 'h10',
      type: 'dragdrop',
      text: 'Встановіть відповідність між виразом та результатом:',
      pairs: [
        { left: '0 == ""', right: 'true' },
        { left: '0 === ""', right: 'false' },
        { left: 'null == undefined', right: 'true' },
        { left: 'null === undefined', right: 'false' }
      ]
    },
    {
      id: 'h11',
      type: 'radio',
      text: 'Що виведе: let x = 0; do { x++; } while (x < 0); console.log(x);',
      options: [
        { text: '0', correct: false },
        { text: '1', correct: true },
        { text: 'undefined', correct: false },
        { text: 'нескінченний цикл', correct: false }
      ]
    },
    {
      id: 'h12',
      type: 'fill',
      text: 'Заповніть пропуск: перевірка кількох умов (І)',
      codeTemplate: 'if (age >= 18 ___ hasLicense) {\n  console.log("Можна керувати");\n}',
      correct: ['&&']
    },
    {
      id: 'h13',
      type: 'fill',
      text: 'Заповніть пропуск: перевірка кількох умов (АБО)',
      codeTemplate: 'if (isAdmin ___ isModerator) {\n  console.log("Доступ дозволено");\n}',
      correct: ['||']
    },
    {
      id: 'h14',
      type: 'radio',
      text: 'Що виведе: console.log("5" - 2)',
      options: [
        { text: '"52"', correct: false },
        { text: '3', correct: true },
        { text: 'NaN', correct: false },
        { text: 'помилка', correct: false }
      ]
    },
    {
      id: 'h15',
      type: 'dragdrop',
      text: 'Встановіть відповідність між циклом та його особливістю:',
      pairs: [
        { left: 'for', right: 'відома кількість ітерацій' },
        { left: 'while', right: 'умова перед тілом' },
        { left: 'do...while', right: 'мінімум одна ітерація' },
        { left: 'for...of', right: 'перебір значень масиву' }
      ]
    }
  ]
};


let currentQuiz = null;

document.addEventListener('DOMContentLoaded', () => {
  const form = $('registerForm');
  const nextBtn = $('nextBtn');
  const restartBtn = $('restartBtn');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const formData = {
      name: $('username').value.trim(),
      group: $('group').value.trim(),
      difficulty: $('difficulty').value
    };

    const { name, group, difficulty } = formData;

        let valid = true;

    if (name.length < 3) {
      $('usernameError').textContent = "Ім'я має містити мінімум 3 символи";
      $('username').classList.add('invalid');
      valid = false;
    } else {
      $('usernameError').textContent = '';
      $('username').classList.remove('invalid');
    }

    const groupPattern = /^[А-ЯІЇЄA-Z]{2,3}-\d{1,2}$/;
    if (!groupPattern.test(group)) {
      $('groupError').textContent = 'Формат: ІО-21 або КН-1';
      $('group').classList.add('invalid');
      valid = false;
    } else {
      $('groupError').textContent = '';
      $('group').classList.remove('invalid');
    }

    if (!difficulty) {
      $('difficultyError').textContent = 'Оберіть рівень складності';
      $('difficulty').classList.add('invalid');
      valid = false;
    } else {
      $('difficultyError').textContent = '';
      $('difficulty').classList.remove('invalid');
    }

    if (!valid) return;

    $('studentInfo').textContent = `${name} · ${group}`;

    const bank = QUESTION_BANK[difficulty];
    currentQuiz = new Quiz(bank, { name, group, difficulty });
    currentQuiz.start();

    $('screen-register').classList.add('hidden');
    $('screen-quiz').classList.remove('hidden');
    currentQuiz.renderCurrent();
  });

  nextBtn.addEventListener('click', () => {
    if (currentQuiz) currentQuiz.submitAnswer();
  });

  restartBtn.addEventListener('click', () => {
    $('screen-result').classList.add('hidden');
    $('screen-register').classList.remove('hidden');
    form.reset();
    $('studentInfo').textContent = '—';
    currentQuiz = null;

    document.querySelectorAll('.error-msg').forEach((el) => el.textContent = '');
    document.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));
  });

  const history = JSON.parse(localStorage.getItem('quiz_history_v17') || '[]');
  const historyContainer = $('history');

  if (history.length > 0) {
    historyContainer.innerHTML = history
      .map((h, i) => `
        <div class="history-row">
          <strong>${i + 1}.</strong> ${h.name} (${h.group}) —
          ${h.score}/${h.total}
        </div>
      `)
      .join('');
  }
});