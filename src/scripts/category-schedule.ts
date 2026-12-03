const entries = [...document.querySelectorAll<HTMLElement>('[data-category-end]')];
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
for (const entry of entries) entry.hidden = (entry.dataset.categoryEnd || '') < today;
const empty = document.querySelector<HTMLElement>('#category-schedule-empty');
if (empty) empty.hidden = entries.some(entry => !entry.hidden);
