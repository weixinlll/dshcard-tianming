export function courtIsOpen(emperor) {
  return !emperor?.skipCourtToday && ['dawn_wake', 'morning_court'].includes(emperor?.dayPhase || 'morning_court');
}
