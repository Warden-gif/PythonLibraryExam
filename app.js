// Вставьте свои значения: Supabase → Project Settings → API (только anon / publishable key!)
const SUPABASE_URL = 'https://kkrtebtpdtjfuygosctc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2cs7T_Q94MyadnEUsg0v4Q_syAihz9e';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = id => document.getElementById(id);
let books = [], members = [], loans = [];
const today = () => new Date().toLocaleDateString('en-CA');

function status(text, type = '') { $('status').textContent = text; $('status').className = type; }
async function run(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
// Демо-режим: пока ключи не вставлены, данные живут только в памяти браузера
const DEMO = SUPABASE_URL.includes('YOUR-PROJECT');
const demo = {
  books: [['Путь Абая','Мухтар Ауэзов',3],['Белый пароход','Чингиз Айтматов',2],['Джамиля','Чингиз Айтматов',1],['Маленький принц','Антуан де Сент-Экзюпери',4]]
    .map(([title, author, copies], i) => ({ id: i + 1, title, author, copies })),
  members: [{ id: 1, name: 'Айдана' }, { id: 2, name: 'Бекзат' }],
  loans: [{ id: 1, book_id: 3, member_id: 1, due_date: addDays(today(), -3), returned_at: null }]
};
const insert = async (table, data) => DEMO
  ? demo[table].push({ id: demo[table].length + 1, ...data })
  : run(db.from(table).insert(data));
const giveBack = async id => DEMO
  ? (demo.loans.find(l => l.id === id).returned_at = today())
  : run(db.from('loans').update({ returned_at: today() }).eq('id', id));
async function load() {
  [books, members, loans] = DEMO
    ? [demo.books, demo.members, demo.loans]
    : await Promise.all(['books', 'members', 'loans'].map(t => run(db.from(t).select('*').order('id'))));
  render();
}
function row(list, text, cls = '') {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = text; li.className = cls; li.append(span); list.append(li);
  return li;
}
function options(select, items, label) {
  const old = select.value;
  select.replaceChildren(new Option('Выберите…', ''), ...items.map(i => new Option(label(i), i.id)));
  select.value = old;
}
function renderBooks() {
  const list = $('books'); list.replaceChildren();
  const found = searchBooks(books, $('search').value);
  found.forEach(b => {
    const free = freeCopies(b, loans);
    const li = document.createElement('li');
    li.className = 'book c' + (b.id % 4);
    const parts = [['strong', b.title], ['span', b.author], ['em', free > 0 ? `Свободно ${free} из ${b.copies}` : 'Все на руках']];
    li.append(...parts.map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text })));
    list.append(li);
  });
  if (!found.length) row(list, books.length ? 'Ничего не найдено. Измените запрос.' : 'Книг пока нет. Добавьте первую.');
}
function render() {
  renderBooks();
  $('sBooks').textContent = books.reduce((n, b) => n + b.copies, 0);
  $('sOut').textContent = activeLoans(loans).length;
  $('sLate').textContent = loans.filter(l => isOverdue(l, today())).length;
  $('sMembers').textContent = members.length;
  options($('loanForm').book, books, b => b.title);
  options($('loanForm').member, members, m => m.name);
  const list = $('loans'); list.replaceChildren();
  const active = activeLoans(loans);
  active.forEach(l => {
    const late = isOverdue(l, today());
    const li = row(list, `${books.find(b => b.id === l.book_id)?.title} → ${members.find(m => m.id === l.member_id)?.name}, вернуть до ${l.due_date}${late ? ' (просрочено)' : ''}`, late ? 'overdue' : '');
    const btn = document.createElement('button');
    btn.textContent = 'Вернуть';
    btn.onclick = () => action(btn, () =>
      giveBack(l.id), 'Книга возвращена.');
    li.append(btn);
  });
  if (!active.length) row(list, 'Сейчас все книги на месте.');
}
async function action(button, work, message) {
  button.disabled = true; status('Сохранение…');
  try { await work(); await load(); status(message, 'ok'); }
  catch (e) { status('Ошибка: ' + e.message, 'error'); }
  button.disabled = false;
}
function onSubmit(id, work, message) {
  $(id).onsubmit = e => {
    e.preventDefault();
    const form = e.target;
    action(form.querySelector('button'), async () => { await work(form.elements); form.reset(); }, message);
  };
}
onSubmit('bookForm', f => insert('books', {
  title: f.title.value.trim(), author: f.author.value.trim(), copies: Number(f.copies.value) }), 'Книга добавлена.');
onSubmit('memberForm', f => insert('members', { name: f.namedItem('name').value.trim() }), 'Читатель добавлен.');
onSubmit('loanForm', async f => {
  await load(); // свежие данные перед проверкой
  const book = books.find(b => b.id === Number(f.book.value));
  const memberId = Number(f.member.value);
  const problem = borrowError(book, memberId, loans);
  if (problem) throw new Error(problem);
  await insert('loans', { book_id: book.id, member_id: memberId, due_date: addDays(today(), LOAN_DAYS) });
}, 'Книга выдана.');
$('search').oninput = renderBooks;

load().then(() => status(DEMO ? 'Демо-режим: подключите Supabase, чтобы данные сохранялись.' : '')).catch(e => status('Не удалось загрузить данные: ' + e.message, 'error'));
