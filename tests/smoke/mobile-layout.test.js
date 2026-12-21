const fs = require('fs');
const path = require('path');
const { loadApp, check, summary, exit, ROOT } = require('./helpers');

const { window, document } = loadApp();
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const periodGroup = document.getElementById('ifg-period-group');
check(!!periodGroup && periodGroup.querySelectorAll('input[name="ifg-period"]').length === 5,
  'les 5 périodes de l’indice sont regroupées dans un conteneur dédié');
check(/nav\s*\{[^}]*flex-wrap:\s*nowrap/s.test(css),
  'la navigation mobile reste sur une seule ligne');
check(/#ifg-period-group\s*\{[^}]*display:\s*grid/s.test(css),
  'les périodes utilisent une grille mobile');

const dateBefore = days => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
};
window.__store.set('sessions', [
  { id: 'mobile-old', date: dateBefore(60), type: 'strength', values: { weight: 80, wall_sit: 45 } },
  { id: 'mobile-recent', date: dateBefore(10), type: 'strength', values: { weight: 79, wall_sit: 65 } },
]);
window.__store.set('profile', { sex: 'H', birthYear: 1990, height: 180 });
window.eval('renderLastSession(); renderReferenceTable(); renderIfgTrends(getProfile());');

const bodyRows = table => Array.from(table.children)
  .filter(el => el.tagName === 'TR')
  .slice(1);

for (const selector of ['#last-comparison', '#last-comparison-session']) {
  const table = document.querySelector(`${selector} table`);
  const rows = bodyRows(table);
  const cells = rows.flatMap(row => Array.from(row.querySelectorAll('td')));
  check(table.classList.contains('mobile-card-table') && rows.length === 2,
    `${selector} : les mesures sont structurées en cartes mobile`);
  check(cells.length > 0 && cells.every(cell => !!cell.dataset.label),
    `${selector} : chaque valeur porte son libellé de date ou d’évolution`);
  check(rows.every(row => !!row.querySelector('td.current-value')),
    `${selector} : la valeur la plus récente est identifiée dans chaque carte`);
  check(rows.every(row => !!row.querySelector('.edit-btn')),
    `${selector} : les boutons de correction restent présents`);
}

const referenceRows = bodyRows(document.querySelector('#reference-table table'));
const referenceCells = referenceRows.flatMap(row => Array.from(row.querySelectorAll('td')));
check(referenceRows.length > 0 && referenceCells.every(cell => ['Bon', 'Moyen', 'Faible'].includes(cell.dataset.label)),
  'Repères applicables : chaque seuil est libellé Bon, Moyen ou Faible');

const trendRows = bodyRows(document.querySelector('#ifg-trends table'));
const trendCells = trendRows.flatMap(row => Array.from(row.querySelectorAll('td')));
check(trendRows.length > 0 && trendCells.every(cell => !!cell.dataset.label),
  'Tendances par dimension : chaque score et tendance porte un libellé');
check(trendCells.some(cell => cell.dataset.label === 'Score moyen (30 j)')
  && trendCells.some(cell => cell.dataset.label === 'Tendance'),
  'Tendances par dimension : les libellés métier sont conservés sur mobile');
check(/\.mobile-card-table\s+tr\s*\{[^}]*display:\s*grid/s.test(css)
  && /#reference-table[\s\S]*?overflow-x:\s*visible/.test(css),
  'les tableaux mobiles utilisent des cartes sans défilement horizontal');
check(/#ifg-scatter svg,[\s\S]*?max-width:\s*420px/.test(css),
  'les nuages de points occupent la largeur disponible avec une hauteur proportionnelle');

exit(summary('mobile-layout.test.js'));
