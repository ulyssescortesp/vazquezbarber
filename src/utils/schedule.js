import { formatTime12h } from './dateFormat.js';

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Monday first, the way the week is shown to customers
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function getClosedDateInfo(schedule, dateStr) {
  if (!schedule || !dateStr) return null;
  const special = schedule.closed_dates?.find((c) => c.date === dateStr);
  if (special) return { reason: special.reason || 'Cerrado' };
  const [y, m, d] = dateStr.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  const hours = schedule.hours?.find((h) => h.day === dayOfWeek);
  if (hours && !hours.is_open) return { reason: 'Cerrado' };
  return null;
}

export function groupHoursForDisplay(hours) {
  if (!hours?.length) return [];
  const byDay = new Map(hours.map((h) => [h.day, h]));
  const groups = [];
  for (const day of WEEK_ORDER) {
    const h = byDay.get(day);
    if (!h) continue;
    const key = h.is_open ? `${h.open_time}-${h.close_time}` : 'closed';
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.days.push(day);
    } else {
      groups.push({ key, days: [day], hours: h });
    }
  }

  return groups.map((g) => {
    const first = DAY_NAMES[g.days[0]];
    const lastName = DAY_NAMES[g.days[g.days.length - 1]];
    let label = first;
    if (g.days.length === 2) label = `${first} y ${lastName}`;
    if (g.days.length > 2) label = `${first} a ${lastName}`;
    return {
      label,
      closed: !g.hours.is_open,
      value: g.hours.is_open
        ? `${formatTime12h(g.hours.open_time)} - ${formatTime12h(g.hours.close_time)}`
        : 'Cerrado',
    };
  });
}
