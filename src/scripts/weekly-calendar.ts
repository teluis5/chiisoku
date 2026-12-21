import { calendarEvents } from '../data/event-catalog';
import reminders from '../data/ticket-reminders.json';
import { isTicketReminderDay, nextCalendarDate } from '../data/ticket-reminder-dates.js';
import { events, getTicketStatus, clinicSecondReleaseReservations, isClinicDailyReceptionVenue } from '../data/events';
const root=document.querySelector<HTMLElement>('[data-week]');
if(root){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const start=new Date(`${today}T00:00:00Z`); start.setUTCDate(start.getUTCDate()-((start.getUTCDay()+6)%7));
 let offset=0; let selected=today; let kind=new URLSearchParams(location.search).get('view') === 'releases' ? 'release' : 'all';
 const title=root.querySelector<HTMLElement>('[data-week-title]')!; const days=root.querySelector<HTMLElement>('[data-week-days]')!; const list=root.querySelector<HTMLElement>('[data-week-list]')!;
 const iso=(d:Date)=>d.toISOString().slice(0,10);
 function render(){
  const base=new Date(start);base.setUTCDate(base.getUTCDate()+offset*7); const dates=Array.from({length:7},(_,i)=>{const d=new Date(base);d.setUTCDate(d.getUTCDate()+i);return d});
  title.textContent=`${base.getUTCFullYear()}年 ${base.getUTCMonth()+1}月`; days.replaceChildren();
  dates.forEach((d,i)=>{const button=document.createElement('button');button.type='button';button.textContent=`${['月','火','水','木','金','土','日'][i]} ${d.getUTCDate()}`;button.setAttribute('aria-pressed',String(iso(d)===selected));button.addEventListener('click',()=>{selected=iso(d);render()});days.append(button)});
  root!.querySelectorAll<HTMLButtonElement>('[data-week-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.weekFilter===kind)));
  list.replaceChildren();const heading=document.createElement('h3');heading.textContent=`${Number(selected.slice(5,7))}月${Number(selected.slice(8))}日の予定`;list.append(heading); if(kind==='ticket'){const note=document.createElement('p');note.textContent='一部の整理券受付を掲載しています。会場別の詳細は各案内をご確認ください。';list.append(note);}
  const items:{title:string;href:string;label:string}[]=[];
  if(kind!=='release' && nextCalendarDate(selected) >= clinicSecondReleaseReservations.firstComeFrom && events.some(e=>isClinicDailyReceptionVenue(e) && e.start<=nextCalendarDate(selected) && e.end>=nextCalendarDate(selected) && getTicketStatus(e,nextCalendarDate(selected))==='required')) items.push({title:'ちいかわクリニックの会場別入店案内',href:'/clinic/#venues',label:`入店予約 ${clinicSecondReleaseReservations.startsAt}〜`});
  if(kind!=='release')for(const r of reminders){if(isTicketReminderDay(r.id,selected,r.firstReminderDate,r.lastReminderDate))items.push({title:r.title,href:`/tickets/#event=${r.id}`,label:`翌日 ${r.entryRules.slots.find(slot => slot.useReminderTime)?.entry || '入場分'} 受付 ${String(r.hour).padStart(2,'0')}:${String(r.minute).padStart(2,'0')}〜`})}
  if(kind!=='ticket') for(const e of calendarEvents){if(kind==='release'&&e.category!=='発売')continue;if(e.category==='イベント' && e.closedDates?.includes(selected))continue;if(e.category==='発売' ? e.start===selected : e.start<=selected&&e.end>=selected)items.push({title:e.venueLabel && !e.title.includes(e.venueLabel) ? `${e.title}（${e.venueLabel}）` : e.title,href:e.category === 'イベント' ? `/tickets/#event=${e.id}` : e.url,label:e.category==='発売' ? e.dateLabel || '発売' : '開催中'})}
  if(!items.length){const p=document.createElement('p');p.textContent='この日の掲載予定はありません。';list.append(p)}
  for(const item of items){const p=document.createElement('p');p.className='week-list-item';const badge=document.createElement('small');badge.textContent=item.label+'　';const a=document.createElement('a');a.href=item.href;a.textContent=item.title;p.append(badge,a);list.append(p)}
 }
 root.querySelector('[data-week-prev]')?.addEventListener('click',()=>{offset--;const d=new Date(start);d.setUTCDate(d.getUTCDate()+offset*7);selected=iso(d);render()});root.querySelector('[data-week-next]')?.addEventListener('click',()=>{offset++;const d=new Date(start);d.setUTCDate(d.getUTCDate()+offset*7);selected=iso(d);render()});root.querySelectorAll<HTMLButtonElement>('[data-week-filter]').forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.weekFilter || 'all';render()}));render();
}
