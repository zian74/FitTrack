// Smoke tests : import montre connectée (Garmin CSV, TCX, GPX) et parsing des nombres/dates.
const { loadApp, check, summary, exit } = require('./helpers');

const { window, document } = loadApp();

// ============================================================
// 1. parseGarminNumber : séparateurs décimaux et de milliers
// ============================================================
const pn = window.__parseGarminNumber;

check(pn('55') === 55, 'parseGarminNumber("55") = 55');
check(pn('55.5') === 55.5, 'parseGarminNumber("55.5") = 55.5');
check(pn('55,5') === 55.5, 'parseGarminNumber("55,5") = 55.5 (décimale FR)');
check(pn('1,234.56') === 1234.56, 'parseGarminNumber("1,234.56") = 1234.56 (US thousands)');
check(pn('1 234,56') === 1234.56, 'parseGarminNumber("1 234,56") = 1234.56 (FR thousands)');
check(pn('1.234,56') === 1234.56, 'parseGarminNumber("1.234,56") = 1234.56 (FR dot thousands)');
check(pn('1,234') === 1234, 'parseGarminNumber("1,234") = 1234 (US thousands, pas de décimale)');
check(pn('0:52:30') === 52.5, 'parseGarminNumber("0:52:30") = 52.5 min (durée h:mm:ss)');
check(pn('1:15:00') === 75, 'parseGarminNumber("1:15:00") = 75 min (durée h:mm:ss)');
check(pn('45:00') === 45, 'parseGarminNumber("45:00") = 45 min (durée mm:ss)');
check(pn('') === null, 'parseGarminNumber("") = null');
check(pn(null) === null, 'parseGarminNumber(null) = null');
check(pn('abc') === null, 'parseGarminNumber("abc") = null');

// ============================================================
// 2. parseGarminDate : formats de date Garmin
// ============================================================
const pd = window.__parseGarminDate;

check(pd('2024-01-15') === '2024-01-15', 'parseGarminDate("2024-01-15") = "2024-01-15"');
check(pd('2024-01-15 08:30:00') === '2024-01-15', 'parseGarminDate("2024-01-15 08:30:00") = "2024-01-15"');
check(pd('2024-01-15T08:30:00') === '2024-01-15', 'parseGarminDate(ISO) = "2024-01-15"');
check(pd('15/01/2024') === '2024-01-15', 'parseGarminDate("15/01/2024") = "2024-01-15" (FR)');
check(pd('01/15/2024') === '2024-01-15', 'parseGarminDate("01/15/2024") = "2024-01-15" (US)');
check(pd('') === null, 'parseGarminDate("") = null');
check(pd(null) === null, 'parseGarminDate(null) = null');

// ============================================================
// 3. buildColIndex : mapping des colonnes Garmin Connect réelles
// ============================================================
const nc = window.__normCol;
const bci = window.__buildColIndex;

// En-tête d'un export Garmin Connect "Activities" typique
const garminActivitiesHeader = ['Activity Type', 'Date', 'Favorite', 'Title', 'Distance', 'Calories', 'Time', 'Avg HR', 'Max HR', 'Avg Pace', 'Max Pace', 'Elevation Gain'];
const idxAct = bci(garminActivitiesHeader);

check(idxAct.date != null, 'Garmin Activities: colonne Date reconnue');
check(idxAct.type != null, 'Garmin Activities: colonne Activity Type reconnue');
check(idxAct.distanceKm != null, 'Garmin Activities: colonne Distance reconnue');
check(idxAct.calories != null, 'Garmin Activities: colonne Calories reconnue');
check(idxAct.durationMin != null, 'Garmin Activities: colonne Time reconnue pour durationMin (FIX)');
check(idxAct.avgHr != null, 'Garmin Activities: colonne Avg HR reconnue');
check(idxAct.maxHr != null, 'Garmin Activities: colonne Max HR reconnue');

// En-tête d'un export Garmin Connect "Sleep" typique
const garminSleepHeader = ['Date', 'Sleep Score', 'Duration', 'Awake', 'Light', 'Deep', 'REM'];
const idxSleep = bci(garminSleepHeader);
check(idxSleep.date != null, 'Garmin Sleep: colonne Date reconnue');
check(idxSleep.sleepScore != null, 'Garmin Sleep: colonne Sleep Score reconnue (FIX)');

// ============================================================
// 4. parseGarminCsv : export Activities Garmin Connect réel
// ============================================================
const garminActivitiesCsv = `Activity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR,Avg Pace,Max Pace,Elevation Gain
Running,2024-01-15 08:30:00,1,Morning Run,10.5,650,0:52:30,145,175,4:59,4:20,120
Cycling,2024-01-15 18:00:00,0,Evening Ride,25.3,800,1:15:00,130,165,19:00,25:00,350
Running,2024-01-16 07:00:00,1,Morning Run,8.2,520,0:45:00,150,180,5:29,4:45,80`;

const resultAct = window.__parseGarminCsv(garminActivitiesCsv);

check(resultAct.sessions.length > 0, `parseGarminCsv(Activities): ${resultAct.sessions.length} session(s) créée(s) (FIX: avant 0)`);

// Vérifions qu'au moins une session a un IPAQ estimé (grâce à durationMin maintenant reconnu)
const hasIpaq = resultAct.sessions.some(s => s.values?.ipaq != null && s.values.ipaq > 0);
check(hasIpaq, 'parseGarminCsv(Activities): IPAQ estimé présent (grâce à Time → durationMin)');

// Les sessions doivent avoir le bon type
const activitySessions = resultAct.sessions.filter(s => s.type === 'activity');
check(activitySessions.length > 0, 'parseGarminCsv(Activities): sessions de type "activity" créées');

// ============================================================
// 5. parseGarminCsv : export Sleep Garmin Connect réel
// ============================================================
const garminSleepCsv = `Date,Sleep Score,Duration,Awake,Light,Deep,REM
2024-01-15,82,7:30:00,0:45:00,3:30:00,1:45:00,1:30:00
2024-01-16,75,6:45:00,1:00:00,3:00:00,1:30:00,1:15:00`;

const resultSleep = window.__parseGarminCsv(garminSleepCsv);

check(resultSleep.sessions.length > 0, `parseGarminCsv(Sleep): ${resultSleep.sessions.length} session(s) créée(s)`);

const sleepSessions = resultSleep.sessions.filter(s => s.type === 'sleep');
check(sleepSessions.length > 0, 'parseGarminCsv(Sleep): sessions de type "sleep" créées');

const hasSleepHours = sleepSessions.some(s => s.values?.sleep_hours != null && s.values.sleep_hours > 0);
check(hasSleepHours, 'parseGarminCsv(Sleep): sleep_hours présent');

const hasSleepScore = sleepSessions.some(s => s.values?.sleep_score != null && s.values.sleep_score > 0);
check(hasSleepScore, 'parseGarminCsv(Sleep): sleep_score présent (depuis Sleep Score Garmin)');

// ============================================================
// 6. parseGarminCsv : CSV avec Resting HR explicite
// ============================================================
const garminRestingHrCsv = `Date,Resting HR,Steps
2024-01-15,52,8500
2024-01-16,48,12000`;

const resultRhr = window.__parseGarminCsv(garminRestingHrCsv);
check(resultRhr.sessions.length > 0, 'parseGarminCsv(Resting HR): sessions créées');

const restSessions = resultRhr.sessions.filter(s => s.type === 'rest');
check(restSessions.length > 0, 'parseGarminCsv(Resting HR): sessions de type "rest"');

const hasFc = restSessions.some(s => s.values?.fc != null && s.values.fc >= 25 && s.values.fc <= 120);
check(hasFc, 'parseGarminCsv(Resting HR): fc extraite et dans les bornes [25-120]');

// ============================================================
// 7. parseGarminCsv : durée de sommeil en secondes (format Garmin)
// ============================================================
const garminSleepSecondsCsv = `Date,Sleep Duration
2024-01-15,27000
2024-01-16,23400`;

const resultSleepSec = window.__parseGarminCsv(garminSleepSecondsCsv);
const sleepSecSessions = resultSleepSec.sessions.filter(s => s.type === 'sleep');
check(sleepSecSessions.length > 0, 'parseGarminCsv(Sleep seconds): sessions sleep créées');

// 27000 secondes = 7.5 heures
const firstSleep = sleepSecSessions.find(s => s.date === '2024-01-15');
check(firstSleep && Math.abs(firstSleep.values.sleep_hours - 7.5) < 0.2,
  `parseGarminCsv(Sleep seconds): 27000 s converti en ${firstSleep?.values?.sleep_hours} h (attendu ~7.5 h)`);

// ============================================================
// 8. parseTcx : fichier TCX avec FC
// ============================================================
const tcxXml = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Running">
      <Id>2024-01-15T08:30:00Z</Id>
      <Lap StartTime="2024-01-15T08:30:00Z">
        <TotalTimeSeconds>3150</TotalTimeSeconds>
        <DistanceMeters>10500</DistanceMeters>
        <Calories>650</Calories>
        <Track>
          <Trackpoint><Time>2024-01-15T08:30:00Z</Time><HeartRateBpm><Value>90</Value></HeartRateBpm></Trackpoint>
          <Trackpoint><Time>2024-01-15T08:35:00Z</Time><HeartRateBpm><Value>145</Value></HeartRateBpm></Trackpoint>
          <Trackpoint><Time>2024-01-15T08:40:00Z</Time><HeartRateBpm><Value>160</Value></HeartRateBpm></Trackpoint>
          <Trackpoint><Time>2024-01-15T09:00:00Z</Time><HeartRateBpm><Value>85</Value></HeartRateBpm></Trackpoint>
        </Track>
      </Lap>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;

const resultTcx = window.__parseTcx(tcxXml);
check(resultTcx.sessions.length === 1, `parseTcx: 1 session créée (obtenu: ${resultTcx.sessions.length})`);

if (resultTcx.sessions.length > 0) {
  const s = resultTcx.sessions[0];
  check(s.date === '2024-01-15', `parseTcx: date = ${s.date}`);
  check(s.values?.fc === 85, `parseTcx: fc = ${s.values?.fc} (min HR = 85, attendu)`);
  check(s.source === 'import', 'parseTcx: source = "import"');
  check(s._sport === 'Running', `parseTcx: _sport = "${s._sport}"`);
}

// ============================================================
// 9. parseGpx : fichier GPX avec trace
// ============================================================
const gpxXml = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Garmin">
  <trk>
    <trkseg>
      <trkpt lat="48.8566" lon="2.3522"><time>2024-01-15T08:00:00Z</time><ele>35</ele></trkpt>
      <trkpt lat="48.8600" lon="2.3600"><time>2024-01-15T08:30:00Z</time><ele>40</ele></trkpt>
      <trkpt lat="48.8700" lon="2.3700"><time>2024-01-15T09:00:00Z</time><ele>45</ele></trkpt>
    </trkseg>
  </trk>
</gpx>`;

const resultGpx = window.__parseGpx(gpxXml);
check(resultGpx.sessions.length === 1, `parseGpx: 1 session créée (obtenu: ${resultGpx.sessions.length})`);

if (resultGpx.sessions.length > 0) {
  const s = resultGpx.sessions[0];
  check(s.date === '2024-01-15', `parseGpx: date = ${s.date}`);
  check(s.values?._durationMin === 60, `parseGpx: _durationMin = ${s.values?._durationMin} (attendu 60)`);
  check(s.values?._distanceKm > 0, `parseGpx: _distanceKm = ${s.values?._distanceKm} (> 0)`);
}

// ============================================================
// 10. parseWatchFile : détection automatique du format
// ============================================================
const pwf = window.__parseWatchFile;

// CSV Garmin
const csvResult = pwf(garminActivitiesCsv, 'activities.csv');
check(csvResult.sessions.length > 0, 'parseWatchFile: CSV Garmin détecté et parsé');

// TCX
const tcxResult = pwf(tcxXml, 'activity.tcx');
check(tcxResult.sessions.length === 1, 'parseWatchFile: TCX détecté et parsé');

// GPX
const gpxResult = pwf(gpxXml, 'trace.gpx');
check(gpxResult.sessions.length === 1, 'parseWatchFile: GPX détecté et parsé');

// Format inconnu
let threw = false;
try { pwf('random content', 'file.xyz'); } catch { threw = true; }
check(threw, 'parseWatchFile: format inconnu → throw');

// ============================================================
// 11. cleanWatchSessions : retire les champs internes _xxx
// ============================================================
const cws = window.__cleanWatchSessions;
const dirtyData = {
  sessions: [
    { date: '2024-01-15', type: 'rest', values: { fc: 55, _distanceKm: 10.5, _durationMin: 52.5, _calories: 650 }, source: 'import' }
  ]
};
const cleanData = cws(dirtyData);
check(cleanData.sessions[0].values.fc === 55, 'cleanWatchSessions: fc conservé');
check(cleanData.sessions[0].values._distanceKm === undefined, 'cleanWatchSessions: _distanceKm supprimé');
check(cleanData.sessions[0].values._durationMin === undefined, 'cleanWatchSessions: _durationMin supprimé');
check(cleanData.sessions[0].values._calories === undefined, 'cleanWatchSessions: _calories supprimé');

// ============================================================
// 12. applyImportedData : fusion des sessions importées
// ============================================================
const aid = window.__applyImportedData;
const gs = window.__getSessions;

// Vider les sessions existantes
window.__store.set('sessions', []);

// Importer des sessions Garmin
const importData = {
  sessions: [
    { date: '2024-01-15', type: 'activity', values: { ipaq: 1500 }, source: 'import' },
    { date: '2024-01-16', type: 'sleep', values: { sleep_hours: 7.5, sleep_score: 82 }, source: 'import' },
  ]
};

const imported = aid(importData);
check(imported === 2, `applyImportedData: ${imported} session(s) importée(s) (attendu 2)`);

const storedSessions = gs();
check(storedSessions.length === 2, `applyImportedData: ${storedSessions.length} session(s) en stockage`);

// Ré-importer la même date+type → fusion, pas de doublon
const importData2 = {
  sessions: [
    { date: '2024-01-15', type: 'activity', values: { ipaq: 2000 }, source: 'import' },
  ]
};
aid(importData2);
const afterMerge = gs();
check(afterMerge.length === 2, `applyImportedData (fusion): toujours ${afterMerge.length} sessions (pas de doublon)`);

const mergedSession = afterMerge.find(s => s.date === '2024-01-15' && s.type === 'activity');
check(mergedSession?.values?.ipaq === 2000, `applyImportedData (fusion): ipaq mis à jour à ${mergedSession?.values?.ipaq} (attendu 2000)`);

// Import vide → throw
let threwEmpty = false;
try { aid({ sessions: [] }); } catch { threwEmpty = true; }
check(threwEmpty, 'applyImportedData: sessions vides → throw "Aucune donnée reconnue"');

// ============================================================
// 13. Format export FC repos français (BOM + en-tête date vide + dates US)
// ============================================================
// Format réel rencontré : export « Fréquence cardiaque au repos » avec :
// - BOM UTF-8 en début de fichier
// - En-tête de colonne date vide (juste une virgule)
// - En-tête valeur : « Fréquence cardiaque au repos »
// - Dates au format US MM/JJ/AAAA
const fcReposFrCsv = '﻿,Fréquence cardiaque au repos\n12/20/2025,60\n12/27/2025,55\n01/03/2026,59\n08/15/2026,48\n12/12/2026,50';

const resultFcFr = window.__parseGarminCsv(fcReposFrCsv);
check(resultFcFr.sessions.length === 5, `FC repos FR: ${resultFcFr.sessions.length} sessions parsées (attendu 5)`);

if (resultFcFr.sessions.length > 0) {
  const s1 = resultFcFr.sessions[0];
  check(s1.type === 'rest', `FC repos FR: type = 'rest' (obtenu: '${s1.type}')`);
  check(s1.values?.fc === 60, `FC repos FR: fc = 60 (obtenu: ${s1.values?.fc})`);
  check(s1.date === '2025-12-20', `FC repos FR: date US 12/20/2025 → '2025-12-20' (obtenu: '${s1.date}')`);
  check(s1.source === 'import', `FC repos FR: source = 'import'`);

  const s4 = resultFcFr.sessions.find(s => s.date === '2026-08-15');
  check(s4?.values?.fc === 48, `FC repos FR: fc au 2026-08-15 = 48 (obtenu: ${s4?.values?.fc})`);

  // Toutes les valeurs dans les bornes
  const allValid = resultFcFr.sessions.every(s => s.values?.fc >= 25 && s.values?.fc <= 120);
  check(allValid, 'FC repos FR: toutes les valeurs fc dans [25-120]');
}

// Vérification que le BOM est bien retiré (sinon le 1er en-tête serait "\uFEFF" et non "")
const rowsNoBom = window.__parseGarminCsv(fcReposFrCsv);
check(rowsNoBom.sessions.length > 0, 'FC repos FR: BOM UTF-8 correctement géré (sessions parsées)');

// ============================================================
// 14. Minutes intensives : ligne de titre + colonnes Réel/Valeur
// ============================================================
const minutesIntensivesCsv = '﻿Minutes intensives\n,Réel,Valeur\n2025-12-22,71,150\n2025-12-29,195,150\n2026-01-05,65,150';

const resultMI = window.__parseGarminCsv(minutesIntensivesCsv);
check(resultMI.sessions.length === 3, `Minutes intensives: ${resultMI.sessions.length} sessions (attendu 3)`);

if (resultMI.sessions.length > 0) {
  const s1 = resultMI.sessions[0];
  check(s1.type === 'activity', `Minutes intensives: type = 'activity' (obtenu: '${s1.type}')`);
  check(s1.values?.ipaq === 568, `Minutes intensives: ipaq = 568 (8×71, obtenu: ${s1.values?.ipaq})`);
  check(s1.date === '2025-12-22', `Minutes intensives: date = '2025-12-22' (obtenu: '${s1.date}')`);

  const s2 = resultMI.sessions.find(s => s.date === '2025-12-29');
  check(s2?.values?.ipaq === 1560, `Minutes intensives: ipaq = 1560 (8×195, obtenu: ${s2?.values?.ipaq})`);
}

// ============================================================
// 15. Sommeil clé-valeur : rapport jour Garmin
// ============================================================
const sommeilKVCsv = '﻿Score de sommeil 1 jour,\nDate,2026-12-18\nDurée du sommeil,7h 37m\nScore de sommeil,86\nQualité,Bon\n\nFacteurs de score de sommeil,\nDurée du sommeil,7h 37m\nFréquence cardiaque au repos,53 bpm';

// parseGarminCsv ne doit PAS parser ce format (ce n'est pas un tableau)
const resultSommeilGarmin = window.__parseGarminCsv(sommeilKVCsv);
check(resultSommeilGarmin.sessions.length === 0, 'Sommeil KV: parseGarminCsv retourne 0 (format non tabulaire)');

// parseWatchFile doit utiliser le parseur clé-valeur
const resultSommeilWF = window.__parseWatchFile(sommeilKVCsv, 'Sommeil.csv');
check(resultSommeilWF.sessions.length === 1, `Sommeil KV: parseWatchFile → ${resultSommeilWF.sessions.length} session (attendu 1)`);

if (resultSommeilWF.sessions.length > 0) {
  const s = resultSommeilWF.sessions[0];
  check(s.type === 'sleep', `Sommeil KV: type = 'sleep' (obtenu: '${s.type}')`);
  check(s.date === '2026-12-18', `Sommeil KV: date = '2026-12-18' (obtenu: '${s.date}')`);
  check(s.values?.sleep_score === 86, `Sommeil KV: sleep_score = 86 (obtenu: ${s.values?.sleep_score})`);
  check(s.values?.fc === 53, `Sommeil KV: fc = 53 (obtenu: ${s.values?.fc})`);
  check(s.values?.sleep_hours != null && s.values.sleep_hours > 7 && s.values.sleep_hours < 8,
    `Sommeil KV: sleep_hours ~7.6 (obtenu: ${s.values?.sleep_hours})`);
  check(s.source === 'import', `Sommeil KV: source = 'import'`);
}

// ============================================================
// 16. Pas.csv : colonne « Réel » → steps → IPAQ
// ============================================================
const pasCsv = '﻿,Réel\n12/20/2025,27333\n12/27/2025,30003\n01/03/2026,34684';

const resultPas = window.__parseGarminCsv(pasCsv);
check(resultPas.sessions.length === 3, `Pas: ${resultPas.sessions.length} sessions (attendu 3)`);

if (resultPas.sessions.length > 0) {
  const s1 = resultPas.sessions[0];
  check(s1.type === 'activity', `Pas: type = 'activity' (obtenu: '${s1.type}')`);
  check(s1.values?.ipaq != null && s1.values.ipaq > 0, `Pas: ipaq estimé (${s1.values?.ipaq})`);
  // 27333 pas → 3.3 × 27333/100 ≈ 902 MET-min
  check(s1.values?.ipaq === 902, `Pas: ipaq = 902 (3.3×27333/100, obtenu: ${s1.values?.ipaq})`);
  check(s1.date === '2025-12-20', `Pas: date US convertie = '2025-12-20' (obtenu: '${s1.date}')`);
}

// ============================================================
// 17. Calories.csv : « Calories actives » → calories → IPAQ
// ============================================================
const caloriesCsv = '﻿,Calories actives,Calories au repos,Total\n12/20/2025,818,14189,15007\n12/27/2025,1495,14177,15672';

const resultCal = window.__parseGarminCsv(caloriesCsv);
check(resultCal.sessions.length === 2, `Calories: ${resultCal.sessions.length} sessions (attendu 2)`);

if (resultCal.sessions.length > 0) {
  const s1 = resultCal.sessions[0];
  check(s1.type === 'activity', `Calories: type = 'activity' (obtenu: '${s1.type}')`);
  check(s1.values?.ipaq != null && s1.values.ipaq > 0, `Calories: ipaq estimé (${s1.values?.ipaq})`);
  // 818 kcal actives → 818 × 60/70 ≈ 701 MET-min
  check(s1.values?.ipaq === 701, `Calories: ipaq = 701 (818×60/70, obtenu: ${s1.values?.ipaq})`);
}

// ============================================================
// 18. Fallback : pas de sessions poubelles pour formats inconnus
// ============================================================
// Un CSV qui n'est ni Garmin ni FitTrack ne doit créer AUCUNE session
const garbageCsv = 'foo,bar,baz\n1,2,3\n4,5,6';
const resultGarbage = window.__parseWatchFile(garbageCsv, 'unknown.csv');
check(resultGarbage.sessions.length === 0, `Fallback: CSV inconnu → 0 session (obtenu: ${resultGarbage.sessions.length}), pas de sessions poubelles`);

// Vérifions aussi que les sessions du fallback sont validées
const randomDataCsv = 'random,data,here\nabc,def,ghi';
const resultRandom = window.__parseWatchFile(randomDataCsv, 'random.csv');
check(resultRandom.sessions.length === 0, `Fallback: données aléatoires → 0 session (obtenu: ${resultRandom.sessions.length})`);

exit(summary('import.test.js'));
