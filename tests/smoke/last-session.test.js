const { loadApp, check, summary, exit } = require('./helpers');

const { window, document } = loadApp();
window.__store.set('profile', { sex: 'H', birthYear: 1990, height: 180 });
window.__store.set('sessions', [
  {
    id: 'previous', date: '2026-10-22', type: 'cardio',
    values: { fc: 54, pa_sys: 120, pa_dia: 80, chair: 20, stair_4floors: 45 }
  },
  {
    id: 'current', date: '2026-12-17', type: 'rest',
    values: { fc: 48, pa_sys: 128, pa_dia: 90, chair: 20 }
  }
]);
window.eval('renderLastSession()');

const expectedRows = [
  ['1. FC de repos (bpm)', 'good'],
  ['2. PA systolique (mmHg)', 'mid'],
  ['3. PA diastolique (mmHg)', 'low'],
  ['12. Squat poids du corps (/1min)', 'low'],
  ['15. Test escalier — 4 étages (s)', 'good']
];

for (const selector of ['#last-comparison', '#last-comparison-session']) {
  const rows = Array.from(document.querySelectorAll(`${selector} table tr`)).slice(1);
  check(rows.length === expectedRows.length, `${selector} : les cinq mesures historiques sont conservées`);
  expectedRows.forEach(([label, status], index) => {
    const row = rows[index];
    check(row?.querySelector('.test-name')?.textContent === label,
      `${selector} : ligne ${index + 1} libellée « ${label} »`);
    check(row?.querySelector('.badge')?.classList.contains(status),
      `${selector} : ligne ${index + 1} avec le badge ${status}`);
    check(row?.querySelector('.edit-btn')?.getAttribute('aria-label').includes(label.replace(/^\d+\. /, '')),
      `${selector} : ligne ${index + 1} avec un libellé accessible formaté`);
  });
}

const chairEdit = Array.from(document.querySelectorAll('#last-comparison-session .edit-btn'))
  .find(button => button.dataset.editTest === 'chair');
chairEdit?.click();
check(!document.getElementById('edit-modal').classList.contains('hidden'),
  'édition d’une ancienne mesure squat : la modale s’ouvre');
check(document.getElementById('edit-title').textContent === 'Squat poids du corps (/1min)'
  && document.getElementById('edit-value').placeholder === 'rép.',
  'édition squat : libellé et unité historiques conservés');
document.getElementById('edit-value').value = '21';
document.getElementById('edit-save').click();
check(window.__store.get('sessions').find(session => session.id === 'current').values.chair === 21,
  'édition squat : la valeur corrigée est enregistrée');

const stairEdit = Array.from(document.querySelectorAll('#last-comparison-session .edit-btn'))
  .find(button => button.dataset.editTest === 'stair_4floors');
stairEdit?.click();
check(!document.getElementById('edit-modal').classList.contains('hidden')
  && document.getElementById('edit-title').textContent === 'Test escalier — 4 étages (s)'
  && document.getElementById('edit-value').min === '5'
  && document.getElementById('edit-value').max === '300',
  'édition escalier : libellé, unité et bornes historiques conservés');
document.getElementById('edit-cancel').click();

check(!window.__byId('chair') && !window.__byId('stair_4floors'),
  'les anciens tests restent absents des formulaires et des calculs');

exit(summary('last-session.test.js'));
