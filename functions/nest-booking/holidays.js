// Same fixed-date holidays and year-specific additions as Owl Manage's getHolidaysForYear.
// This is the existing calendar, not a complete official calendar of movable holidays.
const FIXED_HOLIDAYS = [
  ['01-01', 'Año Nuevo'],
  ['01-06', 'Reyes Magos'],
  ['05-01', 'Día del Trabajo'],
  ['08-15', 'Asunción'],
  ['10-12', 'Fiesta Nacional de España'],
  ['11-01', 'Todos los Santos'],
  ['12-06', 'Día de la Constitución'],
  ['12-08', 'Inmaculada Concepción'],
  ['12-25', 'Navidad'],
  ['05-02', 'Día de la Comunidad de Madrid'],
  ['05-15', 'San Isidro (Madrid)'],
];
// Explicit year-specific transfer; do not treat December 7 as an annual holiday.
const EXTRA_HOLIDAYS = [
  { date: '2026-12-07', name: 'Día de la Constitución (traslado)' },
];

// `custom` holds the { date, name } days added by staff from the administration panel.
function holidayName(dateKey, custom = []) {
  return EXTRA_HOLIDAYS.find((holiday) => holiday.date === dateKey)?.name ||
    FIXED_HOLIDAYS.find(([day]) => day === dateKey.slice(5))?.[1] ||
    custom.find((holiday) => holiday.date === dateKey)?.name || null;
}

function holidaysInRange(startDate, endDate, custom = []) {
  const holidays = EXTRA_HOLIDAYS.filter((holiday) => holiday.date >= startDate && holiday.date <= endDate);
  for (let year = Number(startDate.slice(0, 4)); year <= Number(endDate.slice(0, 4)); year += 1) {
    for (const [day, name] of FIXED_HOLIDAYS) {
      const date = `${String(year).padStart(4, '0')}-${day}`;
      if (date >= startDate && date <= endDate) holidays.push({ date, name });
    }
  }
  for (const { date, name } of custom) {
    if (date >= startDate && date <= endDate && !holidays.some((holiday) => holiday.date === date)) holidays.push({ date, name });
  }
  return holidays.sort((first, second) => first.date.localeCompare(second.date));
}

module.exports = { holidayName, holidaysInRange };