// Правила библиотеки. Никакого кода страницы.
const MAX_LOANS = 3, LOAN_DAYS = 14;

function addDays(date, days) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
const activeLoans = loans => loans.filter(l => !l.returned_at);
const freeCopies = (book, loans) =>
  book.copies - activeLoans(loans).filter(l => l.book_id === book.id).length;
function borrowError(book, memberId, loans) {
  if (!book || !memberId) return 'Выберите книгу и читателя.';
  if (activeLoans(loans).filter(l => l.member_id === memberId).length >= MAX_LOANS)
    return 'У читателя уже 3 книги.';
  if (freeCopies(book, loans) <= 0) return 'Свободных копий нет.';
  return null;
}
const isOverdue = (loan, today) => !loan.returned_at && loan.due_date < today;
function searchBooks(books, q) {
  const s = q.trim().toLowerCase();
  return books.filter(b => (b.title + ' ' + b.author).toLowerCase().includes(s));
}
