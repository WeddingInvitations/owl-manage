// Same fixed-date holidays displayed by Owl Manage's getHolidaysForYear.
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

function holidayName(dateKey) {
  return FIXED_HOLIDAYS.find(([day]) => day === dateKey.slice(5))?.[1] || null;
}

function holidaysInRange(startDate, endDate) {
  const holidays = [];
  for (let year = Number(startDate.slice(0, 4)); year <= Number(endDate.slice(0, 4)); year += 1) {
    for (const [day, name] of FIXED_HOLIDAYS) {
      const date = `${String(year).padStart(4, '0')}-${day}`;
      if (date >= startDate && date <= endDate) holidays.push({ date, name });
    }
  }
  return holidays.sort((first, second) => first.date.localeCompare(second.date));
}

module.exports = { holidayName, holidaysInRange };