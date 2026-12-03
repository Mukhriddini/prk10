'use strict';

// ===== Тестовые данные =====
const TEST_TEXT = `<div>   Привет!   Срочная  РЕКЛАМА нового курса. </div>
Контакты менеджера: ivan.petrov@example.com, support@shop-test.ru (дубль: ivan.petrov@example.com).
Телефоны: +7 (999) 123-45-67, 8-800-555-35-35 и +7 905 111 22 33.



<p>Ссылки:</p> https://developer.mozilla.org/ru/docs/Web/JavaScript и http://example.org/promo?id=42
Цены: базовый тариф 1500 ₽, расширенный 4 990 руб., скидка 250$ только сегодня!
Это не спам, всё абсолютно Бесплатно!`;

// ===== Регулярные выражения =====
const PATTERNS = {
  // имя @ домен . зона (от 2 букв)
  email: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,

  // последний символ ссылки не может быть знаком препинания
  url: /https?:\/\/[^\s<>"']+(?<![.,;:!?)])/gi,

  // +7 или 8, затем группы 3-3-2-2 с пробелами, дефисами и скобками
  phone: /(?<![\d+])(?:\+7|8)[ \t-]*(?:\(\d{3}\)|\d{3})[ \t-]*\d{3}[ \t-]*\d{2}[ \t-]*\d{2}(?!\d)/g,

  // число (4 990, 1500, 99,90) и валюта
  price: /(?<!\d)(?<!\d[.,])(?:\d{1,3}(?:[  ]\d{3})+|\d+)(?:[.,]\d+)?[  ]*(?:₽|\$|руб(?![а-яё])\.?)/gi,
};

const CATEGORIES = [
  { title: 'Email', pattern: PATTERNS.email },
  { title: 'Ссылки', pattern: PATTERNS.url },
  { title: 'Телефоны', pattern: PATTERNS.phone },
  { title: 'Цены', pattern: PATTERNS.price },
];

// \b не работает с кириллицей, поэтому границы слова заданы через \p{L}
const STOP_WORDS = /(?<![\p{L}\d_])(?:реклама|спам|бесплатно)(?![\p{L}\d_])/giu;

// ===== Элементы страницы =====
const sourceEl = document.querySelector('#source');
const resultsEl = document.querySelector('#results');
const cleanedEl = document.querySelector('#cleaned');
const statsEl = document.querySelector('#stats');
const searchEl = document.querySelector('#search');
const caseEl = document.querySelector('#case-sensitive');
const countEl = document.querySelector('#match-count');
const previewEl = document.querySelector('#preview');

// ===== Парсинг =====
function findUnique(text, pattern) {
  // match возвращает null, если совпадений нет
  return [...new Set(text.match(pattern) || [])];
}

function parseText(text) {
  return CATEGORIES.map(({ title, pattern }) => ({
    title,
    items: findUnique(text, pattern),
  }));
}

// ===== Очистка =====
function cleanText(text) {
  return text
    .replace(/<[^>]+>/g, '')          // 1. HTML-теги
    .replace(/[ \t]+/g, ' ')          // 2. повторные пробелы и табы
    .replace(/^[ \t]+|[ \t]+$/gm, '') // 3. пробелы по краям строк
    .replace(/\n{3,}/g, '\n\n')       // 4. лишние переносы
    .replace(STOP_WORDS, '***');      // 5. стоп-слова
}

// ===== Отрисовка =====
function createCategoryBlock({ title, items }) {
  const block = document.createElement('div');
  block.className = 'category';

  const heading = document.createElement('h3');
  heading.textContent = `${title} (${items.length})`;
  block.append(heading);

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.textContent = 'Не найдено';
    block.append(empty);
    return block;
  }

  const list = document.createElement('ul');
  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    list.append(li);
  });
  block.append(list);

  return block;
}

function renderResults(categories) {
  resultsEl.replaceChildren(...categories.map(createCategoryBlock));
}

function renderCleaned(original, cleaned) {
  cleanedEl.textContent = cleaned;
  statsEl.textContent =
    `Было символов: ${original.length}. ` +
    `Осталось: ${cleaned.length}. ` +
    `Удалено: ${original.length - cleaned.length}.`;
}

// ===== Поиск и подсветка =====
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlight(text, query, caseSensitive) {
  if (query === '') {
    previewEl.textContent = text;
    countEl.textContent = '0';
    return;
  }

  const flags = caseSensitive ? 'g' : 'gi';
  const regex = new RegExp(`(${escapeRegex(query)})`, flags);
  // из-за скобок захвата совпадения стоят на нечётных позициях
  const parts = text.split(regex);

  const nodes = parts.map((part, index) => {
    if (index % 2 === 0) {
      return document.createTextNode(part);
    }
    const mark = document.createElement('mark');
    mark.textContent = part;
    return mark;
  });

  previewEl.replaceChildren(...nodes);
  countEl.textContent = String((parts.length - 1) / 2);
}

function updateSearch() {
  highlight(sourceEl.value, searchEl.value, caseEl.checked);
}

// ===== Обработчики событий =====
document.querySelector('#insert-btn').addEventListener('click', () => {
  sourceEl.value = TEST_TEXT;
  updateSearch();
});

document.querySelector('#parse-btn').addEventListener('click', () => {
  renderResults(parseText(sourceEl.value));
});

document.querySelector('#clean-btn').addEventListener('click', () => {
  const original = sourceEl.value;
  renderCleaned(original, cleanText(original));
});

sourceEl.addEventListener('input', updateSearch);
searchEl.addEventListener('input', updateSearch);
caseEl.addEventListener('change', updateSearch);