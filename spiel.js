'use strict';
{
const $ = id => document.getElementById(id);
// ---------- Welt (in Pixeln des Hintergrundbilds) ----------
const W = 1152, H = 648, BODEN = 488;           // unterer Bildrand = 648, Bruecke = 488
const X0 = -224, X1 = 1376, OBEN = -200;             // Rand der Karte links, rechts und oben
const RL = 178, RR = 974;                       // Bruchkanten links und rechts
const KOERPER = 76;                             // Koerpergroesse der Figuren
const EBENEN = [['berge', .2], ['haenge', .11], ['dorf', .11], ['kirchhuegel', .05], ['schlucht', 0], ['gelaender', 0], ['bruecke', 0]];
const WOLKEN = [[119,0,38,7],[157,0,28,8],[143,24,43,10],[124,35,32,10],[21,36,79,24],[621,54,132,15],[442,92,26,9],[682,101,67,41],[271,112,114,24],[151,135,37,16],[195,141,31,10],[655,153,77,22],[945,157,196,20],[754,167,15,10],[473,178,47,15],[927,229,40,13],[9,232,45,14],[992,232,91,20],[104,233,110,16],[1103,233,49,23],[787,234,131,48],[255,246,195,39],[450,264,28,9],[34,269,22,10],[170,283,43,19],[304,298,30,10]];
const FX = {
  treffer: { bild: 'fx-hit-spark', w: 136, h: 80, px: 44, py: 40, n: 16, sp: 4 },
  wucht:   { bild: 'fx-crit-hit', w: 216, h: 136, px: 84, py: 70, n: 28, sp: 5 },
  staub:   { bild: 'fx-heavy-landing', w: 176, h: 80, px: 88, py: 60, n: 24, sp: 5 },
  rauch: { teile: true }, rauch1: { bild: 'rauch', w: 112, h: 200, px: 56, py: 200, n: 48, sp: 12, z0: 0, v: 11.6, u: 0 }, rauch2: { bild: 'rauch', w: 112, h: 200, px: 56, py: 186, n: 48, sp: 12, z0: 4, v: 9.7, u: 14 }, rauch3: { bild: 'rauch', w: 112, h: 200, px: 56, py: 186, n: 48, sp: 12, z0: 8, v: 9.7, u: 14 },      // Nanes' Rauch, je Sprung ein eigener Ablauf
  splitter: { teile: true }, puder: { teile: true }, tritt: { teile: true }, gischt: { teile: true }, sterne: { teile: true }, funkeln: { teile: true }, klecks: { teile: true }, bass: { teile: true }, nebel: { teile: true }, policen: { teile: true }     // fliegende Kanji, Kreidestaub
};
// ---------- Figuren zur Auswahl (Platzhalter, spaeter die Freunde) ----------
// w = Bildbreite im Atlas, kopf = Ausschnitt fuers Portraet, reich = zusaetzliche Reichweite
const K = [
  { name: 'Cyril', art: 'Kreide, Fäuste und Kanji-Schild', bild: 'figur-cyril', w: 192, kopf: [78, 11], tempo: 1, sprung: 1, kraft: 1, leben: 1, reich: 0, eigen: true, faust: true, wurf: true, schild: true, salto: true, nah: 56 },
  { name: 'Mattia', art: 'Doppelmeter und Fussball', bild: 'figur-mattia', w: 192, kopf: [78, 12], tempo: 1.1, sprung: 1, kraft: 1.25, leben: 1.4, reich: -8, eigen: true, salto: 36, ball: true, kick: true, meter: true, plan: true, ulti: true, nah: 104 },
  { name: 'Matteo', art: 'Handstand, Sprint und Schelle', bild: 'figur-matteo', w: 192, kopf: [77, 13], tempo: 1.25, sprung: 1.06, kraft: 1, leben: 1.1, reich: -5, eigen: true, salto: 30, sprint: true, schrift: 53, wirbel: true, glocke: true, ulti: true, spaeher: true, nah: 58 },
  { name: 'Enya', art: 'Filmklappe, Kamerablitz und Rucksack', bild: 'figur-enya', w: 192, kopf: [75, 12], tempo: 1.18, sprung: 1.06, kraft: 1.15, leben: 1.15, reich: -7, eigen: true, salto: 32, klappe: true, blitz: true, rucksack: true, ulti: true, krebs: true, nah: 56 },
  { name: 'Peer', art: 'Aktenkoffer und freche Sprüche', bild: 'figur-peer', w: 192, kopf: [76, 2], tempo: 1.12, sprung: 1.08, kraft: 1.1, leben: 1.05, reich: 0, eigen: true, hoch: 8, koffer: true, spruch: true, ulti: true, geld: true, velo: true, nah: 78 },
  { name: 'Nanes', art: 'Spraydose, Joints und DJ-Set', bild: 'figur-nanes', w: 192, kopf: [75, 12], tempo: 1.15, sprung: 1.04, kraft: 1.1, leben: 1.25, reich: -4, eigen: true, spruenge: 3, rauch: true, spray: true, wurf: true, joints: true, dj: true, nah: 100, ulti: true, holo: true }
];
const spruenge = f => f.k.spruenge || 2;                 // Spruenge bis zur Landung, nur Nanes hat drei
const SPRAY = 112, TANK = 300, SPRAYTAKT = 10, SPRAYS = 2.34, ZUCK = 3, KLEBT = .85, LADEN = 1.5;      // Spraydose: Reichweite wie der Doppelmeter, 5 Sekunden Farbe, alle 10 Schritte Schaden, jeder ZUCK-te Treffer laesst zurueckzucken, nasse Farbe bremst (KLEBT)
const METER = 112;                                       // Reichweite des Doppelmeters, Faustschlag rund 60
const KLAPPENPAUSE = 46;                                 // Filmklappe: neue Serie fruehestens nach 0.75 Sekunden
const BLITZWEIT = 230, BLITZPAUSE = 360, BLITZT = 14;    // Kamerablitz: Reichweite, Pause (6 Sekunden), Ausloesen
const WIRBELPAUSE = 130;                                 // Handstand-Wirbel: stark, aber nur alle gut 2 Sekunden
const SPRINTENDE = 48;
const SPRINTPAUSE = 360;                                 // Matteos Sprint: alle 6 Sekunden
const ULTI = 1800, ULANG = 290;                          // Ulti laedt 30 Sekunden, der Plan rollt 290 weit aus
// Spaeher-Ulti: verwandeln, 5 Sekunden als Spaeher kaempfen, in den Kirchturm springen, zielen, zurueck
const TURM = { x: 633, y: 311 }, HOF = { x: 592, y: 385 }, WANDEL = 46, SPAEHZEIT = 300, FILM = 172, ZIELZEIT = 600, SCHUESSE = 2, HILFE = .1;      // HILFE: Staerke der Zielhilfe, 1 = voll

// Enyas Ulti: Beschwoeren, dann regnet es Krebse. Sie klammern sich fest, zwicken und machen langsam. Enya selbst tun sie nichts
// Peers Ulti: Verwandlung in den Anzug, dann 10 Sekunden Geldsturm. Er schwebt auf einem Wirbel aus Franken und schiesst Scheine und Muenzen
const ANZUG = 64, GELD = 600, SCHEIN = .9, MUENZE = 1.15, SCHEINPAUSE = 16, GELDWEIT = 52;      // GELDWEIT: Flugzeit in Schritten, 52 = rund 440 Pixel
const KOFFERPAUSE = 44;                                  // Aktenkoffer: neuer Schlag fruehestens nach 0.7 Sekunden
const SPRUCHPAUSE = 270, SPRUCHT = 12, BELEIDIGT = 240, SCHWACH = .65, SPRUECHE = 6;      // Beleidigung: alle 4.5 Sekunden, Gegner schlaegt 4 Sekunden 35 % schwaecher
const LEBEN = 1.3;                                        // alle haben 30 % mehr Lebenspunkte (100 mal k.leben mal LEBEN)
const HEILUNG = 1.5;                                      // Lebenspunkte pro Sekunde, durchgehend fuer alle
// Nanes' Ulti: ein Hologramm-Riese hinter der Bruecke. Schlag = linke Hand, Spezial = rechte Hand, am Schluss beide zusammen
const HOLOT = 78, HOLO = 560, WARNT = 36, HANDENDE = 96, WELLE = 7, FINALE = 88, FINT = 40, FWELLE = 12;      // Aufbau, Dauer, Vorwarnung, Pause je Hand, Tempo der Welle, Finale: Beginn, Schlag, Tempo
const RUFT = 58, REGEN = 300, ZWICK = .55, KLAMMER = 190, KREBSMAX = 3;
const fort = f => f.z === 'absprung' || f.z === 'turm' || f.z === 'rueck', spaeht = f => f.spaeh > 0 || fort(f);
// Plattformen: von unten durchspringen, oben stehen. b = halbe Breite, g = Gondel
const PLATT = [{ x: 306, y: 384, b: 66 }, { x: 846, y: 384, b: 66 }, { x: 446, y: 290, b: 55, g: true }, { x: 706, y: 290, b: 55, g: true }];
const unter = (x, y) => { let u = aufBruecke(x) ? BODEN : null; for (const p of PLATT) if (p.y >= y - 1 && Math.abs(x - p.x) < p.b + 6 && (u === null || p.y < u)) u = p.y; return u; };      // worauf man an dieser Stelle steht
const PFARBE = ['#f2b13a', '#6fd0cc', '#ef6f8e', '#a6d957'];
// Modus 'Alle gegen alle': bis zu vier Figuren, ein Leben, wer raus ist, ist raus
let ffa = false, ANZ = 2, bots = [], rausText = '', rausZeit = 0;
const START4 = { 2: [470, 682], 3: [300, 576, 852], 4: [240, 464, 688, 912] };
const lebt = f => !f.weg && f.z !== 'aus' && !f.tot, andere = f => F.filter(q => q !== f && !q.weg && q.z !== 'aus');
const opferVon = f => F[f.opfer] || F.find(q => q !== f && q.z === 'plan') || F.find(q => q !== f), taeter = f => F.find(q => q !== f && q.z === 'ulti2' && (q.opfer === undefined || q.opfer === f.nr)) || F.find(q => q !== f);
const istBot = f => ffa ? !!bots[f.nr] : f.nr === 1 && E.gegner === 'cpu' && !N.rolle;
function gegner(f) {                                    // auf wen sich eine Figur bezieht: zu zweit der andere, sonst der naechste
  if (!ffa) return F[1 - f.nr];
  if (f.z === 'ulti2') return opferVon(f);
  if (f.z === 'turm') return zielVon(f);
  let l = andere(f); if (!l.length) return F.find(q => q !== f); const da = l.filter(q => !fort(q)); if (da.length) l = da;
  if (istBot(f)) { const alt = F[f.zielNr]; if (alt && l.includes(alt) && --f.zielT > 0) return alt; f.zielT = 90 + Math.random() * 160; const g = l.reduce((a, q) => { const w_ = Math.hypot(q.x - f.x, q.y - f.y) + Math.random() * 260; return w_ < a[0] ? [w_, q] : a; }, [1e9, l[0]])[1]; f.zielNr = g.nr; return g; }
  return l.reduce((a, q) => Math.hypot(q.x - f.x, q.y - f.y) < Math.hypot(a.x - f.x, a.y - f.y) ? q : a);
}
function zielVon(f) {                                   // Spaeher: wer dem Fadenkreuz am naechsten ist
  if (!ffa) return F[1 - f.nr]; const l = andere(f).filter(q => !fort(q)); if (!l.length) return F.find(q => q !== f);
  return l.reduce((a, q) => Math.hypot(q.x - f.zx, q.y - 50 - f.zy) < Math.hypot(a.x - f.zx, a.y - 50 - f.zy) ? q : a);
}
function tod(f, von, text) {                            // zu zweit: Runde vorbei. Alle gegen alle: raus, bis nur noch einer steht
  if (!ffa) return ende(von, text); if (phase !== 'kampf' || f.tot) return;
  f.tot = true; f.hp = 0; const rest = F.filter(q => !q.tot); if (rest.length <= 1) ende((rest[0] || f).nr, text);
}
function rausPruefen() { if (rausZeit > 0) rausZeit--; for (const f of F) if (f.hp <= 0 && !f.gemeldet) { f.gemeldet = true; f.tot = true; rausText = f.nr === lokalNr() ? 'Du bist raus!' : namen(f.nr) + ' ist raus!'; rausZeit = 110; hud(); }
  if (N.rolle !== 'g' && phase === 'kampf') { const l = F.filter(f => !f.tot); if (l.length <= 1) ende((l[0] || F[0]).nr, 'K.o.!'); } }
// ---------- Einstellungen ----------
const REGLER = [
  ['sprung', 'Sprunghöhe', 1, 3.2, .1, 1.7, v => v.toFixed(1) + ' Körpergrössen'],
  ['tempo', 'Lauftempo', 1, 5, .1, 3.5, v => v.toFixed(1)],
  ['wucht', 'Wucht der Treffer', .5, 2.5, .1, 1.2, v => v.toFixed(1)],
  ['zoom', 'Herauszoomen bei Abstand', 0, 2, .1, 1, v => Math.round(v * 100) + ' %'],
  ['nah', 'Kamera im Nahkampf', 330, 520, 10, 432, v => v < 400 ? 'nah' : v < 460 ? 'mittel' : 'weit']
];
const E = { gegner: 'cpu', ton: true };
for (const r of REGLER) E[r[0]] = r[5];
try { Object.assign(E, JSON.parse(localStorage.getItem('own2d') || '{}')); } catch (e) {}
E.gegner = 'cpu';
if (E.stand !== 5) { E.tempo = 3.5; E.stand = 5; }       // neues Lauftempo auch fuer alte gespeicherte Einstellungen
const merke = () => { try { localStorage.setItem('own2d', JSON.stringify(E)); } catch (e) {} };
// ---------- Ton ----------
let ac = null;
function ton(art) {
  melde([art]);
  if (!E.ton) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    const ART = { wusch: ['sawtooth', 200, 1600, .25, .04], sieg0: ['square', 523, 523, .12, .05], sieg1: ['square', 659, 659, .12, .05], sieg2: ['square', 784, 784, .12, .05], sieg3: ['square', 1047, 1047, .55, .06], holo: ['sawtooth', 48, 620, 1.2, .05], holoda: ['sine', 130, 34, .9, .22], holoweg: ['sawtooth', 700, 40, .7, .05], beat: ['sine', 150, 42, .17, .12], hand: ['triangle', 420, 880, .16, .05], bass: ['sine', 120, 36, .5, .26], drop: ['sine', 105, 26, 1.3, .32], scratch: ['sawtooth', 260, 1150, .13, .06], spray: ['sawtooth', 6200, 3900, .2, .028], rauch: ['triangle', 520, 90, .22, .06], klingel: ['sine', 2350, 2300, .55, .1], freilauf: ['square', 1500, 900, .07, .035], anzug: ['sine', 180, 900, .8, .11], kasse: ['square', 1180, 1760, .16, .06], schein: ['triangle', 900, 420, .05, .05], muenzen: ['square', 2100, 2900, .09, .05], sturm: ['sawtooth', 110, 420, .5, .06], spruch: ['sawtooth', 340, 130, .34, .13], koffer: ['triangle', 210, 60, .2, .18], krebse: ['sine', 210, 1260, 1.1, .11], zeichen: ['sine', 1320, 1980, .8, .07], zwick: ['square', 1500, 700, .04, .035], abschuetteln: ['triangle', 900, 300, .14, .08], sprung: ['square', 260, 520, .12, .04], schlag: ['triangle', 420, 160, .09, .08], treffer: ['square', 190, 50, .14, .11], wucht: ['sawtooth', 240, 34, .3, .13], block: ['square', 620, 480, .06, .05], dumpf: ['triangle', 170, 55, .16, .16], klappe: ['square', 1900, 260, .07, .11], blitz: ['triangle', 3200, 700, .16, .1], surf: ['triangle', 260, 900, .3, .07], meter: ['square', 900, 1500, .07, .05], glocke: ['sine', 660, 640, .9, .16], wirbel: ['triangle', 300, 760, .34, .09], knall: ['sawtooth', 1100, 36, .42, .2], laden: ['square', 520, 260, .08, .06], wandel: ['sawtooth', 90, 1500, .6, .06], ruf: ['square', 420, 640, .16, .06], sprint: ['sawtooth', 120, 420, .28, .07], ulti: ['sawtooth', 180, 620, .45, .08], rollen: ['triangle', 240, 900, .3, .12], hoch: ['square', 320, 1400, .22, .07], knuell: ['sawtooth', 1700, 500, .09, .05], plan: ['triangle', 1300, 620, .12, .05], griff: ['square', 300, 200, .07, .07], schuss: ['square', 150, 60, .1, .1], wurf: ['triangle', 700, 300, .08, .06], puder: ['square', 340, 120, .07, .06], schild: ['sine', 420, 1040, .35, .08], fall: ['sine', 900, 90, 1.3, .1], ko: ['triangle', 330, 82, .7, .14] };
    if (!Object.hasOwn(ART, art)) return; const [typ, f0, f1, d, v] = ART[art];
    o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
const wahl = { f: [0, 1, 2, 3], dran: 0, fertig: [false, false, false, false] };
const N = { qs: [], tick: 0, lobby: null, raum: null, rolle: null, gegen: null, name: '', fname: '', z: { s: 0, h: 0, x: 0, c: 0, n: 0, a: 0, u: 0 }, fern: {}, ev: [], evNr: 0, evAlt: -1, nr: 0, weg: 0, sl: [], ich: 0, pc: true, na: [], fernM: [], eAltM: [], wegM: {} };
try { N.name = (localStorage.getItem('own2d-name') || '').slice(0, 12); } catch (e) {}
// ---------- Eingabe ----------
const taste = [{}, {}, {}, {}], kante = [{}, {}, {}, {}];
const KB = { KeyA: [0, 'l'], KeyD: [0, 'r'], KeyW: [0, 's'], Space: [0, 's'], KeyS: [0, 'b'], KeyF: [0, 'h'], KeyG: [0, 'x'], KeyE: [0, 'c'], KeyR: [0, 'u'], KeyO: [1, 'u'], ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowUp: [1, 's'], ArrowDown: [1, 'b'], KeyK: [1, 'h'], KeyL: [1, 'x'], KeyI: [1, 'c'] };
function druck(p, k, an) { if (an && !taste[p][k]) { kante[p][k] = 9; if (p === 0 && k in N.z) N.z[k]++; } taste[p][k] = an; }
addEventListener('keydown', e => {
  if (e.code === 'Escape' && szene === 'kampf') { panel($('panel').hidden); return; }
  if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
  if (szene === 'wahl' && $('panel').hidden && !e.repeat && wahlTaste(e)) return;
  const k = KB[e.code]; if (!k || !$('panel').hidden || szene !== 'kampf' || phase === 'schluss') return;
  e.preventDefault(); if (e.repeat) return;
  druck(E.gegner === 'zwei' ? k[0] : 0, k[1], true);   // allein: Pfeiltasten steuern auch Spieler 1
});
addEventListener('keyup', e => { const k = KB[e.code]; if (k) { taste[k[0]][k[1]] = false; if (E.gegner !== 'zwei') taste[0][k[1]] = false; } });
addEventListener('blur', () => { taste[0] = {}; if (!N.rolle) taste[1] = {}; });
const TT = { tl: 'l', tr: 'r', ts: 's', th: 'h', tx: 'x', tb: 'b', tc: 'c', tu: 'u', hl: 'h', hr: 'x' }, finger = new Map();
function touchAn() { document.body.classList.add('touch'); groesse(); }
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchAn(); });
function fingerAuf(e) {
  const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.t'), alt = finger.get(e.pointerId), neu = b ? b.id : null;
  if (alt === neu) return;
  if (alt) { druck(0, TT[alt], false); $(alt).classList.remove('an'); }
  if (neu) { druck(0, TT[neu], true); $(neu).classList.add('an'); }
  finger.set(e.pointerId, neu);
}
$('tasten').addEventListener('pointerdown', e => { e.preventDefault(); try { e.target.releasePointerCapture(e.pointerId); } catch (x) {} finger.set(e.pointerId, null); fingerAuf(e); });
addEventListener('pointermove', e => { if (finger.has(e.pointerId)) fingerAuf(e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const a = finger.get(e.pointerId); if (a) { druck(0, TT[a], false); $(a).classList.remove('an'); } finger.delete(e.pointerId); });
// Steuerkreis zum Zielen: grosser Kreis, kleiner Kreis darin, je weiter gezogen desto schneller
const joy = { id: null, x: 0, y: 0 };
function joyZeig(x, y) { joy.x = x; joy.y = y; $('joyk').style.transform = 'translate(' + (x * 46).toFixed(1) + 'px,' + (y * 46).toFixed(1) + 'px)'; }
function joyZug(e) {
  const q = $('joy').getBoundingClientRect(), R = q.width / 2 * .72; let x = (e.clientX - q.left - q.width / 2) / R, y = (e.clientY - q.top - q.height / 2) / R; const l = Math.hypot(x, y);
  if (l > 1) { x /= l; y /= l; } joyZeig(x, y);
}
$('joyfeld').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.pointerType === 'touch') touchAn(); joy.id = e.pointerId; try { $('joyfeld').setPointerCapture(e.pointerId); } catch (x) {} joyZug(e); });
$('joyfeld').addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyZug(e); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('joyfeld').addEventListener(n, e => { if (e.pointerId === joy.id) { joy.id = null; joyZeig(0, 0); } });
// iPhone: Safari zoomt bei schnellem Doppeltippen und mit zwei Fingern, auch wenn die Seite es verbietet. Im Kampf gehoert jede Beruehrung dem Spiel
const FEST = { passive: false }, knopf = e => e.target.closest?.('button:not(.t),input,a');
document.addEventListener('touchstart', e => { if (szene === 'kampf' && $('panel').hidden && !knopf(e) && e.cancelable) e.preventDefault(); }, FEST);
document.addEventListener('touchmove', e => { if ((e.touches.length > 1 || szene === 'kampf' && $('panel').hidden) && e.cancelable) e.preventDefault(); }, FEST);
for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), FEST);
{ const m = document.querySelector('meta[name=viewport]'), w = m?.content; let z = 0;      // doch vergroessert: Ansicht zuruecksetzen
  if (m) window.visualViewport?.addEventListener('resize', () => { if (visualViewport.scale < 1.02 || z) return; z = setTimeout(() => { m.content = w + ',shrink-to-fit=no'; setTimeout(() => { m.content = w; scrollTo(0, 0); z = 0; }, 60); }, 120); }); }
addEventListener('contextmenu', e => { if (e.target.closest('.t,canvas')) e.preventDefault(); });
// ---------- Figuren ----------
const ANIM = { steht: [0, 2, 16], spruehen: [6, 4, 5], geht: [2, 4, 6], schlag: [6, 4, 5], hoch: [10, 1, 9], faellt: [11, 1, 9], weh: [12, 2, 5], aus: [14, 4, 9], block: [18, 1, 9], spezial: [20, 3, 11], schlag2: [6, 4, 5], schlag3: [6, 4, 5], wurf: [6, 4, 5], schuss: [6, 4, 5], luftschuss: [6, 4, 5], haengt: [11, 1, 9], klettert: [10, 1, 9], holo: [18, 1, 9], ulti: [18, 1, 9], ulti2: [18, 1, 9], plan: [12, 1, 9], ruf: [6, 4, 5], sprint: [6, 4, 5], wirbel: [6, 4, 5], blitz: [6, 4, 5], wandel: [0, 1, 9], absprung: [10, 1, 9], turm: [0, 1, 9], rueck: [10, 1, 9], krebse: [18, 1, 9], spruch: [6, 4, 5], anzug: [0, 1, 9], geld: [10, 1, 9] };
// Bildnummern von Cyril (figur-cyril.png)
const NT = {steh0:0,steh1:1,blinzel:2,geh0:3,geh1:4,geh2:5,geh3:6,geh4:7,geh5:8,geh6:9,geh7:10,hocke:11,hoch:12,faellt:13,weh:14,weiss:15,aus0:16,aus1:17,aus2:18,aus3:19,deck:20,flip0:21,flip1:22,wirbel0:23,wirbel1:24,wirbel2:25,wirbel3:26,wirbel4:27,wirbel5:28,flip2:29,flip3:30,ruf0:31,ruf1:32,start:33,renn0:34,renn1:35,renn2:36,renn3:37,renn4:38,renn5:39,renn6:40,renn7:41,bremse:42,block0:43,block1:44,huerde0:45,huerde1:46,huerde2:47,huerde3:48,hang0:49,hang1:50,klett0:51,klett1:52};
// Bildnummern von Enya (figur-enya.png)
const NE = {steh0:0,steh1:1,blinzel:2,nase1a:3,nase1b:4,nase2a:5,nase2b:6,geh0:7,geh1:8,geh2:9,geh3:10,geh4:11,geh5:12,geh6:13,geh7:14,hocke:15,hoch:16,faellt:17,weh:18,weiss:19,aus0:20,aus1:21,aus2:22,aus3:23,deck:24,s1a:25,s1b:26,st1:27,st2:28,klappe0:29,klappe1:30,klappe2:31,klappe3:32,klappe4:33,foto0:34,foto1:35,foto2:36,surf0:37,surf1:38,surf2:39,surf3:40,surf4:41,surf5:42,surf6:43,surf7:44,block0:45,block1:46,renn0:47,renn1:48,renn2:49,renn3:50,renn4:51,renn5:52,renn6:53,renn7:54,bremse:55,hang0:56,hang1:57,klett0:58,klett1:59,ruf0:60,ruf1:61,ruf2:62,ruf3:63};
// Bildnummern von Peer (figur-peer.png)
const NP = {steh0:0,steh1:1,blinzel:2,geh0:3,geh1:4,geh2:5,geh3:6,geh4:7,geh5:8,geh6:9,geh7:10,hocke:11,hoch:12,faellt:13,weh:14,weiss:15,aus0:16,aus1:17,aus2:18,aus3:19,deck:20,block:21,block1:22,koffer0:23,koffer1:24,koffer2:25,koffer3:26,spruch0:27,spruch1:28,verw0:29,verw1:30,pose:31,geld0:32,geld1:33,s1a:34,s1b:35,st1:36,st2:37,renn0:38,renn1:39,renn2:40,renn3:41,renn4:42,renn5:43,renn6:44,renn7:45,bremse:46,hang0:47,hang1:48,klett0:49,klett1:50};
// Bildnummern von Mattia (figur-mattia.png)
const NM = {steh0:0,steh1:1,blinzel:2,geh0:3,geh1:4,geh2:5,geh3:6,geh4:7,geh5:8,geh6:9,geh7:10,hocke:11,hoch:12,faellt:13,weh:14,weiss:15,aus0:16,aus1:17,aus2:18,aus3:19,deck:20,s1a:21,s1b:22,st1:23,st2:24,block0:25,block1:26,kick0:27,kick1:28,kick2:29,kick3:30,kick4:31,kick5:32,kick6:33,kick7:34,schuss1:35,schuss2:36,schuss3:37,renn0:38,renn1:39,renn2:40,renn3:41,renn4:42,renn5:43,renn6:44,renn7:45,bremse:46,hang0:47,hang1:48,klett0:49,klett1:50,zeichnet:51,rolle0:52,rolle1:53};   // Mattia (figur-mattia.png)
const NR = {steh0:0,steh1:1,blinzel:2,geh0:3,geh1:4,geh2:5,geh3:6,geh4:7,geh5:8,geh6:9,geh7:10,hocke:11,hoch:12,faellt:13,salto0:14,salto1:15,salto2:16,salto3:17,salto4:18,salto5:19,salto6:20,salto7:21,weh:22,weiss:23,aus0:24,aus1:25,aus2:26,aus3:27,deck:28,s1a:29,s1b:30,s2a:31,s2b:32,s3a:33,s3b:34,w1:35,w2:36,w3:37,tafel0:38,tafel1:39,tafel2:40,schild:41,tafelL0:42,tafelL1:43,tafelL2:44,renn0:45,renn1:46,renn2:47,renn3:48,renn4:49,renn5:50,renn6:51,renn7:52,bremse:53,hang0:54,hang1:55,klett0:56,klett1:57};
// Bildnummern von Nanes (figur-nanes.png)
const NN = {steh0:0,steh1:1,blinzel:2,geh0:3,geh1:4,geh2:5,geh3:6,geh4:7,geh5:8,geh6:9,geh7:10,hocke:11,hoch:12,faellt:13,weh:14,weiss:15,aus0:16,aus1:17,aus2:18,aus3:19,deck:20,block0:21,block1:22,s1a:23,s1b:24,st1:25,st2:26,renn0:27,renn1:28,renn2:29,renn3:30,renn4:31,renn5:32,renn6:33,renn7:34,bremse:35,hang0:36,hang1:37,klett0:38,klett1:39,spray0:40,spray1:41,wurf0:42,wurf1:43,wurf2:44,dj0:45,dj1:46,dj2:47,dj3:48,djt0:49,djt1:50,sprg0:51,sprg1:52,sprg2:53,sprg3:54,sprg4:55,sprg5:56,sprg6:57,sprg7:58,hol0:59,hol1:60,mix0:61,mix1:62};
// Treffer: s Schaden, k Rueckstoss, vy Hub, d Dauer der Benommenheit, st Zeitstopp, w Wackeln
const ARTEN = {
  kugel: { s: 23.75, k: 1.5, vy: -3.4, d: 34, st: 14, w: 8, gross: true },
  wirbel: { s: 16.5, k: 2.8, vy: -3.4, d: 28, st: 7, w: 5, gross: true }, wort: { s: 6, k: 1.7, vy: -1.4, d: 17, st: 3, w: 2 }, sprint: { s: 13.5, k: 3, vy: -3.6, d: 26, st: 7, w: 5, gross: true }, meter: { s: 5, k: 2, vy: -1.4, d: 15, st: 4, w: 2 }, schlag: { s: 7, k: 2.4, vy: -1.8, d: 18, st: 5, w: 3 }, spezial: { s: 15, k: 4, vy: -4.2, d: 34, st: 9, w: 7, gross: true },
  faust1: { s: 5, k: .7, vy: 0, d: 20, st: 4, w: 2 }, faust2: { s: 5, k: .7, vy: 0, d: 20, st: 4, w: 2 }, faust3: { s: 10, k: 2.9, vy: -4.6, d: 28, st: 8, w: 5, gross: true },
  kreide: { s: 3, k: .5, vy: 0, d: 9, st: 1, w: 1 },
  klappe: { s: 7.2, k: .8, vy: 0, d: 24, st: 5, w: 3 }, klappe2: { s: 8.8, k: 3, vy: -3, d: 26, st: 8, w: 5, gross: true }, blitz: { s: 9.2, k: .3, vy: 0, d: 117, st: 3, w: 2 },      // blitz: wenig Schaden, lange geblendet
  sturm: { s: 4, k: 2.4, vy: -4.6, d: 20, st: 4, w: 3 }, koffer: { s: 11.5, k: 2.7, vy: -2.4, d: 24, st: 7, w: 4 }, spruch: { s: 6.5, k: 1.2, vy: 0, d: 26, st: 3, w: 2 },
  joint: { s: 3, k: .6, vy: 0, d: 10, st: 1, w: 1 },
  spray: { s: 5.2, k: .7, vy: 0, d: 14, st: 2, w: 1 },
  bass: { s: 9.46, k: 1.1, vy: -3, d: 22, st: 3, w: 3 }, drop: { s: 22, k: 2.2, vy: -5.2, d: 32, st: 8, w: 9, gross: true },
  ball: { s: 8, k: 2.2, vy: -2.4, d: 20, st: 4, w: 3 }, kick: { s: 7, k: 2.4, vy: -3, d: 22, st: 6, w: 4, gross: true },
  ulti: { s: 27, k: 2.2, vy: -6.5, d: 40, st: 10, w: 9, gross: true }
};
// Schlagserie: von/bis = Trefferfenster, ab = ab hier geht der naechste Schlag, reich = Reichweite
const FAUST = {
  schlag: { von: 5, bis: 10, ab: 11, ende: 18, reich: 46, art: 'faust1', dann: 'schlag2' },
  schlag2: { von: 4, bis: 9, ab: 10, ende: 17, reich: 50, art: 'faust2', dann: 'schlag3' },
  schlag3: { von: 7, bis: 13, ab: 99, ende: 30, reich: 38, art: 'faust3' }
};
// Enyas Filmklappe: Doppelschlag, einmal von jeder Seite, der zweite ist staerker
const KLAPPE = {
  schlag: { von: 8, bis: 12, ab: 13, ende: 24, reich: 62, art: 'klappe', dann: 'schlag2' },
  schlag2: { von: 7, bis: 12, ab: 99, ende: 27, reich: 66, art: 'klappe2' }
};
const serie = f => f.k.faust ? FAUST[f.z] : f.k.klappe ? KLAPPE[f.z] : undefined;
const SCHILD = 210, SCHILDPAUSE = 900, SALTO = 26;
let kreiden = [], teile = [], krebse = [], krebsNr = 0, dunkel = 0;
function figur(nr, x, dir) { return { nr, k: K[wahl.f[nr]], x, y: BODEN, vx: 0, vy: 0, dir, hp: 100, z: 'steht', t: 0, luft: false, spr: 0, traf: false, warte: 0, weg: false, gr: 1, coyote: 0, schild: 0, slade: 0, salto: 0, land: 0, lauf: 0, stoss: 0, brems: 0, antritt: 0, griff: 0, seite: 0, unv: 0, ruhe: 0, fpause: 0, ulti: ULTI, regen: 0, frei: 0, belei: 0, blase: 0, sp: 0, farbe: 5, tank: TANK, klebt: 0, holo: 0, ha: [0, 0], hg: [[], [], []], hs: 0, geld: 0, salve: 0, gh: 84, gw: 0, durch: 0, bt: 99, bAlt: false, sy: 488, spaeh: 0, zx: 576, zy: 400, sch: 0, kt: 99, kx: 0, ky: 0, sx: 0, rx: 0, kette: false, ki: { t: 0, tu: '' } }; }
let szene = 'titel', F, punkte = [0, 0], phase = 'laden', ph = 0, stopp = 0, wackel = 0, fx = [], zeit = 0;
const HANG = 80, TIEF = 110;                       // Haengen: Fuesse 80 unter der Bruecke, ab 110 ist man abgestuerzt
const G = .5, FALL = 1.35, SCHNELLFALL = 11;       // hoch .5, hinunter schneller, mit Taste nach unten ganz schnell
const kann = f => f.z === 'steht' || f.z === 'geht' || f.z === 'luft' || f.z === 'block';
const aufBruecke = x => x > RL && x < RR;
function zustand(f, z) { if (f.z !== z) { f.z = z; f.t = 0; } }
function effekt(art, x, y, dir = 1, t = 0) {
  if (art === 'splitter') for (let i = 0; i < 6; i++) teile.push({ x: x + Math.random() * 10 - 5, y: y + Math.random() * 40 - 20, vx: dir * (1 + Math.random() * 3), vy: -1 - Math.random() * 3, g: .16, k: Math.floor(Math.random() * 24), t: 0, d: 34 + Math.random() * 16 });
  else if (art === 'tritt') for (let i = 0; i < 6; i++) teile.push({ x: x + Math.random() * 8 - 4, y: y - Math.random() * 3, vx: -dir * (.6 + Math.random() * 1.8), vy: -Math.random() * 1.3, g: .04, f: 3, gr: 2 + Math.floor(Math.random() * 3), t: 0, d: 12 + Math.random() * 10 });
  else if (art === 'gischt') for (let i = 0; i < 12; i++) teile.push({ x: x + Math.random() * 40 - 20, y: y - Math.random() * 8, vx: Math.random() * 3 - 1.5 - dir * .8, vy: -Math.random() * 2.6, g: .16, f: 4 + i % 3, gr: 1 + Math.floor(Math.random() * 3), t: 0, d: 16 + Math.random() * 14 });
  else if (art === 'sterne') for (let i = 0; i < 3; i++) teile.push({ x, y, x0: x, y0: y, phi: i * 2.1, vx: 0, vy: 0, g: 0, t: 0, d: 117 });
  else if (art === 'funkeln') for (let i = 0; i < 9; i++) teile.push({ x: x + Math.random() * 12 - 6, y: y + Math.random() * 10 - 5, vx: Math.random() * 3 - 1.5, vy: -Math.random() * 2.2, g: .05, f: 7 + i % 3, gr: 1 + (i & 1), t: 0, d: 14 + Math.random() * 16 });
  else if (art === 'policen') for (let i = 0; i < 6; i++) teile.push({ x: x + Math.random() * 16 - 8, y: y + Math.random() * 20 - 14, vx: dir * (.4 + Math.random() * 2.6), vy: -1.6 - Math.random() * 2.6, g: .09, pap: Math.floor(Math.random() * 4), t: 0, d: 46 + Math.random() * 26 });
  else if (art === 'nebel') teile.push({ x, y, vx: dir * .5, vy: .1, g: 0, nb: Math.abs(t) % 6, di: dir, t: 0, d: 14 });      // Rest vom Spruehnebel
  else if (art === 'bass') for (let i = 0; i < 3; i++) teile.push({ x, y, vx: dir * 2.4, vy: 0, g: 0, ba: i, di: dir, t: -i * 3, d: 17 });      // Schallwellen vom DJ-Set
  else if (art === 'klecks') for (let i = 0; i < 16; i++) teile.push({ x: x + Math.random() * 14 - 7, y: y + Math.random() * 26 - 13, vx: dir * Math.random() * 2.6 - dir * .5, vy: -Math.random() * 2.4, g: .13, f: 10 + Math.abs(t) % 6, gr: 1 + Math.floor(Math.random() * 3), t: 0, d: 18 + Math.random() * 18 });      // Farbspritzer
  else if (art === 'puder') for (let i = 0; i < 11; i++) teile.push({ x, y, vx: -dir * Math.random() * 2.2 + dir * .6, vy: Math.random() * 2.4 - 1.5, g: .05, f: t % 3, gr: 1 + Math.floor(Math.random() * 3), t: 0, d: 14 + Math.random() * 16 });
  else if (art === 'rauch') { const n = Math.max(1, Math.min(3, Math.round(t / 100))); fx.push({ a: FX['rauch' + n], x, y, dir, t: 0, vx: (t - n * 100) / 10 }); }      // t = Sprung mal 100 plus Tempo mal 10
  else fx.push({ a: FX[art], x, y, dir, t });
  melde([art, Math.round(x), Math.round(y), dir, t]); }
function runde() {
  const vor = F; rausZeit = 0; F = ffa ? START4[ANZ].map((x, i) => figur(i, x, x < 576 ? 1 : -1)) : [figur(0, 470, 1), figur(1, 682, -1)];
  if (!ffa && vor && szene === 'kampf' && punkte[0] + punkte[1] > 0) F.forEach((f, i) => { if (vor[i].k === f.k) f.ulti = vor[i].ulti; });   // Ladung bleibt ueber die Runden
  fx = []; kreiden = []; teile = []; krebse = []; phase = szene === 'kampf' ? 'start' : 'menue'; ph = 0; stopp = 0; hud();
}
function neuerKampf() { punkte = [0, 0, 0, 0]; runde(); }
function computer(f, g) {
  const o = { l: 0, r: 0, s: 0, h: 0, x: 0, b: 0, c: 0 }, d = g.x - f.x, ab = Math.abs(d), k = f.ki, nah = f.k.nah || 84;
  if (ffa && !f.luft && kann(f)) { const q = F.find(q => q !== f && q.z === 'turm'); if (q && Math.abs(q.zx - f.x) < 55 && Math.random() < .07) { o.s = 1; o[f.x < RL + 120 || q.zx > f.x && f.x > RL + 120 && Math.random() < .3 ? 'r' : f.x > RR - 120 ? 'l' : q.zx > f.x ? 'l' : 'r'] = 1; return o; } }
  if ((f.k.faust || f.k.klappe) && f.z.startsWith('schlag')) { o.h = f.traf && Math.random() < .12; return o; }
  if (f.z === 'haengt') { if (f.t > 16 && Math.random() < .09) { if (Math.random() < .3) o.s = 1; else o[f.seite < 0 ? 'r' : 'l'] = 1; } return o; }
  if (f.luft && !aufBruecke(f.x)) { o[f.x < 576 ? 'r' : 'l'] = 1; if (f.vy > 1.5 && f.spr < spruenge(f) && f.y > BODEN - 30) o.s = 1; return o; }
  if (krebse.some(q => q.an === f.nr) && kann(f) && (!f.luft ? Math.random() < .035 : f.spr < 2 && f.vy > -2 && Math.random() < .2)) { o.s = 1; return o; }      // Krebse abschuetteln: Doppelsprung
  if (f.z === 'spruehen') { o.halten = d * f.dir > 0 && ab < 128 && !g.weg && !(g.schild > 0) && Math.abs(g.y - f.y) < 60 && !(g.z === 'block' && Math.random() < .04); if (ab > 98) o[d > 0 ? 'r' : 'l'] = 1; else if (ab < 74) o[d > 0 ? 'l' : 'r'] = 1; if (f.x < RL + 30) o.l = 0; if (f.x > RR - 30) o.r = 0; return o; }
  if (g.z === 'spruehen' && g.t > 24 && ab < 130 && !f.luft && k.t > 4 && /^(warten|block)$/.test(k.tu) && Math.random() < .1) { k.tu = ab < nah ? 'schlag' : Math.random() < .5 ? 'vor' : 'zurueck'; k.t = 14; }
  { const v = wellenZeit(f); if (v !== null && v < 15 && kann(f)) { if (!f.luft && v < 13 && Math.random() < .05) { o.s = 1; return o; } } }      // ueber die Schallwelle springen
  if (f.holo > 0 && kann(f) && lebt(g)) {                // der Riese: Hand ueber dem Gegner, Nanes selbst haelt Abstand
    const s_ = g.x < 576 ? 0 : 1; if (f.holo > FINALE && !g.luft) { if (!f.ha[s_] && Math.random() < .07) o[s_ ? 'x' : 'h'] = 1; else if (!f.ha[1 - s_] && Math.abs(g.x - 576) < 150 && Math.random() < .03) o[s_ ? 'h' : 'x'] = 1; }
    if (ab < 130) { if (Math.random() < .5 && ab < 80) o.b = 1; else o[d > 0 ? 'l' : 'r'] = 1; if (f.x < RL + 60) { o.l = 0; o.b = 1; } if (f.x > RR - 60) { o.r = 0; o.b = 1; } } return o;
  }
  if (f.z === 'geld') { if (ab < 150) o[d > 0 ? 'l' : 'r'] = 1; else if (ab > 270) o[d > 0 ? 'r' : 'l'] = 1; o.h = Math.random() < .3; o.x = Math.random() < .05; if (g.luft && g.y < f.y) o.s = 1; return o; }
  if (g.z === 'ulti' && g.t > 20 && g.t < 46 && !f.luft && d * g.dir < 0 && Math.random() < .045) { o.s = 1; return o; }      // ueber den Plan springen
  if (f.z === 'turm') {                                  // Computer zielt: nicht ganz genau
    if (--k.t <= 0) { k.t = 18 + Math.random() * 26; k.ex = (Math.random() - .5) * 46; k.ey = (Math.random() - .5) * 60; }
    const tx = g.x + g.vx * 4 + (k.ex || 0), ty = g.y - 50 + (k.ey || 0); if (f.zx < tx - 6) o.r = 1; else if (f.zx > tx + 6) o.l = 1; if (f.zy > ty + 6) o.s = 1; else if (f.zy < ty - 6) o.b = 1;
    if (f.t > 40 && f.kt > 50 && Math.abs(f.zx - g.x) < 16 && Math.abs(f.zy - g.y + 50) < 40 && Math.random() < .09) o.h = 1; return o;
  }
  if (g.z === 'turm') {                                  // dem Laserpunkt ausweichen
    if (--k.t <= 0 || Math.abs(g.zx - f.x) < 50 && Math.random() < .05) { k.t = 14 + Math.random() * 26; const z = Math.random(); k.tu = z < .42 ? 'r' : z < .84 ? 'l' : 'warten'; if (!f.luft && Math.random() < .4) o.s = 1; }
    if (f.x < RL + 70) k.tu = 'r'; if (f.x > RR - 70) k.tu = 'l'; if (k.tu === 'r' || k.tu === 'l') o[k.tu] = 1; return o;
  }
  if (f.k.ulti && f.ulti <= 0 && !f.luft && !g.luft && (f.k.spaeher || f.k.krebs || f.k.geld || f.k.holo || f.y > BODEN - 2 && g.y > BODEN - 2) && !fort(g) && ab > (f.k.holo ? 130 : 50) && ab < (f.k.holo ? 600 : 230) && Math.random() < .03) { o.u = 1; return o; }
  if (!g.weg && !fort(g) && g.z !== 'aus') {              // der andere steht hoeher oder tiefer
    const hin = d > 0 ? 'r' : 'l';
    if (!f.luft && g.y - f.y > 60 && g.y < BODEN + 4) { const p = PLATT.find(q => q.y === f.y && Math.abs(f.x - q.x) < q.b + 7); o[ab > 44 || !p ? hin : f.x > p.x ? 'r' : 'l'] = 1; return o; }
    if (f.y - g.y > 60 && !(f.luft && f.vy > 3 && f.spr >= spruenge(f))) {
      if (ab > 24) o[hin] = 1; if (!f.luft) { if (ab < 110 && Math.random() < .1) o.s = 1; } else if (f.spr < spruenge(f) && f.vy > -3) o.s = 1; return o;
    }
  }
  for (const q of kreiden) if (q.von !== f.nr && !q.tot && !q.gesehen && Math.abs(q.x - f.x) < 130 && (f.x - q.x) * q.vx > 0) { q.gesehen = true; if (Math.random() < .35) { k.tu = 'block'; k.t = 26; } }
  if (f.k.schild && f.slade <= 0 && ab < 100 && /^(schlag|spezial)/.test(g.z) && Math.random() < .05) o.c = 1;
  if (f.k.sprint && f.slade <= 0 && !f.luft && !g.luft && !g.weg && ab > 80 && ab < 200 && Math.random() < .025) o.c = 1;
  if (--k.t <= 0) {
    const z = Math.random(); k.t = 16 + Math.random() * 26;
    k.tu = g.weg ? 'warten' : ab > nah ? ((f.k.wurf || f.k.ball || f.k.sprint || f.k.blitz && ab < 215 || f.k.spruch && ab < 300) && (f.k.sprint ? ab > 340 ? 1 : f.slade : f.warte) <= 0 && ab > 120 && z < .35 ? 'spezial' : z < .8 ? 'vor' : z < .9 ? 'sprung' : 'warten') : z < .4 ? 'schlag' : z < .52 ? (f.k.wurf || f.k.ball || f.k.sprint || f.k.blitz || f.k.spruch ? 'schlag' : 'spezial') : z < .72 ? 'block' : z < .88 ? 'zurueck' : 'warten';
  }
  if (f.schild > 0 && !g.weg && /^(block|zurueck|warten)$/.test(k.tu)) k.tu = ab < nah ? 'schlag' : 'vor';      // unverwundbar: angreifen
  else if (g.schild > 0 && ab < 130 && /^(vor|schlag|warten)$/.test(k.tu)) k.tu = 'zurueck';                     // vor dem Schild zurueckweichen
  const vor = d > 0 ? 'r' : 'l', rueck = d > 0 ? 'l' : 'r';
  if (f.k.spray && f.tank < 70 && ab < 170 && /^(schlag|vor|warten)$/.test(k.tu)) k.tu = f.warte <= 0 && ab > 70 ? 'spezial' : ab < 90 && Math.random() < .4 ? 'block' : 'zurueck';      // Dose fast leer: Abstand halten und schiessen
  if (k.tu === 'vor') o[vor] = 1;
  if (k.tu === 'sprung') { o[vor] = 1; if (!f.luft) { o.s = 1; k.tu = 'vor'; } }
  if (k.tu === 'zurueck') o[rueck] = 1;
  if (k.tu === 'schlag' && ab < nah) { o.h = 1; k.tu = 'warten'; }
  if (k.tu === 'spezial' && (ab < 100 || f.k.wurf || f.k.ball || f.k.sprint || f.k.blitz || f.k.spruch)) { o.x = 1; k.tu = 'warten'; }
  if (k.tu === 'block') o.b = 1;
  if (!f.luft) { if (f.x < RL + 44) o.l = 0; if (f.x > RR - 44) o.r = 0; }
  return o;
}
function eingabe(f, g) {
  if (phase !== 'kampf') return {};
  if (f.tot) return {}; if (istBot(f)) return computer(f, g);
  if (f.nr === 1 && E.gegner === 'still') return {};
  const p = taste[f.nr], q = kante[f.nr];
  return { l: p.l, r: p.r, b: p.b, s: q.s > 0, h: q.h > 0, x: q.x > 0, c: q.c > 0, u: q.u > 0, halt: p.s, q };
}
function treffer(a, b, was, dir = a.dir) {
  if (ffa && phase !== 'kampf') return;
  const q = ARTEN[was], klein = was === 'kreide' || was === 'joint', fern = klein || was === 'bass' || was === 'drop' || was === 'ball' || was === 'wort' || was === 'spruch';
  if (b.schild > 0) {                                  // Kanji-Schild: 3.5 Sekunden unverwundbar, Treffer verkuerzen es nicht
    stopp = klein ? 0 : 4; wackel = 2;
    effekt('splitter', b.x - dir * 58, b.y - 50, -dir); ton('block'); if (!fern) a.vx = -dir * 2.6; return;
  }
  if (fern && b.z === 'sprint' && b.t >= 6 && b.t < SPRINTENDE && dir === -b.dir) { ton('block'); return; }      // Matteo rennt durch Geschosse hindurch
  if (b.geld > 0 && !fern) ton('muenzen');
  if (b.unv > 0) return;                                // kurz geschuetzt nach dem Zupacken
  const kante_ = b.z === 'haengt' || b.z === 'klettert';
  const zu = b.dir === -dir, kugel = was === 'kugel', welle = was === 'bass' || was === 'drop', block = b.z === 'block' && (zu || kugel || welle) && !b.luft;
  const s = q.s * a.k.kraft / b.k.leben / LEBEN * (block ? kugel ? .45 : welle ? .5 : .2 : 1) * (a.belei > 0 ? SCHWACH : 1), k = a.k.kraft / Math.sqrt(b.k.leben) * E.wucht * q.k * (1 + (100 - b.hp) / 110) * (block ? .35 : 1);
  b.hp = Math.max(0, b.hp - s); b.vx = dir * k; b.dir = -dir; b.salto = 0; if (block) b.stoss = 9;
  if (kante_) { b.vy = Math.min(-7, q.vy); b.vx = dir * Math.max(2, Math.min(3, k)); b.griff = 14; b.seite = 0; b.spr = 1; b.luft = true; }
  if (!block) { if (q.vy && !kante_) { b.vy = q.vy * (q.gross ? Math.sqrt(E.wucht) : 1); b.luft = true; } zustand(b, 'weh'); b.t = 0; b.dauer = q.d; }
  stopp = q.st; wackel = Math.max(wackel, q.w);
  if (!klein && was !== 'blitz') effekt(q.gross && !block ? 'wucht' : 'treffer', b.x - dir * (block ? b.k.plan || b.k.glocke ? 38 : b.k.velo ? 46 : b.k.rucksack ? 26 : b.k.dj ? 32 : 8 : 8), b.y - (was === 'faust3' ? 66 : 48), dir);
  ton(block ? b.k.glocke ? 'glocke' : b.k.velo ? 'klingel' : b.k.rucksack ? 'dumpf' : b.k.dj ? 'scratch' : 'block' : klein || was === 'blitz' ? 'puder' : q.gross ? 'wucht' : 'treffer');
  if (block && b.k.dj) effekt('bass', b.x - dir * 20, b.y - 48, -dir);
  if (was === 'spray') effekt('klecks', b.x - dir * 10, b.y - 58, dir, a.farbe);
  if (was === 'koffer') { effekt('policen', b.x - dir * 14, b.y - 54, dir); ton('koffer'); }
  if (was === 'spruch' && !block) b.belei = BELEIDIGT;
  if (b.hp <= 0 && phase === 'kampf') { zustand(b, 'aus'); b.vy = -4.5; b.vx = dir * 3; b.luft = true; tod(b, a.nr, 'K.o.!'); ton('ko'); }
  hud();
}
function ende(sieger, text) { if (phase !== 'kampf') return; punkte[sieger]++; phase = 'ende'; ph = 0; ansage = text; hud(); }
let ansage = '';
function rauchBild(e) {                                // feine Rauchfaeden hinter Nanes. Laeuft er im Sprung, liegen sie schraeg auf seiner Bahn
  const a = e.a, i = Math.min(a.n - 1, e.t >> 1), sx = i % a.sp * a.w, sy = (Math.floor(i / a.sp) + a.z0) * a.h, vx = e.vx * e.dir;
  w.save(); w.translate(Math.round(e.x), Math.round(e.y)); w.scale(e.dir, 1);
  if (Math.abs(vx) < .3) w.drawImage(B.rauch, sx, sy, a.w, a.h, -a.px, -a.py, a.w, a.h);
  else for (let y = 0; y < a.h; y += 2) { const h = Math.max(0, a.h - y - a.u), z = (a.v - Math.sqrt(Math.max(0, a.v * a.v - 2 * G * h))) / G; w.drawImage(B.rauch, sx, sy + y, a.w, 2, -a.px + Math.round(vx * z), -a.py + y, a.w, 2); }
  w.restore();
}
function jointRauch() {                               // feiner Rauchfaden: bleibt in der Luft stehen, steigt leicht und kraeuselt sich
  for (const q of kreiden) if (q.c === 16 && q.rx !== q.x) { q.rx = q.x; const d = Math.sign(q.vx); for (let i = 0; i < 6; i++) teile.push({ x: q.x + d * 11 - q.vx * i / 6, y: q.y - 4, x0: q.x - q.vx * i / 6, vx: q.vx * .03, vy: -.16, g: -.004, fd: i & 1, t: 0, d: 46 + Math.random() * 16 }); }
}
function teileSchritt() { jointRauch(); teile = teile.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .96; return ++p.t < p.d; }); }
function ballSchritt(q) {                             // springt auf der Bruecke auf und prallt nach dem Treffer ab
  q.vy += .2; q.x += q.vx; q.y += q.vy; q.t++;
  if (q.y > BODEN - 7 && q.y - q.vy <= BODEN && aufBruecke(q.x)) { q.y = BODEN - 7; q.vy = -Math.abs(q.vy) * .62; }
  if (q.x < X0 - 20 || q.x > X1 + 20 || q.y > H + 60 || q.t > 200) return false;
  if (q.tot) return --q.tot > 0;
  const dir = Math.sign(q.vx);
  for (const g of andere(F[q.von])) {
    const weit = g.schild > 0 ? 62 : g.z === 'block' && g.dir === -dir ? g.k.velo ? 58 : g.k.plan || g.k.glocke ? 44 : 28 : 19;
    if (Math.abs(q.x - g.x) > weit || q.y < g.y - 102 || q.y > g.y + 4) continue;
    treffer(F[q.von], g, 'ball', dir); q.vx *= -.35; q.vy = -3.4; q.tot = 44; q.c = 4; return true;
  }
  return true;
}
function geldFlug(q) {                                 // Schein (c 10 bis 15) oder Muenze (c 9)
  const schein = q.c > 9; q.t++; if (schein) q.vy += Math.sin(q.t * .3 + q.c) * .05; else q.vy += .07; q.x += q.vx; q.y += q.vy;
  if (q.t > GELDWEIT) { effekt('funkeln', Math.round(q.x), Math.round(q.y)); return false; }
  if (q.x < X0 - 20 || q.x > X1 + 20 || q.y > H + 20) return false;
  if (q.y > BODEN - 3 && aufBruecke(q.x)) { effekt('funkeln', Math.round(q.x), BODEN - 4); return false; }
  const dir = Math.sign(q.vx) || 1;
  for (const g of andere(F[q.von])) {
    const schild = g.schild > 0, block = g.z === 'block' && g.dir === -dir && !g.luft;
    if (Math.abs(q.x - g.x) > (schild ? 58 : block ? 30 : 17) || q.y < g.y - 98 || q.y > g.y + 4 || g.unv > 0 || g.z === 'plan' || fort(g)) continue;
    effekt('funkeln', Math.round(q.x), Math.round(q.y)); if (schild) return false;
    if (block) g.stoss = 6; else g.vx += dir * (schein ? .5 : .9); zwicken(q, g, (schein ? SCHEIN : MUENZE) * (block ? .2 : 1), schein ? 'schein' : 'muenzen'); return false;
  }
  return true;
}
function geldSchritt(f, g, o) {                       // schweben, zielen, schiessen. Schlag = Scheine, Spezial = Muenzen
  const fe = fernVon(f), jx = f === flieger() ? joy.x : fe ? (fe.zx || 0) / 100 : 0, jy = f === flieger() ? joy.y : fe ? (fe.zy || 0) / 100 : 0, kreis = Math.hypot(jx, jy) > .12;      // Steuerkreis: je weiter gezogen, desto schneller
  const x = kreis ? jx * 1.2 : (o.r ? 1 : 0) - (o.l ? 1 : 0), hoch = !kreis && (o.halt === undefined ? o.s : o.halt || o.s); if (kreis) f.gh -= jy * 4.6;
  f.vx += (x * E.tempo * 1.35 - f.vx) * .15; f.x = Math.max(RL + 6, Math.min(RR - 6, f.x + f.vx)); f.gh = Math.max(46, Math.min(170, f.gh + (hoch ? 3 : 0) - (o.b && !kreis ? 3 : 0)));
  f.y += (BODEN - f.gh + Math.sin(zeit * .08) * 4 - f.y) * .13; f.vy = 0; f.luft = true; f.spr = 1; f.salto = 0; f.dir = g.x > f.x ? 1 : -1;
  const px = f.x + f.dir * 34, py = f.y - 60, w0 = Math.atan2(g.y - 48 + (g.luft ? g.vy * 4 : 0) - py, (g.x - px) * f.dir || 1), schuss = (w_, v, c) => kreiden.push({ x: px, y: py, vx: Math.cos(w_) * v * f.dir, vy: Math.sin(w_) * v, c, von: f.nr, t: 0 });
  if ((o.h || !istBot(f) && taste[f.nr]?.h) && f.fpause <= 0) { f.fpause = SCHEINPAUSE; if (o.q) o.q.h = 0; schuss(Math.max(-1.2, Math.min(1.2, w0)) + (Math.random() - .5) * .16, 8.4, 10 + Math.floor(Math.random() * 6)); ton('schein'); }      // immer nur ein Schein, dann Abstand
  if (o.x && f.gw <= 0) { f.gw = 75; if (o.q) o.q.x = 0; for (let i = -2; i < 3; i++) schuss(Math.max(-1, Math.min(1, w0)) + i * .17, 7 + Math.random(), 9); ton('kasse'); }
  if (f.gw > 0) f.gw--;
  if (f.t % 34 === 5) { for (const q of andere(f)) if (Math.abs(q.x - f.x) < 38 && q.y > f.y + 8 && !(q.unv > 0) && q.z !== 'plan' && !fort(q)) { treffer(f, q, 'sturm', q.x >= f.x ? 1 : -1); } if (f.t % 68 === 5) ton('sturm'); }
}
function schallSchritt(q) {                            // Schallwelle der Beleidigung: fliegt gerade, trifft jeden einmal
  q.x += q.vx; q.t++; if (q.t > 42 || q.x < X0 || q.x > X1) return false; const dir = Math.sign(q.vx);
  for (const g of andere(F[q.von])) {
    if (q.getr.includes(g.nr) || Math.abs(q.x - g.x) > (g.schild > 0 ? 60 : 24) || Math.abs(g.y - q.y - 56) > 62 || g.unv > 0 || g.z === 'plan' || fort(g)) continue;
    q.getr.push(g.nr); const halt = g.schild > 0 || g.z === 'block' && g.dir === -dir && !g.luft; treffer(F[q.von], g, 'spruch', dir); if (halt) return false;
  }
  return true;
}
function kreideSchritt() {
  kreiden = kreiden.filter(q => {
    if (q.c === 3 || q.c === 4) return ballSchritt(q);
    if (q.c === 8) return schallSchritt(q); if (q.c >= 9 && q.c < 16) return geldFlug(q);
    const joint = q.c === 16, wort = q.c >= 5 && !joint; q.x += q.vx; q.y += wort ? Math.sin(q.t * .22) * .5 : .1; q.t++; const dir = Math.sign(q.vx);
    if (q.t > 190 || q.x < X0 - 10 || q.x > X1 + 10) return false;
    for (const g of andere(F[q.von])) {
      const weit = (g.schild > 0 ? 60 : g.z === 'block' && g.dir === -dir ? g.k.velo ? 58 : g.k.plan || g.k.glocke ? 42 : 34 : 15) + (wort ? 12 : 0);
      if (Math.abs(q.x - g.x) > weit || q.y < g.y - 96 || q.y > g.y + 2) continue;
      effekt('puder', Math.round(q.x), Math.round(q.y), dir, joint ? 0 : q.c % 3); treffer(F[q.von], g, joint ? 'joint' : wort ? 'wort' : 'kreide', dir); return false;
    }
    return true;
  });
}
// Krebse: z 0 faellt vom Himmel, 1 krabbelt, 2 klammert an Figur 'an' (pl = Stelle am Koerper)
const krebsZiel = (f, von) => f && f.nr !== von && lebt(f) && !fort(f) && f.z !== 'plan' && !(f.unv > 0);
function zwicken(q, g, s, laut = 'zwick') {
  const a = F[q.von]; g.hp = Math.max(0, g.hp - s * a.k.kraft / g.k.leben / LEBEN * (a.belei > 0 ? SCHWACH : 1)); ton(laut);
  if (g.hp <= 0 && phase === 'kampf') { zustand(g, 'aus'); g.vy = -4; g.vx = -g.dir * 2; g.luft = true; g.salto = 0; tod(g, q.von, 'K.o.!'); ton('ko'); }
  hud();
}
// ---------- Nanes' Ulti: der Riese ----------
const handMitte = s => s ? 775 : 377;                    // Mitte der linken und der rechten Brueckenhaelfte
function wellenFronten(f) {                             // alle Schallwellen, die gerade laufen: x, Richtung, Nummer der Hand (2 = Finale)
  const l = []; if (!(f.holo > 0)) return l;
  for (const s of [0, 1]) { const n = (f.ha[s] - WARNT) * WELLE; if (n >= 0 && n <= 205) l.push([handMitte(s) - n, -1, s, n], [handMitte(s) + n, 1, s, n]); }
  const n = (FINT - f.holo) * FWELLE; if (n >= 0 && n <= 410) l.push([576 - n, -1, 2, n], [576 + n, 1, 2, n]); return l;
}
function wellenZeit(f) {                                // Schritte, bis die naechste fremde Welle bei f ankommt, sonst null
  let m = null; for (const e of andere(f)) { if (!(e.holo > 0)) continue; const nimm = t => { if (t >= 0 && (m === null || t < m)) m = t; };
    for (const s of [0, 1]) if (e.ha[s] > 0 && (s ? f.x >= 570 : f.x <= 582)) nimm(WARNT - e.ha[s] + Math.abs(f.x - handMitte(s)) / WELLE); if (e.holo < FINALE) nimm(e.holo - FINT + Math.abs(f.x - 576) / FWELLE); }
  return m;
}
function holoSchritt(f, o) {
  if (phase !== 'kampf' || !lebt(f)) { f.holo = 0; f.ha = [0, 0]; f.hs = 0; return; }
  f.holo--; if (f.hs > 0) f.hs--; if (f.holo % 28 === 0) ton('beat');
  if (f.holo > FINALE && kann(f)) for (const [k, s] of [['h', 0], ['x', 1]]) if (o[k] && !f.ha[s]) { f.ha[s] = 1; f.hs = 26; f.hh = s; f.hg[s] = []; if (o.q) o.q[k] = 0; ton('hand'); }
  o.h = o.x = 0;                                         // Schlag und Joints steuern jetzt die Haende
  if (f.holo === FINALE) { ton('holo'); f.hg[2] = []; f.hs = 60; }
  if (f.holo === FINT) { ton('drop'); wackel = Math.max(wackel, 9); }
  for (const s of [0, 1]) if (f.ha[s]) { if (++f.ha[s] === WARNT) { ton('bass'); ton('scratch'); wackel = Math.max(wackel, 3); } if (f.ha[s] > HANDENDE) f.ha[s] = 0; }
  for (const [x, di, s] of wellenFronten(f)) for (const g of andere(f)) {      // trifft jeden, der im Moment der Welle steht, auf der Bruecke und auf den Plattformen
    if (g.luft || g.seite || g.unv > 0 || g.z === 'plan' || fort(g) || f.hg[s].includes(g.nr) || Math.abs(g.x - x) > (s === 2 ? 12 : 9)) continue;
    f.hg[s].push(g.nr); treffer(f, g, s === 2 ? 'drop' : 'bass', s === 2 ? di : g.x < 576 ? 1 : -1);
  }
  if (!f.holo) { ton('holoweg'); f.ha = [0, 0]; }
}
function krebsSchritt() {
  for (const f of F) {
    if (f.frei > 0) f.frei--;
    if (!f.regen) continue; f.regen--; if (phase !== 'kampf' || !lebt(f)) { f.regen = 0; continue; }
    if (f.regen > 12 && f.regen % 12 === 0) {              // gut die Haelfte faellt in die Naehe eines Gegners, der Rest irgendwo auf die Bruecke
      const l = andere(f).filter(g => krebsZiel(g, f.nr)), g = l[Math.floor(Math.random() * l.length)], vx = (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * 1.4), n = 62;
      let x = Math.max(RL + 20, Math.min(RR - 20, g && Math.random() < .58 ? g.x + g.vx * 14 + (Math.random() - .5) * 90 : RL + 30 + Math.random() * (RR - RL - 60)));
      if (Math.abs(x - f.x) < 62) x = f.x + (x < f.x && f.x > RL + 90 || f.x > RR - 90 ? -62 : 62);      // nie auf Enya selbst
      krebse.push({ id: krebsNr = (krebsNr + 1) % 90, x: x - vx * n, y: BODEN - n * 7, vx, vy: 7, z: 0, t: 0, von: f.nr, an: -1, pl: 0 });
    }
  }
  krebse = krebse.filter(q => {
    q.t++;
    if (phase !== 'kampf') { effekt('funkeln', q.x, q.y - 6); return false; }
    if (q.z === 2) {
      const g = F[q.an], los = g.salto > 0 || g.schild > 0 || g.z === 'sprint' && g.t > 9;
      if (los || !lebt(g) || fort(g) || g.z === 'plan' || q.t > KLAMMER) { if (los) { g.frei = 50; ton('abschuetteln'); } effekt('funkeln', q.x, q.y); return false; }
      const p = SITZ[q.pl]; q.x = g.x + p[0] * g.dir; q.y = g.y + p[1] - (q.pl === 2 ? g.k.hoch || 0 : 0); if (q.t % 30 === 0 && !(g.unv > 0)) zwicken(q, g, ZWICK); return true;
    }
    if (q.z === 0) {
      const y0 = q.y; q.x += q.vx; q.y += q.vy; if (q.y > H + 60) return false;
      let b = y0 <= BODEN && q.y >= BODEN && aufBruecke(q.x) ? BODEN : null; for (const p of PLATT) if (y0 <= p.y && q.y >= p.y && Math.abs(q.x - p.x) < p.b) b = p.y;
      if (b !== null) { q.y = b; q.z = 1; q.t = 0; q.vy = 0; effekt('funkeln', q.x, b - 4); }
    } else {
      if (q.t > 170) { effekt('funkeln', q.x, q.y - 6); return false; }
      const l = andere(F[q.von]).filter(g => krebsZiel(g, q.von) && Math.abs(g.y - q.y) < 60), g = l.sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
      const v = g ? Math.sign(g.x - q.x) * 1.3 : (q.id & 1 ? .5 : -.5); q.vx += (v - q.vx) * .1; q.x += q.vx;
      if (unter(q.x, q.y) !== q.y) { q.z = 0; q.vy = 5; q.vx = 0; q.y += 1; q.t = 0; }
    }
    for (const g of andere(F[q.von])) {
      if (!krebsZiel(g, q.von) || g.frei > 0) continue; const schild = g.schild > 0, block = g.z === 'block' && !g.luft && (q.x - g.x) * g.dir > -6;
      if (Math.abs(q.x - g.x) > (schild ? 58 : block ? 26 : 16) || (q.z ? Math.abs(g.y - q.y) > 14 : q.y < g.y - 94 || q.y > g.y + 4)) continue;
      if (schild || block) { if (block) g.stoss = 7; ton(schild ? 'block' : g.k.glocke ? 'glocke' : g.k.velo ? 'klingel' : g.k.rucksack ? 'dumpf' : 'block'); effekt('funkeln', q.x, q.y - 6); return false; }
      const da = krebse.filter(e => e.an === g.nr); if (da.length >= KREBSMAX) { if (q.z) continue; effekt('funkeln', q.x, q.y); return false; }
      q.pl = [0, 1, 2].find(i => !da.some(e => e.pl === i)); q.an = g.nr; q.z = 2; q.t = 0; effekt('funkeln', q.x, q.y); zwicken(q, g, ZWICK * 2); return true;
    }
    return true;
  });
}
const SITZ = [[-13, -48], [12, -34], [0, -82]];
// An der Brueckenkante festhalten: seite -1 = links, 1 = rechts
function greifen(f, o) {
  const s = f.x <= RL ? -1 : f.x >= RR ? 1 : 0, ab = s < 0 ? RL - f.x : f.x - RR;
  if (!s || f.z !== 'luft' || f.vy < 0 || f.griff > 0 || ab > 42 || f.y < BODEN - 4 || f.y > BODEN + 96 || o.b || (s < 0 ? o.l : o.r)) return;
  if (F.some(q => q !== f && q.seite === s && /^(haengt|klettert)$/.test(q.z))) return;      // Platz schon besetzt
  zustand(f, 'haengt'); f.seite = s; f.x = (s < 0 ? RL : RR) + s * 16; f.y = BODEN + HANG; f.vx = f.vy = 0; f.dir = -s; f.salto = 0; f.unv = 26; ton('griff');
}
function anDerKante(f, o) {
  const s = f.seite, rand = s < 0 ? RL : RR, hin = s < 0 ? o.r : o.l, fort = s < 0 ? o.l : o.r; f.vx = f.vy = 0; f.luft = true; f.dir = -s;
  if (f.z === 'klettert') {                              // in 20 Bildern hoch und auf die Bruecke
    const t = Math.min(1, f.t / 20), hoch = Math.min(1, t * 1.35), vor = Math.max(0, (t - .35) / .65);
    f.y = BODEN + HANG * (1 - hoch * hoch * (3 - 2 * hoch)); f.x = rand + s * (16 - 40 * vor);
    if (t >= 1) { f.y = BODEN; f.luft = false; f.spr = 0; f.land = 6; f.seite = 0; zustand(f, 'steht'); }
    return;
  }
  if (f.t < 6) return;
  if (o.s) { f.spr = 1; f.coyote = 0; f.vy = -Math.sqrt(2 * G * E.sprung * f.k.sprung * (KOERPER + HANG * .6)); f.vx = -s * 1.6; f.griff = 26; f.seite = 0; if (o.q) o.q.s = 0; f.gekickt = false; zustand(f, 'luft'); ton('sprung'); }
  else if (hin) { zustand(f, 'klettert'); ton('griff'); }
  else if (o.b || fort && f.t > 12 || f.t > 180) { f.spr = 1; f.griff = 45; f.seite = 0; f.vy = 1; f.vx = s * 1.2; f.y = BODEN + 60; zustand(f, 'luft'); }     // loslassen, oder nach 3 Sekunden abrutschen
}
// Ulti 'Ab in den Plan': ulti = ausholen, ausrollen, daneben; ulti2 = getroffen, der andere steckt so lange in 'plan'
const ultiWeit = f => Math.max(0, Math.min(ULANG, (f.dir > 0 ? RR - f.x : f.x - RL) - 18));
function ultiSchritt(f, g) {
  if (ffa && f.z === 'ulti') { const l = 18 + ultiWeit(f) * Math.min(1, Math.max(0, (f.t - 30) / 16)) + 8; g = andere(f).find(q => (q.x - f.x) * f.dir > 0 && (q.x - f.x) * f.dir < l && !q.luft && q.y > BODEN - 4 && !(q.unv > 0) && q.z !== 'plan' && !fort(q)) || g; }
  if (f.z === 'ulti2') f.unv = 3;
  f.vx = 0; const t = f.t;
  if (f.z === 'ulti') {
    if (t === 30) { f.ulti = ULTI; ton('rollen'); wackel = Math.max(wackel, 2); }          // erst jetzt ist die Ladung weg
    const d = (g.x - f.x) * f.dir, lang = 18 + ultiWeit(f) * Math.min(1, Math.max(0, (t - 30) / 16)) + 8;
    if (t > 31 && t < 55 && d > 0 && d < lang && !g.luft && g.y > BODEN - 4 && !g.weg && !(g.unv > 0) && !['aus', 'haengt', 'klettert', 'plan'].includes(g.z) && !fort(g) && phase === 'kampf') {
      if (g.schild > 0) { effekt('splitter', g.x - f.dir * 58, g.y - 30, -f.dir); ton('block'); stopp = 6; wackel = 4; f.t = 60; }   // Kanji-Schild haelt den Plan auf
      else { zustand(g, 'plan'); f.opfer = g.nr; g.vx = g.vy = 0; g.salto = 0; g.dir = -f.dir; zustand(f, 'ulti2'); kreiden = []; ton('hoch'); stopp = 5; wackel = 4; }
    } else if (t > 76) zustand(f, 'steht');
    return;
  }
  if (g.z !== 'plan' && t < 108) { zustand(f, 'steht'); return; }
  if (t === 57 || t === 64 || t === 71) ton('knuell');
  if (t === 94) { ton('schuss'); effekt('staub', f.x + f.dir * 20, BODEN, f.dir, 14); }
  if (t === 108) { g.unv = 0; effekt('puder', g.x, g.y - 44, f.dir, 0); treffer(f, g, 'ulti', f.dir); }
  if (t > 118) zustand(f, 'steht');
}
const bogen = (f, a, b, u, h) => { f.x = a.x + (b.x - a.x) * u; f.y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * h; };
function zielen(f, o) {                                 // Fadenkreuz: links, rechts, Sprung = hoch, Block = runter
  const hoch = o.halt === undefined ? o.s : o.halt, kreis = f === schuetze() && Math.hypot(joy.x, joy.y) > .1, kurve = v => v * (.35 + .65 * Math.abs(v)), x = kreis ? kurve(joy.x) : (o.r ? 1 : 0) - (o.l ? 1 : 0), y = kreis ? kurve(joy.y) : (o.b ? 1 : 0) - (hoch ? 1 : 0);
  f.ax = (f.ax || 0) + (x * 6.4 - (f.ax || 0)) * .3; f.ay = (f.ay || 0) + (y * 5 - (f.ay || 0)) * .3;
  const g = zielVon(f), dx = g.x + g.vx * 2 - f.zx, dy = g.y - 50 - f.zy, ab = Math.hypot(dx, dy);
  if (!istBot(f) && !g.weg && g.z !== 'aus' && !fort(g) && ab < 170 && (Math.hypot(x, y) < .45 || x * dx + y * dy > -.3 * ab)) {      // Zielhilfe: zieht zum Gegner und laeuft mit, wegziehen geht immer
    const zug = HILFE * (.07 + .13 * (1 - ab / 170)); f.zx += dx * zug + g.vx * .8 * HILFE; f.zy += dy * zug;
  }
  f.zx = Math.max(RL - 60, Math.min(RR + 60, f.zx + f.ax)); f.zy = Math.max(BODEN - 430, Math.min(BODEN + 60, f.zy + f.ay));
}
const imZiel = (g, x, y, mehr = 0) => !g.weg && g.z !== 'aus' && !fort(g) && Math.abs(x - g.x) < 36 + mehr && y > g.y - 120 - mehr && y < g.y + 24 + mehr;      // muss nicht genau auf der Figur sein
function spaehSchritt(f, g, o) {
  const t = f.t; f.vx = f.vy = 0; f.unv = 3;
  if (f.z === 'absprung') {                              // Mini-Film: Bruecke, Kirchhof, Kirchturm, dann Blick in den Turm
    const start = { x: f.sx, y: f.sy }; f.dir = HOF.x >= f.sx ? 1 : -1;
    if (t === 16) { ton('hoch'); effekt('staub', f.x, f.y, 1, 14); wackel = 3; }
    if (t >= 16 && t < 50) bogen(f, start, HOF, (t - 16) / 34, 150);
    if (t > 16 && t < 84 && t % 6 === 0) effekt('tritt', f.x, f.y - 20, f.dir);
    if (t === 50) { f.x = HOF.x; f.y = HOF.y; effekt('tritt', f.x, f.y, 1); ton('sprung'); }
    if (t >= 60) f.dir = 1; if (t >= 60 && t < 84) bogen(f, HOF, TURM, (t - 60) / 24, 60);
    if (t === 84) { f.x = TURM.x; f.y = TURM.y; ton('schild'); }
    if (t === 142) ton('laden');
    if (t >= FILM) { zustand(f, 'turm'); f.y = -400; f.luft = false; f.sch = SCHUESSE; f.kt = 99; f.ax = f.ay = 0; f.zx = g.x < 576 ? g.x + 170 : g.x - 170; f.zy = Math.min(BODEN, g.y) - 70; f.ki.t = 0; }
    return;
  }
  if (f.z === 'turm') {
    const fe = fernVon(f); if (fe && fe.zx) { f.zx = Math.max(RL - 60, Math.min(RR + 60, fe.zx)); f.zy = Math.max(BODEN - 430, Math.min(BODEN + 60, fe.zy)); } else zielen(f, o);
    f.kt = Math.min(99, f.kt + 1);
    if (o.h && f.sch > 0 && f.kt > 42) { if (o.q) o.q.h = 0; f.sch--; f.kt = 0; f.kx = f.zx; f.ky = f.zy; const spaet = fernVon(f) ? 8 + Math.hypot(g.vx, g.luft ? g.vy : 0) * 9 : 0;      // der Gast sieht den Gegner etwas verspaetet
      f.traf = imZiel(g, f.kx, f.ky, spaet); ton('knall'); wackel = Math.max(wackel, 5); }
    if (f.kt === 3) {
      if ((f.traf || imZiel(g, f.kx, f.ky)) && !g.weg && g.z !== 'aus') treffer(f, g, 'kugel', g.x < 576 ? 1 : -1);      // schubst immer zur Mitte
      else { effekt('puder', Math.round(f.kx), Math.round(f.ky), 1, 3); effekt('tritt', f.kx, f.ky, 1); }
    }
    if (f.kt === 5) f.ay -= 7; if (f.kt === 24 && f.sch > 0) ton('laden');
    if (t > ZIELZEIT && f.kt > 8 || f.sch <= 0 && f.kt > 34 || phase !== 'kampf' && f.kt > 40) { zustand(f, 'rueck'); f.rx = g.x < 576 ? Math.min(RR - 70, g.x + 210) : Math.max(RL + 70, g.x - 210); f.x = TURM.x; f.y = TURM.y; f.dir = f.rx < TURM.x ? -1 : 1; ton('hoch'); }
    return;
  }
  if (t <= 40) bogen(f, TURM, { x: f.rx, y: BODEN }, t / 40, 90);
  if (t === 40) { f.luft = false; f.spr = 0; f.dir = g.x > f.x ? 1 : -1; effekt('staub', f.x, BODEN); wackel = 4; ton('wandel'); }
  if (t > 62) { zustand(f, 'steht'); f.unv = 24; }
}
const fernVon = f => N.rolle !== 'h' || f.nr === 0 || istBot(f) ? null : ffa ? N.fernM[f.nr] : N.fern;
function schritt() {
  zeit++;
  if (N.rolle === 'g' && szene === 'kampf') return gastSchritt();
  if (N.rolle === 'h') hostEingabe();
  for (const q of kante) for (const k in q) if (q[k] > 0) q[k]--;
  fx = fx.filter(e => ++e.t < e.a.n * 2); teileSchritt();
  if (wackel > 0) wackel *= .86;
  ph++;
  if (phase === 'start' && ph > 75) { phase = 'kampf'; ph = 0; }
  if (ffa) rausPruefen();
  if (phase === 'schluss') { const n = { 1: 'wusch', 22: 'wucht', 41: 'ko', 48: 'sieg0', 56: 'sieg1', 64: 'sieg2', 76: 'sieg3' }[ph]; if (n) ton(n); }
  if (ffa && phase === 'ende' && ph > 150) { phase = 'schluss'; ph = 0; }
  if (!ffa && phase === 'ende' && ph > 170) { if (Math.max(...punkte) >= 2) { phase = 'schluss'; ph = 0; } else runde(); }
  if (stopp > 0) { stopp--; if (N.rolle === 'h') hostSenden(); return; }
  if (phase === 'kampf') { let neu = false; for (const f of F) if (!f.tot && !f.weg && f.z !== 'aus' && f.hp > 0 && f.hp < 100) { f.hp = Math.min(100, f.hp + HEILUNG / f.k.leben / LEBEN / 60); neu = true; } if (neu && ph % 10 === 0) hud(); }
  const film = !ffa && F.find(f => f.z === 'absprung');            // im Mini-Film steht der andere still
  for (const f of F) {
    if (film && film !== f) continue;
    if (f.tot && (f.weg ? f.y > H + 300 : f.t > 200)) continue;
    const g = gegner(f), o = eingabe(f, g); f.t++; for (const n of ['durch', 'warte', 'schild', 'slade', 'salto', 'land', 'stoss', 'brems', 'antritt', 'griff', 'unv', 'fpause', 'belei', 'blase']) if (f[n] > 0) f[n]--;
    if (f.weg) { f.schild = 0; f.salto = 0; f.vy += G; f.y += f.vy; f.x += f.vx; f.gr = Math.max(.5, f.gr - .006); continue; }
    if (fort(f)) { spaehSchritt(f, g, o); continue; }
    if (f.z === 'wandel') { f.vx = 0; f.unv = 3; if (f.t > WANDEL) { f.spaeh = SPAEHZEIT; zustand(f, 'steht'); effekt('staub', f.x, f.y); } continue; }
    if (f.tot) f.spaeh = 0;
    if (f.spaeh > 1 && phase === 'kampf') f.spaeh--;
    if (f.spaeh === 1 && phase === 'kampf' && kann(f) && !f.luft && (ffa || !g.weg && !fort(g) && !['plan', 'ulti', 'ulti2', 'aus', 'wandel'].includes(g.z))) { f.spaeh = 0; f.salto = 0; f.sx = f.x; f.sy = f.y; f.luft = true; if (!ffa) kreiden = []; zustand(f, 'absprung'); continue; }
    if (f.ulti > 0 && !f.spaeh && phase === 'kampf' && --f.ulti === 0 && f.k.ulti) ton('schild');
    if (f.z === 'haengt' || f.z === 'klettert') { anDerKante(f, o); continue; }
    if (f.z === 'plan') { f.vx = 0; f.unv = 3; if (f.t > 150) zustand(f, 'steht'); continue; }
    if (f.z === 'anzug') { f.vx = 0; f.unv = 3; if (f.t === 36) { ton('wandel'); wackel = Math.max(wackel, 4); } if (f.t === 46) ton('kasse'); if (f.t > ANZUG) { f.geld = GELD; f.gh = Math.max(84, BODEN - f.y + 40); f.gw = 0; f.salve = 0; f.warte = f.fpause = 0; zustand(f, 'geld'); } continue; }
    if (f.geld > 0) { f.unv = 3; if (phase !== 'kampf') f.geld = 1; if (--f.geld <= 0) { effekt('policen', f.x, f.y - 50, 1); effekt('policen', f.x, f.y - 50, -1); effekt('funkeln', f.x, f.y - 50); ton('schild'); if (f.z === 'geld') { zustand(f, 'luft'); f.vy = 0; } } else if (kann(f)) { zustand(f, 'geld'); f.gh = Math.max(84, BODEN - f.y); } }
    if (f.z === 'geld') { geldSchritt(f, g, o); continue; }
    if (f.z === 'holo') {                                 // Kopfhoerer auf, Arme hoch, der Riese waechst aus dem Tal. Ein Treffer unterbricht, die Ladung bleibt
      f.vx = 0; if (f.t === 14) ton('kasse'); if (f.t > HOLOT) { f.ulti = ULTI; f.holo = HOLO; f.ha = [0, 0]; f.fpause = f.warte = 0; ton('holoda'); wackel = Math.max(wackel, 4); zustand(f, 'steht'); }
      if (f.luft) zustand(f, 'luft'); continue;
    }
    if (f.holo > 0) holoSchritt(f, o);
    if (f.z === 'krebse') { f.vx = 0; f.unv = 3; if (f.t === 32) { ton('zeichen'); f.regen = REGEN; wackel = Math.max(wackel, 2); } if (f.t > RUFT) zustand(f, 'steht'); continue; }
    if (f.z === 'ulti' || f.z === 'ulti2') { ultiSchritt(f, g); continue; }
    // nach einem Treffer oder Schuss gleich weiter: springen oder loslaufen bricht den Rest der Bewegung ab
    const fs = serie(f), schlaegt = !!fs || f.z === 'schlag' || f.z === 'spezial';
    const los = schlaegt ? f.traf && f.t > (fs ? fs.von : f.z === 'spezial' ? 13 : f.k.meter ? 14 : f.k.klappe ? 13 : f.k.koffer ? 16 : 6) + 3 : f.z === 'wurf' ? f.t > 28 : f.z === 'schuss' ? f.t > 14 : f.z === 'blitz' ? f.t > BLITZT + 10 : f.z === 'spruch' ? f.t > SPRUCHT + 12 : false;
    if (los && !f.kette && !o.h && (o.s && (!f.luft || f.spr < spruenge(f)) || (o.l || o.r) && f.t > (fs ? Math.min(fs.ab, 18) : 14))) zustand(f, f.luft ? 'luft' : 'steht');
    f.bt++; if (o.b && !f.bAlt) { if (kann(f) && !f.luft && f.y < BODEN - 4 && f.bt < 20) { f.durch = 14; f.luft = true; f.spr = 1; f.coyote = 0; f.vy = 3; zustand(f, 'luft'); } f.bt = 0; } f.bAlt = !!o.b;      // zweimal Block: durch die Plattform hinunter
    const frei = kann(f);
    if (frei) {
      const r = (o.r ? 1 : 0) - (o.l ? 1 : 0), voll = E.tempo * f.k.tempo * (1 - .15 * krebse.filter(q => q.an === f.nr).length) * (f.klebt > 0 ? KLEBT : 1), zu = g.x > f.x ? 1 : -1, block = o.b && !f.luft;
      f.ruhe = r ? 0 : f.ruhe + 1;
      if (block) { if (!g.weg) f.dir = zu; }
      else if (r) {
        if (!f.luft && f.vx * r < -voll * .5 && !f.brems) { f.brems = 7; effekt('tritt', f.x + f.vx * 3, f.y, r); }        // Umdrehen im Lauf
        else if (!f.luft && Math.abs(f.vx) < voll * .2 && !f.antritt) { f.antritt = 9; f.vx = r * voll * .7; effekt('tritt', f.x - r * 8, f.y, r); }   // Antritt
        f.dir = r;
      } else if (!g.weg && f.ruhe > (f.luft ? 14 : 8)) f.dir = zu;                                     // wer steht, schaut zum Gegner
      if ((o.h || o.x) && !r && !g.weg) f.dir = zu;
      const ziel = block ? 0 : r * voll * (f.antritt > 0 && !f.luft ? 1.18 : 1);
      f.vx += (ziel - f.vx) * (f.luft ? r ? .2 : .06 : .34);
      if (o.q && o.b && f.luft && f.vy > -3) f.vy = Math.max(f.vy, SCHNELLFALL);                              // schnell fallen
      if (o.b && !f.luft) { if (f.z !== 'block') { if (f.k.plan) ton('plan'); if (f.k.velo) ton('freilauf'); } zustand(f, 'block'); } else if (!f.luft) zustand(f, r ? 'geht' : 'steht');
      if (o.s && (!f.luft || f.coyote > 0 || f.spr < spruenge(f))) {
        const zweit = f.luft && f.coyote <= 0; f.spr = zweit ? Math.max(1, f.spr) + 1 : 1; f.coyote = 0;
        f.vy = -Math.sqrt(2 * G * E.sprung * f.k.sprung * KOERPER * (zweit ? .7 : 1)); f.luft = true; zustand(f, 'luft'); if (o.q) o.q.s = 0; f.gekickt = false; if (zweit && f.k.salto) { f.salto = f.k.salto === true ? SALTO : f.k.salto; if (f.k.klappe) { effekt('gischt', f.x, f.y - 6, f.dir); ton('surf'); } }
        if (f.k.rauch) { effekt('rauch', f.x, f.y, f.dir, f.spr * 100 + Math.max(-49, Math.min(49, Math.round(f.vx * 10)))); ton('rauch'); } else effekt('staub', f.x, f.y, 1, 14); ton('sprung');
      } else if (o.u && f.k.ulti && f.ulti <= 0 && !f.luft && !g.weg && !fort(g) && (f.k.spaeher || f.k.krebs || f.k.geld || f.k.holo || f.y > BODEN - 2)) { f.dir = zu; f.vx = 0; if (o.q) o.q.u = 0; if (f.k.spaeher) { f.ulti = ULTI; zustand(f, 'wandel'); ton('wandel'); } else if (f.k.krebs) { f.ulti = ULTI; zustand(f, 'krebse'); ton('krebse'); } else if (f.k.holo) { zustand(f, 'holo'); ton('holo'); } else if (f.k.geld) { f.ulti = ULTI; zustand(f, 'anzug'); ton('anzug'); } else { zustand(f, 'ulti'); ton('ulti'); } }
      else if ((o.c || o.u) && f.k.schild && f.slade <= 0) { f.schild = SCHILD; f.slade = SCHILDPAUSE; if (o.q) o.q.c = o.q.u = 0; ton('schild'); }
      else if ((o.c || o.x) && f.k.sprint) { if (f.slade <= 0 && !f.luft) { if (!r && !g.weg) f.dir = zu; zustand(f, 'sprint'); f.traf = false; f.vx = 0; f.slade = SPRINTPAUSE; if (o.q) o.q.c = o.q.x = 0; } }
      else if (o.x && f.k.ball) { if (f.warte <= 0) { zustand(f, f.luft ? 'luftschuss' : 'schuss'); f.warte = 85; f.salto = 0; if (o.q) o.q.x = 0; } }
      else if (o.x && f.k.blitz) { if (f.warte <= 0) { zustand(f, 'blitz'); f.warte = BLITZPAUSE; f.salto = 0; f.getr = []; if (o.q) o.q.x = 0; ton('plan'); } }
      else if (o.x && f.k.spruch) { if (f.warte <= 0) { zustand(f, 'spruch'); f.warte = SPRUCHPAUSE; f.salto = 0; f.sp = (f.sp + 1 + Math.floor(Math.random() * (SPRUECHE - 1))) % SPRUECHE; if (o.q) o.q.x = 0; } }
      else if (o.x && f.k.wurf) { if (f.warte <= 0) { zustand(f, 'wurf'); f.warte = 150; if (o.q) o.q.x = 0; } }
      else if (o.x && f.warte <= 0) { zustand(f, 'spezial'); f.traf = false; f.warte = 100; if (o.q) o.q.x = 0; ton('schlag'); }
      else if (o.h && f.k.wirbel) { if (f.fpause <= 0) { zustand(f, 'wirbel'); f.traf = false; f.salto = 0; f.fpause = WIRBELPAUSE; if (o.q) o.q.h = 0; ton('wirbel'); } }
      else if (o.h && f.k.klappe) { if (f.fpause <= 0) { zustand(f, 'schlag'); f.traf = false; f.kette = false; f.salto = 0; f.fpause = KLAPPENPAUSE; if (o.q) o.q.h = 0; } }
      else if (o.h && f.k.spray) { if (f.fpause <= 0 && f.tank >= 40) { zustand(f, 'spruehen'); f.getr = [0, 0, 0, 0]; f.farbe = (f.farbe + 1) % 6; if (o.q) o.q.h = 0; } }
      else if (o.h && f.k.koffer) { if (f.fpause <= 0) { zustand(f, 'schlag'); f.traf = false; f.fpause = KOFFERPAUSE; if (o.q) o.q.h = 0; ton('schlag'); } }
      else if (o.h) { zustand(f, 'schlag'); f.traf = false; f.kette = false; if (o.q) o.q.h = 0; ton('schlag'); }
    } else if (!f.luft) f.vx *= f.z === 'weh' ? .93 : .85;
    if (f.luft) { f.vy = Math.min(17, f.vy + G * (o.halt === false && f.vy < 0 && f.z === 'luft' ? 1.9 : f.vy > 0 ? FALL : 1)); f.y += f.vy; if (f.coyote > 0) f.coyote--; }
    const fa = serie(f);
    if (fa) {
      if (o.h && f.t > 0) { f.kette = true; if (o.q) o.q.h = 0; }
      const rand = f.dir > 0 ? RR - f.x : f.x - RL;
      if (f.t === fa.von - 1 && !f.luft && rand > 26) f.vx = f.dir * 2.6;
      if (f.k.klappe && f.t === fa.von) ton('klappe');
      if (f.t >= fa.von && f.t <= fa.bis) schlag(f, g, 8, fa.reich, fa.art);
      if (fa.dann && f.kette && f.t >= fa.ab) { zustand(f, fa.dann); f.kette = false; f.traf = false; if (!f.luft && !g.weg) f.dir = g.x > f.x ? 1 : -1; ton('schlag'); }
      else if (f.t > fa.ende) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'wurf' && f.k.joints) {                   // vier Joints hintereinander
      const i = [9, 15, 21, 27].indexOf(f.t);
      if (i >= 0) { kreiden.push({ x: f.x + f.dir * 40, y: f.y - 58 + [-4, 1, 5, -1][i], vx: f.dir * 6.2, c: 16, von: f.nr, t: 0 }); ton('wurf'); }
      if (f.t > 37) zustand(f, f.luft ? 'luft' : 'steht');
    } else if (f.z === 'wurf') {
      const i = [9, 15, 21, 27].indexOf(f.t);
      if (i >= 0) { kreiden.push({ x: f.x + f.dir * 38, y: f.y - 56 + (i % 3 - 1) * 4, vx: f.dir * 6.2, c: i % 3, von: f.nr, t: 0 }); ton('wurf'); }
      if (f.t > 37) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'wirbel') {                               // Handstand-Wirbel: ueber den Kopf, Beine kreisen, trifft links und rechts
      const r = (o.r ? 1 : 0) - (o.l ? 1 : 0), rand = r > 0 ? RR - f.x : f.x - RL; if (!f.luft && f.t > 10 && f.t < 36) f.vx = r && rand > 26 ? r * 1.5 : 0; else if (!f.luft && (f.vx > 0 ? RR - f.x : f.x - RL) < 34) f.vx = 0;
      if (f.t < 10) f.getr = []; if (f.t >= 10 && f.t <= 34) for (const g of andere(f)) if (!(f.getr ||= []).includes(g.nr) && !(g.unv > 0) && g.z !== 'plan' && Math.abs(g.x - f.x) < 60 && Math.abs(g.y - f.y) < (g.seite ? 100 : 62)) { f.traf = true; f.getr.push(g.nr); treffer(f, g, 'wirbel', g.x >= f.x ? 1 : -1); }
      if (f.t > 46) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'sprint') {                               // Startblock, Sprint quer ueber die Bruecke, bremsen
      const rand = f.dir > 0 ? RR - f.x : f.x - RL;
      if (f.t === 10) { ton('sprint'); effekt('staub', f.x - f.dir * 14, f.y, f.dir, 14); }
      if (f.t >= 10 && f.t < SPRINTENDE) {
        f.vx = rand < 30 ? 0 : f.dir * (f.traf ? 3 : 8.4); if (f.t % 5 === 0) effekt('tritt', f.x - f.dir * 12, f.y, f.dir);
        schlag(f, g, 2, 34, 'sprint'); if (f.traf || rand < 30) f.t = Math.max(f.t, SPRINTENDE - 1);
      } else if (f.t >= SPRINTENDE) { if (rand < 40) f.vx = 0; else f.vx *= .9; if (f.t > SPRINTENDE + 14) zustand(f, f.luft ? 'luft' : 'steht'); }
    }
    if (f.z === 'blitz') {                                // Kamerablitz: Lichtkegel nach vorne, blendet alle darin
      if (!f.luft) f.vx *= .7;
      if (f.t === BLITZT) { ton('blitz'); wackel = Math.max(wackel, 2); }
      if (f.t >= BLITZT && f.t < BLITZT + 4) for (const g of andere(f)) {
        const d = (g.x - f.x) * f.dir; if (d < 12 || d > BLITZWEIT || Math.abs(g.y - f.y) > 34 + d * .2 || f.getr.includes(g.nr) || g.unv > 0 || g.z === 'plan') continue;
        const frei = !(g.schild > 0) && !(g.z === 'block' && g.dir === -f.dir && !g.luft); f.getr.push(g.nr); f.traf = true; treffer(f, g, 'blitz'); if (frei && g.hp > 0) effekt('sterne', Math.round(g.x), Math.round(g.y) - 92 - (g.k.hoch || 0));
      }
      if (f.t > 34) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'spruch') {                               // Beleidigung: Luft holen, bruellen
      if (!f.luft) f.vx *= .7;
      if (f.t === SPRUCHT) { f.blase = 84; ton('spruch'); wackel = Math.max(wackel, 2); kreiden.push({ x: f.x + f.dir * 20, y: f.y - 62, vx: f.dir * 7.4, c: 8, von: f.nr, t: 0, getr: [] }); }
      if (f.t > 38) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'schuss') {
      if (f.t === 11) { kreiden.push({ x: f.x + f.dir * 32, y: f.y - 16, vx: f.dir * 7.4, vy: -3.6, c: 3, von: f.nr, t: 0 }); ton('schuss'); }
      if (f.t > 28) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.z === 'luftschuss') {                          // Fallrueckzieher mit Ball, schraeg nach unten
      if (f.t === 11) { kreiden.push({ x: f.x + f.dir * 16, y: f.y - 92, vx: f.dir * 7, vy: 1.6, c: 3, von: f.nr, t: 0 }); ton('schuss'); }
      if (f.t > 30 || !f.luft) zustand(f, f.luft ? 'luft' : 'steht');
    }
    if (f.k.kick && f.salto > 13 && f.salto < 29 && !f.gekickt) { const q = andere(f).find(q => Math.abs(q.x - f.x) < 50 && Math.abs(q.y - f.y) < 74); if (q) { f.gekickt = true; treffer(f, q, 'kick', q.x >= f.x ? 1 : -1); } }
    if (f.klebt > 0) f.klebt--;
    if (f.k.spray) spruehSchritt(f, o);
    if (f.z === 'schlag' && f.k.meter) { if (f.t === 6) ton('meter'); if (f.t >= 8 && f.t <= 14) schlag(f, g, 10, METER, 'meter'); if (f.t > 21) zustand(f, f.luft ? 'luft' : 'steht'); }   // Doppelmeter
    else if (f.z === 'schlag' && f.k.koffer) { const rand = f.dir > 0 ? RR - f.x : f.x - RL; if (f.t === 9 && !f.luft && rand > 26) f.vx = f.dir * 3; if (f.t >= 11 && f.t <= 17) schlag(f, g, 8, 68, 'koffer'); if (f.t > 29) zustand(f, f.luft ? 'luft' : 'steht'); }
    else if (f.z === 'schlag' && !fa) { if (f.t >= 5 && f.t <= 13) schlag(f, g, 10, 66, false); if (f.t > 19) zustand(f, f.luft ? 'luft' : 'steht'); }
    if (f.z === 'spezial') { if (f.t === 12 && !f.luft) f.vx = f.dir * 6; if (f.t >= 12 && f.t <= 26) schlag(f, g, 6, 92, true); if (f.t > 35) zustand(f, f.luft ? 'luft' : 'steht'); }
    if (f.z === 'weh' && f.t > f.dauer) zustand(f, f.luft ? 'luft' : 'steht');
    f.x += f.vx; f.lauf += f.vx * f.dir; f.x = Math.max(X0 + 40, Math.min(X1 - 40, f.x));
    if (!f.luft && unter(f.x, f.y) !== f.y) { f.luft = true; f.coyote = 7; f.spr = Math.max(f.spr, 1); f.vy = 0; if (kann(f)) zustand(f, 'luft'); }
    if (f.luft && f.vy > 0 && !(f.durch > 0) && !(o.b && kann(f)) && f.z !== 'aus') for (const p of PLATT) if (f.y >= p.y && f.y - f.vy <= p.y + 1 && Math.abs(f.x - p.x) < p.b + 6) {
      if (f.vy > 7) { effekt('staub', f.x, p.y); wackel = Math.max(wackel, 1); } f.y = p.y; f.vy = 0; f.luft = false; f.spr = 0; f.salto = 0; f.land = 9; if (f.z === 'luft') zustand(f, 'steht'); break;
    }
    if (f.luft && f.vy >= 0 && f.y >= BODEN) {
      if (aufBruecke(f.x) && f.y - f.vy <= BODEN + 6) { if (f.vy > 7) { effekt('staub', f.x, BODEN); wackel = Math.max(wackel, 2); } f.y = BODEN; f.vy = 0; f.luft = false; f.spr = 0; f.salto = 0; f.land = 9; if (f.z === 'luft') zustand(f, 'steht'); }
      else if (f.y > BODEN + 14 && aufBruecke(f.x)) { f.x = f.x < 576 ? RL - 2 : RR + 2; f.vx = 0; }      // nicht unter die Bruecke
      if (f.luft) greifen(f, o);
      if (ffa && phase !== 'kampf' && !f.tot && f.y > BODEN + TIEF) { f.x = 576; f.y = BODEN; f.vx = f.vy = 0; f.luft = false; f.spr = 0; zustand(f, 'steht'); effekt('staub', f.x, f.y); }      // der Sieger faellt nicht mehr
      if (f.luft && f.z !== 'haengt' && f.y > BODEN + TIEF) { f.weg = true; f.hp = 0; ton('fall'); tod(f, 1 - f.nr, 'Abgestürzt!'); hud(); }
    }
  }
  if (!film) { kreideSchritt(); krebsSchritt(); }
  if (N.rolle === 'h') hostSenden();
  // Figuren schieben sich auseinander
for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j], d = b.x - a.x; if (!a.weg && !b.weg && !(ffa && (a.tot || b.tot)) && a.z !== 'plan' && b.z !== 'plan' && Math.abs(a.y - b.y) < 50 && Math.abs(d) < 26) { const s = (26 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1) * .5; a.x -= s; b.x += s; } }
}
function spruehSchritt(f, o) {                          // Spraydose: sprueht, solange die Taste gedrueckt bleibt und Farbe drin ist. Langsam gehen geht
  if (f.z !== 'spruehen') { f.tank = Math.min(TANK, f.tank + LADEN); return; }
  const halt = istBot(f) ? o.halten : !!taste[f.nr]?.h, r = (o.r ? 1 : 0) - (o.l ? 1 : 0);
  if (!f.luft) f.vx += (r * E.tempo * f.k.tempo * .28 - f.vx) * .4;
  if (f.t === 7 || f.t > 7 && f.t % 14 === 7) ton('spray');
  if (f.t >= 8) {
    f.tank--;
    if ((f.t - 8) % SPRAYTAKT === 0) for (const g of andere(f)) {
      const d = (g.x - f.x) * f.dir; if (d < 4 || d > SPRAY + 6 || Math.abs(g.y - f.y) > (g.seite ? 100 : 36 + d * .15) || g.unv > 0 || g.schild > 0 || g.z === 'plan' || fort(g)) continue;
      if (f.getr[g.nr]++ % ZUCK === 0) { treffer(f, g, 'spray', f.dir); continue; }      // der erste Kontakt und dann jeder ZUCK-te laesst zurueckzucken, dazwischen kann sich der Gegner wehren
      const block = g.z === 'block' && g.dir === -f.dir && !g.luft; if (block) g.stoss = 6; else { g.vx += f.dir * .35; effekt('klecks', g.x - f.dir * 10, g.y - 60, f.dir, f.farbe); g.klebt = 24; }
      zwicken({ von: f.nr }, g, SPRAYS * (block ? .2 : 1), 'puder');
    }
  }
  if (f.tank <= 0 || phase !== 'kampf' || f.t > 14 && (!halt || o.b || o.s)) { f.fpause = f.tank <= 0 ? 50 : 14; effekt('nebel', f.x, f.y, f.dir, f.farbe); zustand(f, f.luft ? 'luft' : 'steht'); }
}
function schlag(a, b_, von, bis, spez) {
  if (a.traf) return; const art = typeof spez === 'string' ? spez : spez ? 'spezial' : 'schlag';
  for (const b of andere(a)) {
    const d = (b.x - a.x) * a.dir;
    if (d > von - 16 && d < bis + 10 + (art === 'meter' ? -4 : art === 'sprint' ? 0 : a.k.reich) && Math.abs(a.y - b.y) < (b.seite ? 100 : 58) && !(b.unv > 0)) { a.traf = true; treffer(a, b, art); return; }
  }
}
// ---------- Kamera: unterer Rand bleibt fest, Zoom nur nach oben und zur Seite ----------
const cam = { x: 576, h: 432, u: 0 };
let asp = 16 / 9, vw = 0, vh = 0, skala = 1, P = 1;
const cv = $('bild'), c = cv.getContext('2d'), welt = document.createElement('canvas'), w = welt.getContext('2d'), gross = document.createElement('canvas'), gg = gross.getContext('2d');
function groesse() {
  const r = $('buehne').getBoundingClientRect(), hoch = innerHeight > innerWidth * 1.05;
  document.body.classList.toggle('hoch', hoch);
  const q = $('buehne').getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  vw = cv.width = Math.max(2, Math.round(q.width * dpr)); vh = cv.height = Math.max(2, Math.round(q.height * dpr)); asp = vw / vh;
}
addEventListener('resize', groesse);
const lokalNr = () => N.rolle === 'g' ? ffa ? N.ich : 1 : 0;
const lokal = () => szene !== 'kampf' ? -1 : N.rolle === 'g' ? lokalNr() : E.gegner === 'zwei' && !N.rolle ? -1 : 0;      // welche Figur gehoert zu diesem Bildschirm (-1: beide)
const schuetze = () => { const f = F[lokal()]; return f && f.z === 'turm' ? f : null; };
const flieger = () => { const f = F[lokal()]; return f && (f.z === 'anzug' || f.geld > 0) ? f : null; };      // Peer im Geldsturm: Steuerkreis zum Fliegen
function kamera(sofort) {
  const zf = schuetze();
  if (zf && !sofort) {                                   // durchs Visier: Kamera folgt dem Fadenkreuz
    const zh = Math.min(400, Math.min(H - OBEN, (X1 - X0) / asp)); cam.h += (zh - cam.h) * .08; cam.x += (zf.zx - cam.x) * .09;
    cam.u += (Math.max(0, Math.min(330, H - zh / 2 - zf.zy)) - cam.u) * .09; const bw = cam.h * asp; cam.x = Math.max(X0 + bw / 2, Math.min(X1 - bw / 2, cam.x)); return;
  }
  const haelt = f => f.z === 'haengt' || f.z === 'klettert';
  if (!sofort && !ffa && F.some(f => f.weg || !fort(f) && f.y > BODEN + 8 && !haelt(f))) return;   // beim Absturz bleibt die Kamera stehen
  const da = F.filter(f => !f.weg && !(ffa && f.tot && F.some(q => !q.tot)) && f.z !== 'turm' && (f.y < BODEN + 20 || haelt(f))), maxH = Math.min(H - OBEN, (X1 - X0) / asp), flach = asp > 2.2, minH = Math.min(flach ? Math.max(330, E.nah - 92) : E.nah, maxH);
  let zh = minH, zx = cam.x, zu = 0;
  if (da.length) {
    const xs = da.map(f => f.x), mi = Math.min(...xs), ma = Math.max(...xs), kopf = Math.min(BODEN, ...da.map(f => f.y - (zauber(f) ? 34 : 0))) - KOERPER;
    zx = (mi + ma) / 2; zh = Math.max(minH, Math.min(maxH, minH + Math.max(0, Math.min((ma - mi + 470) / asp, Math.max(560, (ma - mi + 220) / asp)) - minH) * E.zoom));
    zh = Math.max(zh, Math.min(maxH, Math.min(BODEN, Math.max(...da.map(f => f.y))) + 80 - (kopf - 94)));      // einer oben, einer unten: beide im Bild
    zu = Math.max(flach ? 26 : 0, (H - zh) - (kopf - 94)); zu = Math.min(zu, H - OBEN - zh, 340);
  }
  if (F.some(f => f.z === 'holo' || f.holo > 0)) { zh = Math.max(zh, Math.min(maxH, 624)); zu = Math.max(zu, 44); zx = zx * .35 + 576 * .65; }      // der Riese soll ganz ins Bild
  const k = sofort ? 1 : .07; cam.h += (zh - cam.h) * (sofort ? 1 : .055); cam.u += (zu - cam.u) * (sofort ? 1 : .13); cam.x += (zx - cam.x) * k;
  const bw = cam.h * asp; cam.x = Math.max(X0 + bw / 2, Math.min(X1 - bw / 2, cam.x));
}
// ---------- Zeichnen ----------
const B = {}, MY = [500, 516, 536, 561, 588, 616, 648], MX = [798, 778, 732, 674, 628, 594, 572], MW = [13, 18, 27, 38, 50, 64, 80];
const zw = (y, t) => { let i = 0; while (i < 5 && y > MY[i + 1]) i++; const k = Math.max(0, Math.min(1, (y - MY[i]) / (MY[i + 1] - MY[i]))); return t[i] + (t[i + 1] - t[i]) * k; };
const GISCHT = Array.from({ length: 90 }, () => ({ y: 505 + Math.random() * 143, s: Math.random() * 1.7 - .85, l: 1 + Math.random() * 6 }));
const PLANKEN = Array.from({ length: 5 }, (_, i) => ({ s: i % 2, t: i * 130 }));
function male() {
  const bh = cam.h, bw = bh * asp, x0 = cam.x - bw / 2, y0 = H - bh - cam.u, ix = Math.floor(x0), iy = Math.floor(y0), nw = Math.ceil(bw) + 2, nh = Math.ceil(bh) + 2;
  if (welt.width !== nw || welt.height !== nh) { welt.width = nw; welt.height = nh; }
  w.setTransform(1, 0, 0, 1, 0, 0); w.imageSmoothingEnabled = false;
  const wx = Math.round((Math.random() - .5) * wackel), wy = Math.round((Math.random() - .5) * wackel * .6);
  const cx = cam.x - 576, T = (dx = 0) => w.setTransform(1, 0, 0, 1, -ix + Math.round(dx), -iy);
  T(); w.drawImage(B.himmel, X0, OBEN);
  for (let i = 0; i < WOLKEN.length; i++) { const q = WOLKEN[i]; if (q[0] < 2 || q[0] + q[2] > W - 2) continue; const v = .05 + q[2] / 2600, ww = X1 - X0 + 240; let x = X0 + (q[0] + zeit * v + 200) % ww - 200; w.drawImage(B.wolken, q[0], q[1], q[2], q[3], Math.round(x + cx * .3), q[1], q[2], q[3]); }
  const nacht = F.some(f => f.z === 'krebse' || f.regen > 0 || f.z === 'anzug' || f.geld > 20 || f.z === 'holo' || f.holo > 0) || RI.zu && RI.a > .3 ? 1 : 0; dunkel += Math.sign(nacht - dunkel) * Math.min(.03, Math.abs(nacht - dunkel));
  if (dunkel > 0) nachthimmel(ix, iy, nw, nh);
  for (const [n, k] of EBENEN) {
    if (n === 'gelaender') leben();
    T(cx * k + (n === 'gelaender' || n === 'bruecke' ? wx : 0)); if (n === 'gelaender' || n === 'bruecke') w.translate(0, wy);
    w.drawImage(B[n], X0, OBEN);
    if (n === 'bruecke') plattformen();
  }
  if (dunkel > 0) { w.setTransform(1, 0, 0, 1, 0, 0); w.globalAlpha = dunkel * .46; w.fillStyle = '#10103c'; w.fillRect(0, 0, nw, nh); w.globalAlpha = 1; }
  rieseBild(ix, iy, nw, nh, cx, wx, wy);
  T(wx); w.translate(0, wy); wellenBoden(); ultiBoden(); krebsBoden(); for (const f of F) { anzugHinten(f); geldWirbel(f, false); goldschein(f); }
  for (const f of F) if (!f.weg && !(ffa && f.tot && f.t > 70) && f.z !== 'plan' && f.z !== 'turm' && !(f.z === 'absprung' && f.t > 40) && f.y <= BODEN + 1 && unter(f.x, f.y) !== null) { const bo = unter(f.x, f.y), s = Math.max(6, 20 - (bo - f.y) / 14); w.fillStyle = 'rgba(40,26,16,.55)'; w.fillRect(Math.round(f.x - s), bo - 1, Math.round(s * 2), 3); w.fillRect(Math.round(f.x - s + 3), bo - 2, Math.round(s * 2 - 6), 5); }
  for (const q of krebse) if (q.z === 1) krebsBild(q);
  const vorn = f => /^(schlag|spruehen|spezial|blitz|wurf|schuss|luftschuss|ulti|sprint|wirbel)/.test(f.z) ? 1 : 0, reihe = ffa ? [...F].sort((a, b) => vorn(a) - vorn(b) || b.nr - a.nr) : vorn(F[0]) ? [F[1], F[0]] : F;
  for (const e of fx) if (e.vx !== undefined) rauchBild(e);
  for (const f of reihe) { if (f.schild > 0) ring(f, false); luftwirbel(f, 0); zeichneFigur(f); luftwirbel(f, 1); if (f.schild > 0) ring(f, true); }
  for (const f of F) if (f.k.plan && f.z === 'block' && !f.weg) w.drawImage(B.bauplan, (f.stoss > 4 ? 3 : f.t < 4 ? 0 : f.t < 8 ? 1 : 2) * 66, f.dir < 0 ? 92 : 0, 66, 92, Math.round(f.x) + (f.dir < 0 ? -83 : 17), Math.round(f.y) - 86, 66, 92);   // Mattias Wand
  for (const f of F) if (f.k.velo && f.z === 'block' && !f.weg) { w.save(); w.translate(Math.round(f.x), Math.round(f.y)); w.scale(f.dir, 1); w.drawImage(B.rennvelo, (f.stoss > 3 ? 3 : f.t < 4 ? 0 : f.t < 8 ? 1 : 2) * 130, 0, 130, 120, -22, -119, 130, 120); w.restore(); }   // Peers Rennvelo
  for (const f of F) { anzugBild(f); geldWirbel(f, true); }
  wellenBild(); lichtkegel(); for (const q of krebse) if (q.z !== 1) krebsBild(q); for (const f of F) zeichenBild(f);
  for (const q of kreiden) zeichneKreide(q); for (const f of F) beleidigtBild(f); for (const f of F) spruchBild(f);
  for (const e of fx) if (e.vx === undefined) { const a = e.a, i = Math.min(a.n - 1, e.t >> 1); w.save(); w.translate(Math.round(e.x), Math.round(e.y)); w.scale(e.dir, 1); w.drawImage(B[a.bild], i % a.sp * a.w, Math.floor(i / a.sp) * a.h, a.w, a.h, -a.px, -a.py, a.w, a.h); w.restore(); }
  for (const p of teile) {
    if (p.nb !== undefined) { w.save(); w.translate(Math.round(p.x), Math.round(p.y)); w.scale(p.di, 1); w.drawImage(B.spray, (6 + Math.min(2, Math.floor(p.t / 5))) * 124, p.nb * 64, 124, 64, 31, -104, 124, 64); w.restore(); continue; }
    if (p.ba !== undefined) {                           // Schallwelle: Bogen, der sich nach vorne oeffnet
      if (p.t < 0) continue; const u = p.t / p.d, r_ = 12 + p.t * 1.5; w.globalAlpha = .95 * (1 - u); w.lineWidth = 2; w.strokeStyle = ['#4fc3ff', '#a066ff', '#ff3f7a'][p.ba]; w.beginPath(); w.ellipse(Math.round(p.x), Math.round(p.y), r_ * .5, r_, 0, p.di > 0 ? -1.05 : Math.PI - 1.05, p.di > 0 ? 1.05 : Math.PI + 1.05); w.stroke(); w.globalAlpha = 1; continue;
    }
    if (p.fd !== undefined) {                           // Rauchfaden der Joints
      const u = p.t / p.d, a = Math.pow(u, 1.2) * (p.fd ? 11 : 7), h = p.fd * 2.1; w.globalAlpha = (p.fd ? .58 : .8) * Math.pow(1 - u, .8); w.fillStyle = u < .4 ? '#f1f3f7' : '#d8dee7';
      w.fillRect(Math.round(p.x + Math.sin(p.x0 * .13 + p.t * .05 + h) * a), Math.round(p.y + Math.cos(p.x0 * .16 + p.t * .06 + h) * a), u < .5 ? 2 : 1, 1); w.globalAlpha = 1; continue;
    }
    if (p.phi !== undefined) {                          // Sterne kreisen um den Kopf
      const a = p.phi + p.t * .13, x = Math.round(p.x0 + Math.cos(a) * 17), y = Math.round(p.y0 + Math.sin(a) * 5); if (p.t > p.d - 10 && p.t & 1) continue;
      w.fillStyle = '#5a3a08'; w.fillRect(x - 3, y - 1, 7, 3); w.fillRect(x - 1, y - 3, 3, 7); w.fillStyle = '#ffe07a'; w.fillRect(x - 2, y, 5, 1); w.fillRect(x, y - 2, 1, 5); w.fillStyle = '#ffffff'; w.fillRect(x, y, 1, 1); continue;
    }
    if (p.pap !== undefined) { if (p.t > p.d - 10 && p.t & 1) continue; const x = Math.round(p.x + Math.sin(p.t * .2 + p.pap) * 3), y = Math.round(p.y), fl = (p.t + p.pap * 5) % 20 < 10, b_ = fl ? 7 : 9, h_ = fl ? 9 : 5; w.fillStyle = '#6d6a62'; w.fillRect(x, y, b_, h_); w.fillStyle = '#fbfaf4'; w.fillRect(x + 1, y + 1, b_ - 2, h_ - 2); w.fillStyle = '#8fa4c4'; w.fillRect(x + 2, y + 2, b_ - 4, 1); if (fl) w.fillRect(x + 2, y + 5, b_ - 4, 1); continue; }
    if (p.k !== undefined) { if (p.t > p.d - 10 && p.t & 1) continue; w.drawImage(B.kanji, p.k * 24, 0, 24, 24, Math.round(p.x) - 12, Math.round(p.y) - 12, 24, 24); }
    else { w.globalAlpha = 1 - p.t / p.d; w.fillStyle = PUDER[p.f]; w.fillRect(Math.round(p.x), Math.round(p.y), p.gr, p.gr); w.globalAlpha = 1; }
  }
  laser(cx);
  // erst ganzzahlig vergroessern, dann weich anpassen: Pixel bleiben beim Zoomen ruhig
  skala = vh / bh; P = Math.max(1, Math.min(4, Math.ceil(skala)));
  if (gross.width !== nw * P || gross.height !== nh * P) { gross.width = nw * P; gross.height = nh * P; }
  gg.imageSmoothingEnabled = false; gg.drawImage(welt, 0, 0, nw * P, nh * P);
  c.imageSmoothingEnabled = true; c.drawImage(gross, (x0 - ix) * P, (y0 - iy) * P, bw * P, bh * P, 0, 0, vw, vh);
  const zf = schuetze(); if (zf) visier(zf, x0, y0, ix, iy);
  const film = F.find(f => f.z === 'absprung' && (!ffa || f.nr === lokalNr())); if (film) minifilm(film.t);
  if (phase === 'schluss' && szene === 'kampf') siegerBild(ph);
}
// ---------- Enyas Ulti: Nacht, Krebse und das Zeichen ueber ihrem Kopf ----------
const NACHT = Array.from({ length: 170 }, (_, i) => [X0 + (i * 733 + i * i * 37) % (X1 - X0), OBEN + (i * 197 + i * i * 13) % 470, i % 9]);
function nachthimmel(ix, iy, nw, nh) {
  w.fillStyle = '#0a0c30'; w.globalAlpha = dunkel * .86; w.fillRect(ix, iy, nw, nh);
  for (const [x, y, k] of NACHT) { w.globalAlpha = dunkel * (.45 + .55 * Math.abs(Math.sin(zeit * .03 + k * 1.7 + x))); w.fillStyle = k === 1 ? '#ffe9b0' : k === 2 ? '#a8d8ff' : '#ffffff'; w.fillRect(x, y, 1, 1); if (!k) { w.fillRect(x - 1, y, 3, 1); w.fillRect(x, y - 1, 1, 3); } }
  w.globalAlpha = 1;
}
// Der Riese steht hinter Gelaender, Bruecke und Plattformen: eigene Leinwand, aus der diese Teile ausgestanzt werden
const RI = { a: 0, zu: false, l: document.createElement('canvas'), ha: [0, 0], fin: 0, dreh: [0, 0], kopf: 0 }, rg = RI.l.getContext('2d'), RX = 576, RY = 50;
function armBild(ha, holo) {                            // welches der zehn Armbilder: 0-4 scratchen, 5-7 heben, 8 ganz oben, 9 aufgeschlagen
  if (holo > 0 && holo < FINALE) { const t = FINALE - holo, z = FINALE - FINT; return t < 5 ? 5 : t < 10 ? 6 : t < 16 ? 7 : t < z - 5 ? 8 : t < z - 2 ? 7 : t < z ? 6 : t < z + 22 ? 9 : 2; }
  if (ha > 0) { if (ha < 5) return 5; if (ha < WARNT - 5) return 6; if (ha < WARNT) return 5; if (ha < WARNT + 3) return 9; if (ha < WARNT + 34) return [0, 1, 3, 4, 3, 1][(ha - WARNT) % 18 / 3 | 0]; }
  return [2, 3, 2, 1][(zeit / 14 | 0) % 4];
}
function rieseBild(ix, iy, nw, nh, cx, wx, wy) {
  const f = F.find(f => f.holo > 0) || F.find(f => f.z === 'holo'), ziel = f ? f.holo > 0 ? 1 : Math.min(1, Math.max(0, (f.t - 12) / 60)) : 0;
  RI.zu = !f; if (f) { RI.ha = [...f.ha]; RI.fin = f.holo; } else { RI.ha = [0, 0]; RI.fin = 0; }
  RI.a += Math.max(-.022, Math.min(.03, ziel - RI.a)); if (RI.a <= 0) return;
  if (RI.l.width !== nw || RI.l.height !== nh) { RI.l.width = nw; RI.l.height = nh; }
  const a = RI.a, x0 = RX + Math.round(cx * .05), hub = Math.round(Math.sin(zeit * .045) * 2), y0 = RY + hub, laut = f && f.holo > 0;
  rg.setTransform(1, 0, 0, 1, 0, 0); rg.globalCompositeOperation = 'source-over'; rg.globalAlpha = 1; rg.imageSmoothingEnabled = false; rg.clearRect(0, 0, nw, nh); rg.setTransform(1, 0, 0, 1, -ix, -iy);
  const takt = zeit % 28, nick = RI.fin > 0 && RI.fin < FINALE ? 3 : takt < 4 ? 2 : takt < 9 ? 1 : zeit % 260 < 7 ? 4 : 0;
  rg.globalAlpha = .5 + (takt < 6 ? .16 : 0) * a; rg.drawImage(B['riese-glanz'], x0 - 400, y0 - 60, 800, 520); rg.globalAlpha = 1;
  rg.drawImage(B['riese-koerper'], nick * 360, 0, 360, 440, x0 - 180, y0, 360, 440);
  for (const s of [0, 1]) {
    const m = x0 + (s ? 199 : -199), ha = RI.ha[s], sc = ha >= WARNT && ha < WARNT + 34; RI.dreh[s] += sc ? [1.6, 1, -1.4, -1.8, -1, 1][(ha - WARNT) % 18 / 3 | 0] : laut ? .16 : .04;
    const n = (Math.floor(RI.dreh[s]) % 8 + 8) % 8, warnt = ha > 0 && ha < WARNT || RI.fin > FINT && RI.fin < FINALE, b = sc && ha < WARNT + 8 ? 2 : 0;
    if (warnt) { rg.globalAlpha = .35 + .3 * Math.sin(zeit * .5); rg.fillStyle = s ? '#45d0ff' : '#ff4fae'; rg.beginPath(); rg.ellipse(m, y0 + 384, 136, 45, 0, 0, 7); rg.fill(); rg.globalAlpha = 1; }
    rg.drawImage(B['riese-platte'], n * 264, s * 96, 264, 96, m - 132, y0 + 343 + b, 264, 96);
    rg.drawImage(B['riese-arm'], armBild(ha, RI.fin) * 250, s ? 0 : 424, 250, 424, x0 + (s ? 60 : -310), y0 + 32 + b, 250, 424);
  }
  // Hologramm: wandernde Zeilen, heller Streifen, kurze Bildstoerung
  rg.globalCompositeOperation = 'source-atop'; rg.fillStyle = '#0a0626'; rg.globalAlpha = .26; for (let y = iy - (iy % 3) - 3 + (zeit >> 3) % 3; y < iy + nh; y += 3) rg.fillRect(ix, y, nw, 1);
  const band = y0 + (zeit * 2.2) % 620 - 60; rg.fillStyle = '#c8f8ff'; rg.globalAlpha = .13; rg.fillRect(ix, band, nw, 26); rg.globalAlpha = .1; rg.fillRect(ix, band + 8, nw, 8); rg.globalAlpha = 1;
  rg.globalCompositeOperation = 'source-over'; rg.setTransform(1, 0, 0, 1, 0, 0);
  const stoer = a < 1 ? 1 : zeit % 173 < 7 || RI.fin > FINT - 12 && RI.fin < FINT ? .5 : 0;
  if (stoer) for (let i = 0; i < 9; i++) { const y = Math.floor(((zeit >> 1) * 53 + i * 137) % nh), h = 3 + (i * 7 + (zeit >> 1)) % 11, dx = Math.round(Math.sin(i * 3.1 + (zeit >> 1) * 1.7) * 22 * stoer); rg.drawImage(RI.l, 0, y, nw, h, dx, y, nw, h); }
  // waechst von unten nach oben, zerfaellt von oben nach unten
  if (a < 1) { const k = Math.round(505 - a * 480) - iy; rg.clearRect(0, 0, nw, Math.max(0, k)); for (let x = 0; x < nw; x += 6) { const h = ((x * 71 + (zeit >> 2) * 37) % 41) * (1 - a * .4); rg.clearRect(x, k, 6, h); } }
  rg.globalCompositeOperation = 'destination-out'; rg.setTransform(1, 0, 0, 1, -ix + wx, -iy + wy); rg.drawImage(B.gelaender, X0, OBEN); rg.drawImage(B.bruecke, X0, OBEN); rg.fillStyle = '#000'; rg.fillRect(X0, 506, X1 - X0, 200);
  for (const p of PLATT) if (p.g) rg.drawImage(B.plattform, 160, 0, 120, 140, p.x - 60, p.y - 48, 120, 140); else rg.drawImage(B.plattform, 0, 0, 150, 48, p.x - 75, p.y - 14, 150, 48);
  rg.globalCompositeOperation = 'source-over'; w.setTransform(1, 0, 0, 1, 0, 0); w.globalAlpha = (.93 + .05 * Math.sin(zeit * .7)) * Math.min(1, a * 3); w.drawImage(RI.l, 0, 0); w.globalAlpha = 1;
  if (a < 1) { w.setTransform(1, 0, 0, 1, -ix, -iy); const y = 505 - a * 480; for (let i = 0; i < 46; i++) { const u = (zeit * .02 + i * .618) % 1; w.globalAlpha = 1 - u; w.fillStyle = i % 3 ? i % 3 > 1 ? '#8ae8ff' : '#ff86c6' : '#ffffff'; const g = i % 5 ? 2 : 3; w.fillRect(Math.round(x0 - 230 + (i * 97) % 460 + Math.sin(i + u * 5) * 6), Math.round(y - u * 70), g, g); } w.globalAlpha = 1; }
}
const HF = [['#ff4fae', '#ffbde0', '#7a1470'], ['#45d0ff', '#c8f8ff', '#1448a0'], ['#c67cfa', '#fdf0ff', '#4b1fa6']];
const bodenY = (x, l) => { for (const p of PLATT) if (l === p) return Math.abs(x - p.x) < p.b + 4 ? p.y : null; return aufBruecke(x) ? BODEN : null; };
function wellenBoden() {                                // Vorwarnung: die bedrohte Haelfte leuchtet auf, Pfeile laufen von der Mitte nach aussen
  for (const f of F) if (f.holo > 0) {
    const zeig = (x0, x1, u, k) => {
      for (const l of [0, ...PLATT]) { const a = l ? Math.max(x0, l.x - l.b) : x0, b = l ? Math.min(x1, l.x + l.b) : x1, y = l ? l.y : BODEN; if (b <= a) continue;
        w.globalAlpha = .28 + .5 * u * (.6 + .4 * Math.sin(zeit * .55)); w.fillStyle = HF[k][0]; w.fillRect(a, y - 3, b - a, 7); for (const [o_, h_] of [[10, 7], [18, 8], [27, 9]]) { w.globalAlpha *= .5; w.fillRect(a, y - o_, b - a, h_); } w.fillStyle = HF[k][1]; w.globalAlpha = .4 + .6 * u; w.fillRect(a, y - 1, b - a, 1);
        const m = (x0 + x1) / 2; for (let n = (zeit * 2.8) % 34; n < (x1 - x0) / 2; n += 34) for (const d of [-1, 1]) { const x = m + d * n; if (x > a + 4 && x < b - 4) for (let i = 0; i < 5; i++) for (const q of [i, 8 - i]) w.fillRect(Math.round(x + d * i * 2), y - 9 - q * 2, 4, 2); }
      } w.globalAlpha = 1;
    };
    for (const s of [0, 1]) if (f.ha[s] > 0 && f.ha[s] < WARNT) zeig(s ? 577 : RL, s ? RR : 575, f.ha[s] / WARNT, s);
    if (f.holo < FINALE && f.holo > FINT) zeig(RL, RR, (FINALE - f.holo) / (FINALE - FINT), 2);
  }
}
function wellenBild() {                                 // Schallwellen: Balken wie an einer Musikanzeige, vorne hoch, hinten auslaufend
  for (const f of F) if (f.holo > 0) for (const [x, d, s, n] of wellenFronten(f)) {
    const gross = s === 2, m = gross ? 576 : handMitte(s), weit = gross ? 398 : 199;
    for (const l of [0, ...PLATT]) for (let i = 0; i < (gross ? 16 : 11); i++) {
      const u = i / (gross ? 16 : 11), bx = Math.round(x / 7) * 7 - d * i * 7; if ((bx - m) * d < -6 || Math.abs(bx - m) > weit + 4 || gross && l && 0) continue; if (!l && !gross && (s ? bx < 570 : bx > 582)) continue;
      const y = bodenY(bx, l); if (y === null) continue; const h = Math.round((gross ? 132 : 84) * (l ? .62 : 1) * Math.pow(1 - u, 1.5) * (.72 + .28 * Math.sin(bx * 1.3 + zeit * .9)) / 4) * 4;
      for (let k = 0; k < h; k += 4) { w.globalAlpha = (1 - u * .8) * (.95 - k / h * .35); w.fillStyle = i === 0 ? '#ffffff' : k > h * .66 ? HF[s][1] : HF[s][0]; w.fillRect(bx - 3, y - 4 - k, 5, 3); }
    } w.globalAlpha = 1;
    if (n < (gross ? 90 : 60) && d > 0) {                // Lichtsaeule von der Platte zur Bruecke
      const u = 1 - n / (gross ? 90 : 60); w.globalAlpha = u * .75; w.fillStyle = HF[s][0]; const b = Math.round((gross ? 90 : 46) * u), h = gross ? 130 : 74; w.fillRect(m - b, BODEN - h, b * 2, h + 2); w.globalAlpha = u; w.fillStyle = '#ffffff'; w.fillRect(m - Math.round(b * .4), BODEN - h, Math.round(b * .8), h + 2); w.globalAlpha = 1;
    }
  }
}
function krebsBoden() {                                 // Lichtflecken zeigen, wo ein Krebs landet, und ein Leuchten unter Enya
  for (const q of krebse) if (q.z === 0 && q.vy > 0) {
    let b = BODEN, x = q.x + q.vx * (b - q.y) / q.vy; for (const p of PLATT) { const xp = q.x + q.vx * (p.y - q.y) / q.vy; if (p.y >= q.y && p.y < b && Math.abs(xp - p.x) < p.b) { b = p.y; x = xp; } }
    if (!aufBruecke(x) || b < q.y) continue; const n = Math.max(0, 1 - (b - q.y) / 430), l = Math.round(16 - 7 * n);
    w.globalAlpha = .25 + .6 * n; w.fillStyle = '#5ab8ff'; w.fillRect(Math.round(x) - l, b - 1, l * 2, 2); w.fillStyle = '#d6f2ff'; w.fillRect(Math.round(x) - Math.round(l * .55), b - 1, Math.round(l * 1.1), 1); w.globalAlpha = 1;
  }
  for (const f of F) { const s = zauber(f); if (!s || f.luft) continue; w.globalAlpha = s * (.3 + .08 * Math.sin(zeit * .08)); w.fillStyle = '#8a5ae0'; w.fillRect(Math.round(f.x) - 34, f.y - 2, 68, 4); w.fillStyle = '#ffdc8a'; w.fillRect(Math.round(f.x) - 22, f.y - 1, 44, 2); w.globalAlpha = 1; }
}
function krebsBild(q) {
  const x = Math.round(q.x), y = Math.round(q.y), t = zeit + q.id * 7; let b;
  if (q.z === 0) {
    b = t >> 3 & 1; const v = Math.hypot(q.vx, q.vy) || 1;
    for (let i = 26; i > 0; i--) { w.globalAlpha = (1 - i / 27) * .5; w.fillStyle = i > 15 ? '#4a6ee0' : i > 6 ? '#78c8ff' : '#e8f8ff'; const g = i > 17 ? 1 : i > 8 ? 2 : 4; w.fillRect(Math.round(x - q.vx / v * i * 2.6 - g / 2), Math.round(y - 9 - q.vy / v * i * 2.6), g, 3); } w.globalAlpha = 1;
  } else b = q.z === 1 ? 2 + (t >> 2) % 4 : 6 + q.pl * 2 + (q.t % 30 < 7 ? 1 : 0);
  if (q.z === 1 && q.t > 145 && t & 2) return;
  const g = q.z === 2 ? F[q.an] : null; w.save(); w.translate(x, q.z === 2 ? y : y - 9); if (g && g.dir < 0) w.scale(-1, 1); w.drawImage(B.krebs, b * 56, 0, 56, 44, -28, -22, 56, 44); w.restore();
}
const zauber = f => f.z === 'krebse' ? Math.min(1, f.t / 14) : f.regen > 0 && lebt(f) ? Math.min(1, f.regen / 30) : 0;      // Staerke des Zeichens 0 bis 1
function tierkreis(x, y, s, vorne) {                    // die zwoelf Sternzeichen ziehen um das Zeichen, hinten blau, vorne gold
  for (let i = 0; i < 12; i++) {
    const a = zeit * .014 + i * Math.PI / 6, tief = Math.sin(a); if (tief > 0 !== vorne) continue;
    w.globalAlpha = s * (vorne ? .55 + .45 * tief : .75 + .35 * tief); w.drawImage(B.tierkreis, i * 17, vorne ? 0 : 17, 17, 17, Math.round(x + Math.cos(a) * 62 * s) - 8, Math.round(y + 13 + tief * 19 * s - Math.cos(a) * 7) - 8, 17, 17);
  }
  w.globalAlpha = 1;
}
function zeichenBild(f) {
  const s = zauber(f); if (!s) return; const ruft = f.z === 'krebse', x = Math.round(f.x), y = Math.round(f.y - 142 + Math.sin(zeit * .045) * 3), i = ruft && f.t < 10 ? -1 : ruft && f.t < 38 ? (f.t - 10) >> 1 : 14 + (zeit >> 2) % 24;
  const kreis = ruft ? Math.max(0, Math.min(1, (f.t - 22) / 22)) : s;
  if (ruft || f.regen > 30) for (let n = 0; n < 14; n++) {      // Sternenstaub steigt aus ihren Haenden ins Zeichen
    const u = ((zeit * .018 + n * .618) % 1), v = n & 1 ? 1 : -1, r = (22 + n % 3 * 3) * (1 - u * u) * v + Math.sin(u * 9 + n) * 4; w.globalAlpha = s * Math.sin(u * Math.PI); w.fillStyle = ['#ffe9a0', '#9fdcff', '#dcaaff'][n % 3]; const g = n % 4 ? 1 : 2; w.fillRect(Math.round(x + r), Math.round(f.y - 72 - u * 66), g, g);
  }
  w.globalAlpha = 1; if (kreis > 0) tierkreis(x, y + 2, kreis, false);
  if (i >= 0) { w.globalAlpha = ruft ? 1 : s; w.drawImage(B.zeichen, i % 8 * 112, (i >> 3) * 112, 112, 112, x - 56, y - 56, 112, 112); w.globalAlpha = 1; }
  if (ruft && f.t >= 36 && f.t < 52) { const k = (f.t - 36) / 16, rad = 30 + k * 70; w.globalAlpha = 1 - k; for (let n = 0; n < 64; n++) { const a = n * Math.PI / 32; w.fillStyle = n % 4 ? '#b48cff' : '#fff2c0'; w.fillRect(Math.round(x + Math.cos(a) * rad), Math.round(y + Math.sin(a) * rad), n % 4 ? 2 : 3, n % 4 ? 2 : 3); } w.globalAlpha = 1; }      // Ring breitet sich aus
  if (kreis > 0) tierkreis(x, y + 2, kreis, true);
}
function stern(x, y, l, f) { w.fillStyle = f; for (let i = 0; i <= l; i++) { const d = i < l * .4 ? 1 : 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) w.fillRect(x + a * i - (b ? d : 0), y + b * i - (a ? d : 0), b ? 1 + d * 2 : 1, a ? 1 + d * 2 : 1); if (i < l * .5) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) w.fillRect(x + a * i, y + b * i, 1, 1); } }
function strecke(ax, ay, bx, by, g) { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))); for (let i = 0; i <= n; i++) w.fillRect(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n), g, g); }
function laser(cx) {                                   // Aufblitzen im Kirchturm, roter Laser, Leuchtspur der Kugel
  for (const f of F) {
    const t = f.t, x = Math.round(TURM.x + cx * .05), y = TURM.y;
    if (f.z === 'absprung' && t >= 84) stern(x, y, t < 92 ? t - 82 : 6 + (t >> 2) % 3, '#fff6d0');
    if (f.z !== 'turm') continue;
    const zx = Math.round(f.zx), zy = Math.round(f.zy);
    if (f !== schuetze()) {
      w.fillStyle = 'rgba(255,40,50,.09)'; strecke(x - 1, y - 1, zx - 1, zy - 1, 4); w.fillStyle = '#ff5a60'; strecke(x, y, zx, zy, 1);
      w.fillStyle = 'rgba(255,30,40,.42)'; w.beginPath(); w.arc(zx + .5, zy + .5, 11 + (zeit >> 2) % 2, 0, 7); w.fill(); w.fillStyle = '#ff2a34'; w.fillRect(zx - 2, zy - 1, 5, 3); w.fillRect(zx - 1, zy - 2, 3, 5); w.fillStyle = '#ffffff'; w.fillRect(zx, zy, 1, 1);
    }
    stern(x, y, f.kt < 6 ? 20 - f.kt * 2 : 4 + (zeit >> 3) % 3, f.kt < 6 ? '#ffd24a' : '#fff6d0');
    if (f.kt < 9) { w.globalAlpha = 1 - f.kt / 9; w.fillStyle = '#ffb347'; strecke(x, y, f.kx, f.ky, 3); w.fillStyle = '#ffffff'; strecke(x + 1, y + 1, f.kx + 1, f.ky + 1, 1); w.globalAlpha = 1; }
  }
}
function visier(f, x0, y0, ix, iy) {                   // Blick durchs Zielfernrohr: alles dunkel, in der Linse doppelt so nah
  const x = (f.zx - x0) * skala, y = (f.zy - y0) * skala, R = vh * .35, stoss = f.kt < 12 ? 1 - f.kt / 12 : 0, r = R / (skala * (2 - stoss * .25)), auf = Math.min(1, f.t / 14);
  c.save(); c.fillStyle = 'rgba(5,8,13,' + (.8 * auf).toFixed(2) + ')'; c.fillRect(0, 0, vw, vh);
  c.beginPath(); c.arc(x, y, R * auf, 0, 7); c.clip(); c.fillStyle = '#05080c'; c.fillRect(x - R, y - R, R * 2, R * 2);
  c.imageSmoothingEnabled = false; c.drawImage(welt, f.zx - ix - r, f.zy - iy - r, r * 2, r * 2, x - R, y - R, R * 2, R * 2);
  c.fillStyle = 'rgba(90,255,180,.07)'; c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); if (auf < 1) return;
  c.imageSmoothingEnabled = false; const q = R * 100 / 88; c.drawImage(B.visier, x - q, y - q, q * 2, q * 2);
  const p = q / 100, ja = imZiel(zielVon(f), f.zx, f.zy), n = ja ? 5 : 3; c.fillStyle = '#ff2a34'; c.fillRect(x - n / 2 * p, y - n / 2 * p, n * p, n * p);
  if (ja) for (const a of [-1, 1]) for (const b of [-1, 1]) { c.fillRect(x + a * 26 * p - (a > 0 ? 10 * p : 0), y + b * 26 * p - 1.5 * p, 10 * p, 3 * p); c.fillRect(x + a * 26 * p - 1.5 * p, y + b * 26 * p - (b > 0 ? 10 * p : 0), 3 * p, 10 * p); }
  { const g = zielVon(f), dx = g.x - f.zx, dy = g.y - 50 - f.zy; if (!g.weg && Math.hypot(dx, dy) > r * .8) {      // Pfeil am Rand: dort ist der Gegner
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx)); const a = (112 + (zeit >> 3) % 2 * 3) * p; c.fillStyle = '#0a0c12'; c.beginPath(); c.moveTo(a + 21 * p, 0); c.lineTo(a - 4 * p, -17 * p); c.lineTo(a - 4 * p, 17 * p); c.fill(); c.fillStyle = PFARBE[g.nr]; c.beginPath(); c.moveTo(a + 15 * p, 0); c.lineTo(a, -11 * p); c.lineTo(a, 11 * p); c.fill(); c.restore(); } }
  if (f.kt < 4) { c.fillStyle = 'rgba(255,240,200,' + (.36 - f.kt * .09) + ')'; c.fillRect(0, 0, vw, vh); }
  // Schuesse und Zeit neben dem Visier
  const s = Math.max(2, Math.round(vh / 180)), rechts = x + q + 62 * s < vw, tx = rechts ? x + q + 24 * s : x - q - 54 * s, zeit_ = Math.max(0, (ZIELZEIT - f.t) / 60);
  for (let i = 0; i < SCHUESSE; i++) { const a = i < f.sch, X = tx + i * 9 * s, Y = y - 4 * s; c.fillStyle = '#0a0c12'; c.fillRect(X - s, Y - s, 8 * s, 20 * s); c.fillStyle = a ? '#c86a34' : '#2a2d38'; c.fillRect(X + s, Y, 4 * s, 5 * s); c.fillStyle = a ? '#e0a63c' : '#3a3e4a'; c.fillRect(X, Y + 5 * s, 6 * s, 13 * s); if (a) { c.fillStyle = '#ffe59a'; c.fillRect(X + s, Y + 6 * s, s, 11 * s); } }
  c.font = '700 ' + 15 * s + 'px "Pixelify Sans", monospace'; c.textBaseline = 'alphabetic'; c.lineWidth = 4 * s; c.lineJoin = 'round'; c.strokeStyle = '#0a0c12'; c.fillStyle = zeit_ < 2 ? '#ff5a4a' : '#ffd24a'; const T_ = zeit_.toFixed(1); c.strokeText(T_, tx, y - 10 * s); c.fillText(T_, tx, y - 10 * s);
}
function minifilm(t) {                                 // schwarze Balken und die Nahaufnahme im Kirchturm
  const b = Math.round(vh * .09 * Math.min(1, t / 12) * Math.min(1, (FILM - t) / 8));
  if (t > 98) {
    const u = Math.min(1, (t - 98) / 9), S = Math.max(vw / 236, vh / 132), v = (t - 98) / (FILM - 98), ox = (vw - 256 * S) / 2 + (5 - v * 10) * S, oy = (vh - 144 * S) / 2, k = vw * 1.3 * (1 - u) - vh * .3 * u;
    c.save(); c.beginPath(); c.moveTo(k + vh * .3, 0); c.lineTo(vw, 0); c.lineTo(vw, vh); c.lineTo(k, vh); c.closePath(); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(B.turm, ox, oy, 256 * S, 144 * S);
    const n = 54, atem = (t >> 4) % 2; c.drawImage(B['figur-spaeher'], n % 8 * 192, Math.floor(n / 8) * 112, 192, 112, ox + (2 + v * 3) * S, oy + (13 + atem * .5) * S, 192 * S, 112 * S);
    if (t > 138 && t < 158) { const l = (t < 148 ? t - 138 : 158 - t) * 1.6, X = ox + (140 + v * 3) * S, Y = oy + 62.5 * S; c.fillStyle = '#ffffff'; c.fillRect(X - l * S, Y - S / 2, l * 2 * S, S); c.fillRect(X - S / 2, Y - l * S, S, l * 2 * S); c.fillRect(X - 2 * S, Y - 2 * S, 4 * S, 4 * S); }
    if (u < 1) { c.strokeStyle = '#ffd24a'; c.lineWidth = 6 * S / 2; c.beginPath(); c.moveTo(k + vh * .3, 0); c.lineTo(k, vh); c.stroke(); }
    c.restore(); if (t > FILM - 8) { c.fillStyle = 'rgba(5,8,13,' + ((t - FILM + 8) / 8).toFixed(2) + ')'; c.fillRect(0, 0, vw, vh); }
  }
  c.fillStyle = '#08080c'; c.fillRect(0, 0, vw, b); c.fillRect(0, vh - b, vw, b);
}
// ---------- Siegerauftritt am Ende des Spiels: grosse Figur mit eigener Pose, «ez win», Konfetti ----------
const SI = { l: document.createElement('canvas'), texte: {} }, sc = SI.l.getContext('2d');
const SIEG = [      // Farben (dunkel, mittel, hell), Bilder der Figur, eigener Spruch
  { f: ['#3a1f0a', '#c4661a', '#ffb52e'], b: 'figur-cyril', t: 'Schulschluss!' }, { f: ['#0a2a22', '#1e7a4e', '#5fd06a'], b: 'figur-mattia', t: 'Alles nach Plan.' }, { f: ['#3a120a', '#c43a1a', '#ff8a2e'], b: 'figur-matteo', t: '¡Muy fácil!' },
  { f: ['#360a26', '#b8285e', '#ff7aa8'], b: 'figur-enya', t: 'Und Schnitt!' }, { f: ['#1e1a2e', '#8a6a1e', '#ffd86a'], b: 'figur-anzug', t: 'Nicht versichert!' }, { f: ['#1a0c44', '#5a2cc8', '#c67cfa'], b: 'figur-nanes-dj', t: 'Der Drop sitzt!' } ];
const siegerNr = () => ffa ? Math.max(0, punkte.indexOf(1)) : punkte[0] > punkte[1] ? 0 : 1;
function siegPose(i, t) {                               // Bildnummer, Hoehe ueber dem Boden, Drehung
  const u = t % 150, h = a => Math.abs(Math.sin(a)) * 5;
  if (i === 0) return u < 40 ? [[NR.s1a, NR.s1b, NR.s2b, NR.s1b, NR.s2b][u >> 3], 0] : u < 60 ? [NR.s3b, u < 50 ? 5 : 0] : u < 84 ? [NR.salto0 + ((u - 60) / 3 | 0), Math.sin((u - 60) / 24 * Math.PI) * 24] : [NR.schild, h(t * .1)];
  if (i === 1) { const v = u - 100; return v >= 0 && v < 32 ? [NM.kick0 + (v >> 2), Math.sin(v / 32 * Math.PI) * 20] : v >= 32 ? [NM.rolle0, 0] : u % 25 < 7 ? [NM.schuss1 + (u % 25 > 2 ? 2 : 0), 0] : [NM.deck, 0]; }
  if (i === 2) return u < 8 ? [NT.flip0, 4] : u < 14 ? [NT.flip1, 3] : u < 86 ? [NT.wirbel0 + ((u - 14) >> 2) % 6, 0] : u < 92 ? [NT.flip2, 4] : u < 98 ? [NT.flip3, 4] : [u % 20 < 10 ? NT.ruf0 : NT.hoch, u % 20 < 10 ? 0 : 7];
  if (i === 3) return u < 48 ? [NE.surf0 + (u / 6 | 0), Math.sin(u / 48 * Math.PI) * 24] : u < 100 ? [u % 24 < 12 ? NE.ruf2 : NE.ruf3, u % 24 < 12 ? 0 : 3] : [u < 112 ? NE.foto0 : NE.foto1, 0];
  if (i === 4) return u < 70 ? [NP.pose, 0] : u < 110 ? [NP.verw1, h(t * .16)] : [u % 16 < 8 ? NP.spruch1 : NP.deck, 0];
  return u < 90 ? [u % 28 < 14 ? NN.hol1 : NN.hocke, u % 28 < 14 ? 5 : 0] : [u % 16 < 8 ? NN.mix0 : NN.mix1, 0];
}
function pixelText(t, g, farbe) {                       // Text ohne weiche Raender, mit dunklem Umriss, wird gemerkt
  const k = t + g + farbe; if (SI.texte[k]) return SI.texte[k]; const a = document.createElement('canvas'), x = a.getContext('2d', { willReadFrequently: true }), fo = 'bold ' + g + 'px monospace'; x.font = fo; const b = Math.ceil(x.measureText(t).width) + 6, h = Math.ceil(g * 1.4) + 4; a.width = b; a.height = h;
  x.font = fo; x.textBaseline = 'middle'; x.fillText(t, 3, h / 2); const d = x.getImageData(0, 0, b, h), n = x.createImageData(b, h), an = (i, j) => i >= 0 && j >= 0 && i < b && j < h && d.data[(j * b + i) * 4 + 3] > 110, c0 = [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16));
  for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) { const q = (j * b + i) * 4; if (an(i, j)) { n.data.set([...c0, 255], q); } else if (an(i - 1, j) || an(i + 1, j) || an(i, j - 1) || an(i, j + 1) || an(i - 1, j - 1) || an(i + 1, j - 1) || an(i, j - 2)) n.data.set([18, 10, 28, 255], q); } x.putImageData(n, 0, 0);
  if (Object.keys(SI.texte).length > 60) SI.texte = {}; return SI.texte[k] = a;
}
function siegerBild(t) {
  const nr = siegerNr(), f = F[nr]; if (!f) return; const i = K.indexOf(f.k), S = SIEG[i], hoch = asp < 1.35, vH = Math.round(hoch ? Math.max(170, 212 / asp) : Math.max(150, Math.min(168, 298 / asp))), vW = Math.round(vH * asp), hx = Math.round(hoch ? vW * .5 : Math.max(74, vW * .255)), bo = Math.round(vH * (hoch ? .93 : innerHeight < 470 ? .845 : .9)), s = sc;
  if (SI.l.width !== vW || SI.l.height !== vH) { SI.l.width = vW; SI.l.height = vH; } s.imageSmoothingEnabled = false; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, vW, vH);
  const auf = Math.min(1, t / 13);                       // schraege Streifen wischen ueber die Arena
  s.save(); s.beginPath(); const k = -vH * .5 + (vW + vH) * auf; s.moveTo(0, 0); s.lineTo(k + vH * .5, 0); s.lineTo(k, vH); s.lineTo(0, vH); s.closePath(); s.clip();
  s.fillStyle = S.f[0]; s.fillRect(0, 0, vW, vH);
  for (let n = 0; n < 16; n++) { const a = n * Math.PI / 8 + t * .006; s.globalAlpha = .55; s.fillStyle = S.f[1]; s.beginPath(); s.moveTo(hx, bo - 56); s.lineTo(hx + Math.cos(a) * 700, bo - 56 + Math.sin(a) * 700); s.lineTo(hx + Math.cos(a + .2) * 700, bo - 56 + Math.sin(a + .2) * 700); s.fill(); }      // Strahlen
  s.globalAlpha = .16; s.fillStyle = S.f[2]; for (let y = 0; y < 5; y++) for (let x = 0; x < vW / 14 + 1; x++) { const g = 5 - y; s.fillRect(x * 14 + (y & 1) * 7 - (t * .2 | 0) % 14, vH - 4 - y * 7, g, g); } s.globalAlpha = 1;
  s.fillStyle = S.f[0]; s.fillRect(0, bo + 1, vW, vH); s.fillStyle = S.f[1]; s.fillRect(0, bo + 1, vW, 2); s.fillStyle = S.f[2]; s.fillRect(0, bo, vW, 1);
  s.globalAlpha = .5; s.fillStyle = S.f[2]; s.beginPath(); s.ellipse(hx, bo + 3, 46, 5, 0, 0, 7); s.fill(); s.globalAlpha = 1;
  const da = t - 12, lande = 10, u = da - lande;
  siegHinten(i, u, hx, bo, s); if (i === 4 && u > 9) scheinRegen(u - 9, s, vW, vH, 0);
  if (u > 4) { let n = 0; for (const g of F) if (g !== f) {      // die Verlierer liegen klein am Rand, Sterne kreisen
    const x = hoch ? hx + (n ? n * 40 - 60 - (n > 1 ? -30 : 20) : 78) : vW - 44 - n * 34, w_ = Math.min(1, (u - 4 - n * 5) / 8); n++; if (w_ <= 0 || !g.k.eigen) continue; const z = { 'figur-cyril': NR, 'figur-mattia': NM, 'figur-matteo': NT, 'figur-enya': NE, 'figur-peer': NP, 'figur-nanes': NN }[g.k.bild].weh;
    s.save(); s.translate(Math.round(x + (1 - w_) * 60), bo - 8); s.scale(.5, .5); s.rotate(-Math.PI / 2); s.globalAlpha = .92; s.drawImage(B[g.k.bild], z % 8 * 192, Math.floor(z / 8) * 112, 192, 112, -112, -50, 192, 112); s.restore();
    for (let m = 0; m < 3; m++) { const a = t * .12 + m * 2.1; s.fillStyle = '#ffe07a'; s.fillRect(Math.round(x + 22 + Math.cos(a) * 9) - 28 * 0, Math.round(bo - 22 + Math.sin(a) * 3), 2, 2); }
  } }
  if (da >= 0) {                                         // die Figur springt herein, federt ab und zeigt ihre Pose
    const [n0, h0] = u < 0 ? [i === 0 ? NR.faellt : i === 1 ? NM.faellt : i === 2 ? NT.faellt : i === 3 ? NE.faellt : i === 4 ? NP.faellt : NN.faellt, 0] : u < 9 ? [i === 0 ? NR.hocke : i === 1 ? NM.hocke : i === 2 ? NT.hocke : i === 3 ? NE.hocke : i === 4 ? NP.hocke : NN.hocke, 0] : siegPose(i, u - 9), y = u < 0 ? bo - (1 - Math.pow(da / lande, 2)) * (vH + 20) : bo - h0;
    const q = u >= 0 && u < 6 ? 1 - .16 * (1 - u / 6) : 1; s.save(); s.translate(hx, Math.round(y)); s.scale(2 - q, q); s.drawImage(B[S.b], n0 % 8 * 192, Math.floor(n0 / 8) * 112, 192, 112, -96, -104, 192, 112); s.restore();
    if (u >= 0 && u < 14) for (let m = 0; m < 16; m++) { const v = m & 1 ? 1 : -1, g = 5 - (u / 3 | 0); s.globalAlpha = 1 - u / 14; s.fillStyle = m % 3 ? '#e8ddd0' : S.f[2]; if (g > 0) s.fillRect(Math.round(hx + v * (14 + u * (1.4 + m * .22))), Math.round(bo - 3 - Math.sin(u / 14 * Math.PI) * (m % 5) * 3), g, g); } s.globalAlpha = 1;
  }
  siegVorne(i, u, hx, bo, s, vW, vH);
  const tx = hoch ? hx : Math.round(hx + 58 + (vW - hx - 58) / 2), ty = hoch ? Math.round(vH * .2) : Math.round(vH * .33), v = u - 12;
  if (v >= 0) {                                          // «ez win» knallt herein und wippt danach im Takt
    const z = v < 8 ? 1 + Math.pow(1 - v / 8, 2) * 3.4 : 1 + Math.max(0, Math.sin(v * .16)) * .05, dy = Math.sin(v * .08) * 2; s.save(); s.translate(tx, ty + dy); s.rotate(-.09 + (v < 14 ? Math.sin(v * 2) * .03 : 0)); s.scale(z, z); s.globalAlpha = Math.min(1, v / 4); s.drawImage(B.sieg, 0, i * 62, 150, 62, -75, -31, 150, 62); s.restore();
    if (v >= 7 && v < 22) { const g = (v - 7) / 15; s.globalAlpha = 1 - g; s.fillStyle = '#ffffff'; for (let m = 0; m < 22; m++) { const a = m * .2856, d = 40 + g * 50; s.fillRect(Math.round(tx + Math.cos(a) * d * 1.5), Math.round(ty + Math.sin(a) * d * .7), 3, 3); } s.globalAlpha = 1; }
    if (v > 14) { const e = Math.min(1, (v - 14) / 7), a = pixelText((N.rolle ? namen(nr) : f.k.name) + ' gewinnt!', 11, '#ffffff'), b = pixelText(S.t, 9, S.f[2]); s.globalAlpha = e; s.drawImage(a, Math.round(tx - a.width / 2 + (1 - e) * 40), ty + 33); s.drawImage(b, Math.round(tx - b.width / 2 - (1 - e) * 40), ty + 49); s.globalAlpha = 1; }
  }
  if (u > 12) for (let n = 0; n < 70; n++) {               // Konfetti
    const v_ = .5 + (n * 37 % 10) / 14, w_ = u - 12 - n * .8, y = (w_ * v_) % (vH + 12) - 8; if (w_ < 0) continue; const x = (n * 53 + Math.sin(t * .04 + n) * 9 + n * n) % vW, d = Math.sin(t * .13 + n * 2); s.fillStyle = [S.f[2], '#ffffff', S.f[1], '#45d0ff', '#ff4fae', '#ffe95a'][n % 6]; s.fillRect(Math.round(x), Math.round(y), d > 0 ? 3 : 2, Math.abs(d) > .5 ? 3 : 1);
  }
  if (u >= 0 && u < 3 || v >= 7 && v < 9) { s.globalAlpha = .55; s.fillStyle = '#ffffff'; s.fillRect(0, 0, vW, vH); s.globalAlpha = 1; }
  s.restore(); if (auf < 1) { s.strokeStyle = S.f[2]; s.lineWidth = 5; s.beginPath(); s.moveTo(k + vH * .5, 0); s.lineTo(k, vH); s.stroke(); }
  const st = t < 13 ? 0 : u >= 0 && u < 8 ? 8 - u : v >= 6 && v < 15 ? 15 - v : 0, j = vh / vH; c.imageSmoothingEnabled = false; c.drawImage(SI.l, Math.sin(t * 2.3) * st * j * .35, Math.cos(t * 3.1) * st * j * .35, vW * j, vH * j);
}
function siegHinten(i, u, x, y, s) {                    // hinter der Figur
  if (u < 9) return; const t = u - 9, e = Math.min(1, t / 20);
  if (i === 0) kanjiRing(t, x, y - 52, e, s, false);
  if (i === 3 && B.zeichen) { s.globalAlpha = e; const n = Math.min(13, t >> 2), m = n < 13 ? n : 14 + (t >> 2) % 24; s.drawImage(B.zeichen, m % 8 * 112, (m >> 3) * 112, 112, 112, x - 84, y - 146, 168, 168); s.globalAlpha = 1; }
  if (i === 5) for (let n = 0; n < 13; n++) { const h = Math.round((18 + 62 * Math.abs(Math.sin(n * 1.7 + t * .13)) * (.6 + .4 * Math.sin(t * .22 + n))) * e / 5) * 5; for (let k = 0; k < h; k += 5) { s.fillStyle = k > 60 ? '#ff4fae' : k > 32 ? '#c67cfa' : '#45d0ff'; s.globalAlpha = .75; s.fillRect(x - 72 + n * 11, y - 4 - k, 9, 4); } s.globalAlpha = 1; }
  if (i === 2) for (let n = 0; n < 3; n++) { const w_ = (t * 1.1 + n * 26) % 78; s.globalAlpha = (1 - w_ / 78) * .6; s.strokeStyle = '#ffe0b0'; s.lineWidth = 2; s.beginPath(); s.ellipse(x, y - 1, 14 + w_, (14 + w_) * .16, 0, 0, 7); s.stroke(); s.globalAlpha = 1; }
}
function scheinRegen(t, s, vW, vH, vorne) {
  for (let n = vorne; n < 34; n += 2) { const g = vorne ? .85 : .55, w_ = t * (vorne ? .95 : .6) + n * 47 % (vH + 40), py = w_ % (vH + 40) - 20, px = (n * 89 + n * n * 7 + Math.sin(t * .03 + n) * 14) % (vW + 20) - 10; if (t < 40 && w_ > vH) continue; if (vorne && Math.abs(px - vW * .255) < 34) continue; s.save(); s.translate(Math.round(px), Math.round(py)); s.rotate(Math.sin(t * .05 + n) * .7); s.scale(g, g); s.globalAlpha = Math.min(1, t / 20) * (vorne ? 1 : .8); s.drawImage(B.geld, (t + n * 5 >> 3) % 4 * 34, (n * 5 >> 1) % 6 * 34, 34, 34, -17, -17, 34, 34); s.restore(); }
}
function kanjiRing(t, x, y, e, s, vorne) { for (let n = 0; n < 12; n++) { const a = t * .03 + n * Math.PI / 6, q = Math.sin(a); if (q > 0 !== vorne) continue; s.globalAlpha = e * (vorne ? 1 : .6); s.drawImage(B.kanji, n * 24, vorne ? 0 : 24, 24, 24, Math.round(x + Math.cos(a) * 62 * e) - 12, Math.round(y + q * 17 * e) - 12, 24, 24); } s.globalAlpha = 1; }
function siegVorne(i, u, x, y, s, vW, vH) {
  if (u < 9) return; const t = u - 9, e = Math.min(1, t / 20), z = t % 150;
  if (i === 0) kanjiRing(t, x, y - 52, e, s, true);
  if (i === 1) {                                         // Ball: dreimal hochhalten, dann Fallrueckzieher
    const v = z < 100 ? (z % 25) / 25 : -1; let bx = x + 38, by; if (v >= 0) by = y - 26 - Math.sin((v < .16 ? 0 : (v - .16) / .84) * Math.PI) * (z < 75 ? 34 : 58); else { const w_ = z - 100; bx = w_ < 13 ? x + 38 - w_ * 1.2 : x + 22 + (w_ - 13) * 9; by = w_ < 13 ? y - 26 - Math.sin(w_ / 26 * Math.PI) * 62 : y - 88 + (w_ - 13) * 1.6; } if (bx < vW + 20 && e >= 1) s.drawImage(B.ball, (t >> 2) % 4 * 20, 0, 20, 20, Math.round(bx) - 10, Math.round(by) - 10, 20, 20);
  }
  if (i === 3 && z >= 112 && z < 122) { s.globalAlpha = 1 - (z - 112) / 10; s.fillStyle = '#ffffff'; s.fillRect(0, 0, vW, vH); s.globalAlpha = 1; }
  if (i === 4) scheinRegen(t, s, vW, vH, 1);
  if (i === 5) for (let n = 0; n < 26; n++) { const w_ = (t * .012 + n * .618) % 1; s.globalAlpha = (1 - w_) * .3 * e; s.fillStyle = '#e8ecf4'; const g = 3 + w_ * 7 | 0; s.fillRect(Math.round(x + (n % 2 ? 22 : -26) + Math.sin(w_ * 7 + n) * (3 + w_ * 14)), Math.round(y - 2 - w_ * 66), g, 1 + (n % 2)); } s.globalAlpha = 1;
}
function plattformen() {                                // Seil quer ueber das Tal, Gondeln und haengende Brueckenstuecke
  const seil = x => Math.round(200 + 10 * Math.sin((x + 224) / 1600 * Math.PI * 3)), linie = (x, y0, y1) => { w.fillStyle = '#1a1e26'; w.fillRect(x - 1, y0, 3, y1 - y0); w.fillStyle = '#8b95a3'; w.fillRect(x, y0, 1, y1 - y0); };
  for (let x = X0 - 10; x < X1 + 10; x += 2) { const y = seil(x); w.fillStyle = '#1a1e26'; w.fillRect(x, y - 1, 2, 4); w.fillStyle = '#5d6775'; w.fillRect(x, y, 2, 1); }
  for (const p of PLATT) {
    if (p.g) { linie(p.x, seil(p.x), p.y - 44); w.fillStyle = '#12151b'; w.fillRect(p.x - 14, seil(p.x) - 5, 28, 8); w.fillStyle = '#c42a28'; w.fillRect(p.x - 12, seil(p.x) - 4, 24, 4); w.fillStyle = '#c9d1d8'; for (const a of [-9, 8]) w.fillRect(p.x + a - 1, seil(p.x) - 2, 3, 3); w.drawImage(B.plattform, 160, 0, 120, 140, p.x - 60, p.y - 48, 120, 140); }
    else { for (const a of [-63, 62]) linie(p.x + a, seil(p.x + a), p.y - 12); w.drawImage(B.plattform, 0, 0, 150, 48, p.x - 75, p.y - 14, 150, 48); }
  }
}
function leben() {                                     // Wasser, Voegel, fallende Planken
  w.setTransform(1, 0, 0, 1, -Math.floor(cam.x - cam.h * asp / 2), -Math.floor(H - cam.h - cam.u));
  for (const g of GISCHT) { g.y += .10 + (g.y - 500) / 620; if (g.y > 650) { g.y = 505; g.s = Math.random() * 1.7 - .85; } const x = zw(g.y, MX) + g.s * zw(g.y, MW); w.fillStyle = g.l > 4 ? '#eef7f3' : '#c3e2db'; w.fillRect(Math.round(x), Math.round(g.y), Math.round(g.l * (.4 + (g.y - 500) / 170)) + 1, 1); }
  w.fillStyle = '#22303a';
  for (let i = 0; i < 6; i++) { const t = zeit * .35 + i * 61, x = Math.round((t + i * 190) % (W + 80) - 40), y = Math.round(566 + i % 3 * 13 + Math.sin(t / 40) * 9), f = (zeit + i * 9) % 32 < 16; w.fillRect(x, y, 1, 1); for (const s of [-1, 1]) { w.fillRect(x + s, y - 1, 1, 1); w.fillRect(x + s * 2, y - (f ? 2 : 1), 1, 1); w.fillRect(x + s * 3, y - (f ? 2 : 0), 1, 1); } }
  for (const p of PLANKEN) { const t = (zeit + p.t) % 660; if (t > 95) continue; w.save(); w.translate(p.s ? RR + 14 + p.t % 23 : RL - 14 - p.t % 23, BODEN + 12 + t * t * .02); w.rotate(t * .06); w.fillStyle = '#a98a68'; const l = 9 - t / 16; w.fillRect(-l / 2, -1, l, 2); w.restore(); }
}
const PUDER = ['#ffffff', '#ffe58c', '#ffb4c2', '#d9c7a6', '#3fc4c6', '#86e4dc', '#ffffff', '#5ab8ff', '#d6f2ff', '#ffe9a0', '#ff3f7a', '#ff9a2b', '#ffe03c', '#3fd672', '#35b8ff', '#a066ff'];
function schallwelle(q) {                              // drei Boegen, die mit der Entfernung groesser werden
  const d = Math.sign(q.vx); for (let i = 0; i < 3; i++) { const r = 19 + q.t * .5 - i * 5; w.lineWidth = 4 - i; w.globalAlpha = Math.max(0, Math.min(1, 1.3 - q.t / 42) * (1 - i * .22)); w.strokeStyle = i ? '#ff8a5a' : '#ff5a4a'; w.beginPath(); w.ellipse(Math.round(q.x - d * i * 9), Math.round(q.y), r * .5, r, 0, d > 0 ? -1.25 : Math.PI - 1.25, d > 0 ? 1.25 : Math.PI + 1.25); w.stroke(); } w.globalAlpha = 1;
}
function spruchBild(f) {                               // Sprechblase neben dem Kopf, klappt kurz auf
  if (!(f.blase > 0) || !lebt(f)) return; const a = 84 - f.blase, g = a < 4 ? .55 + a * .15 : a < 7 ? 1.08 : 1, x = Math.round(f.x + f.dir * 52), y = Math.round(f.y - 104); if (f.blase < 10 && f.blase & 2) return;
  w.save(); w.translate(x - f.dir * 40, y); w.scale(g, g); w.drawImage(B.sprueche, f.sp * 120, f.dir > 0 ? 0 : 46, 120, 46, f.dir > 0 ? -20 : -100, -44, 120, 46); w.restore();
}
function beleidigtBild(f) {                            // Gewitterwolke ueber dem Kopf: schlaegt schwaecher
  if (!(f.belei > 0) || !lebt(f) || fort(f) || f.z === 'plan' || f.belei < 40 && f.belei & 4) return; const x = Math.round(f.x), y = Math.round(f.y) - 116 - (f.k.hoch || 0) + (zeit % 50 < 25 ? 0 : 1), R = (c_, a, b, l, h) => { w.fillStyle = c_; w.fillRect(x + a, y + b, l, h); };
  R('#1d1a28', -11, -1, 23, 8); R('#1d1a28', -8, -4, 16, 12); R('#1d1a28', -4, -7, 10, 4); R('#6d6a80', -10, 0, 21, 6); R('#6d6a80', -7, -3, 14, 4); R('#8f8ca6', -3, -6, 8, 4); R('#8f8ca6', -8, 0, 9, 2);
  if (zeit % 40 < 5) { R('#ffe07a', 0, 7, 3, 3); R('#ffe07a', -2, 10, 3, 3); R('#ffe07a', -1, 13, 2, 3); } else for (let i = 0; i < 3; i++) R('#7fc4ff', -7 + i * 6, 9 + (zeit + i * 5) % 14 / 2, 1, 3);
}
const imAnzug = f => f.geld > 0 || f.z === 'anzug' && f.t >= 38;
function geldBild(art, i, x, y, w_ = 0) { w.save(); w.translate(x, y); if (w_) w.rotate(w_); w.drawImage(B.geld, i * 34, art * 34, 34, 34, -17, -17, 34, 34); w.restore(); }
function goldschein(f) {                               // goldener Rand: Peer ist unverwundbar
  if (!(f.geld > 0) || f.weg) return; if (f.geld < 60 && f.geld & 4) return; weissBild(f, eigenesBild(f, f.z === 'luft' ? 'hoch' : f.z), '#ffcf4a', .34 + .16 * Math.sin(zeit * .12));
}
function geldWirbel(f, vorne) {                        // Wirbel aus Scheinen und Muenzen unter Peer, unten schmal, oben breit
  if (!(f.geld > 0) || f.z !== 'geld' || f.weg) return; const h = Math.max(20, Math.min(BODEN + 6 - f.y, 190)), a0 = Math.min(1, f.geld / 24, (f.t + 4) / 16), x = Math.round(f.x), y0 = f.y + h;
  w.lineWidth = 2; for (let i = 0; i < 9; i++) { const u = i / 8, r = 10 + 30 * u, y = Math.round(y0 - u * h), a = zeit * .16 + i * .9; w.globalAlpha = a0 * (.5 - u * .12); w.strokeStyle = i & 1 ? '#ffe9a0' : '#cfe8ff'; w.beginPath(); if (vorne) w.ellipse(x + Math.sin(a) * 3, y, r, r * .26, 0, .15, Math.PI - .15); else w.ellipse(x + Math.sin(a) * 3, y, r, r * .26, 0, Math.PI + .15, -.15); w.stroke(); }
  for (let i = 0; i < 15; i++) {
    const u = (i * .618 + zeit * .0042) % 1, a = zeit * .105 + i * i * 1.7, tief = Math.sin(a); if (tief > 0 !== vorne) continue; const r = 14 + 34 * u;
    w.globalAlpha = a0 * Math.min(1, (1 - u) * 6, u * 8 + .2) * (vorne ? 1 : .72); geldBild(i % 5 === 4 ? 6 : i % 6, ((zeit >> 3) + i) % 4, Math.round(x + Math.cos(a) * r), Math.round(y0 - 6 - u * (h - 4) + tief * r * .24), i % 5 === 4 ? 0 : Math.sin(zeit * .05 + i) * .6);
  }
  w.globalAlpha = 1;
}
const silh = document.createElement('canvas'), sg = silh.getContext('2d'); silh.width = 192; silh.height = 112;
function weissBild(f, n, farbe = '#fffbe6', rand = 0) {                             // Silhouette in Weissgold
  sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, 192, 112); sg.drawImage(B['figur-anzug'], n % 8 * 192, Math.floor(n / 8) * 112, 192, 112, 0, 0, 192, 112); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = farbe; sg.fillRect(0, 0, 192, 112);
  if (rand) { w.save(); w.translate(Math.round(f.x), Math.round(f.y)); w.scale(f.dir, 1); w.globalAlpha = rand; for (const [u, v] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1]]) w.drawImage(silh, -96 + u, -104 + v); w.restore(); return; }
  w.save(); w.translate(Math.round(f.x), Math.round(f.y)); w.scale(f.dir, 1); const a = w.globalAlpha; w.globalAlpha = a * .3; for (const [u, v] of [[-3, 0], [3, 0], [0, -3], [0, 2]]) w.drawImage(silh, -96 + u, -104 + v); w.globalAlpha = a; w.drawImage(silh, -96, -104); w.restore();
}
function anzugHinten(f) {                              // goldene Lichtstrahlen beim Umziehen
  if (f.z !== 'anzug' || f.t < 26) return; const t = f.t, a = t < 38 ? (t - 26) / 12 : Math.max(0, 1 - (t - 38) / 24); w.save(); w.translate(Math.round(f.x), Math.round(f.y) - 56);
  for (let i = 0; i < 16; i++) { const b = i * Math.PI / 8 + t * .012, l = 90 + a * 420; w.globalAlpha = a * (i & 1 ? .34 : .5); w.fillStyle = i & 1 ? '#ffe9a0' : '#fff6d0'; w.beginPath(); w.moveTo(0, 0); w.lineTo(Math.cos(b - .07) * l, Math.sin(b - .07) * l); w.lineTo(Math.cos(b + .07) * l, Math.sin(b + .07) * l); w.fill(); } w.restore(); w.globalAlpha = 1;
}
function anzugBild(f) {                                // Policen wirbeln um ihn, Blitz, dann glaenzt die Brille
  if (f.z !== 'anzug') return; const t = f.t, x = Math.round(f.x), y = Math.round(f.y);
  if (t < 24) { const g = 5 + t * .5; for (let i = 3; i > 0; i--) { w.globalAlpha = .16 * Math.min(1, t / 8); w.fillStyle = '#ffd86a'; w.beginPath(); w.arc(x + f.dir * 4, y - 52, g * i * .8, 0, 7); w.fill(); } }
  if (t > 8 && t < 46) for (let i = 0; i < 22; i++) { const u = i / 22, a = t * .19 + i * 1.7, r = (64 - 22 * u) * Math.min(1, (t - 8) / 12) * (t > 34 ? 1 + (t - 34) * .12 : 1), px = Math.round(x + Math.cos(a) * r), py = Math.round(y - 6 - u * 112 + Math.sin(a) * 9); w.globalAlpha = t > 36 ? Math.max(0, 1 - (t - 36) / 10) : Math.min(1, (t - 8) / 8); const fl = (t + i * 3) % 12 < 6; w.fillStyle = '#a8843a'; w.fillRect(px, py, fl ? 8 : 10, fl ? 10 : 6); w.fillStyle = '#fff8e0'; w.fillRect(px + 1, py + 1, fl ? 6 : 8, fl ? 8 : 4); }
  if (t >= 34 && t < 48) { w.globalAlpha = t < 38 ? (t - 33) / 5 : Math.max(0, 1 - (t - 38) / 10); weissBild(f, NP.verw1); }
  w.globalAlpha = 1; if (t > 50) stern(x + f.dir * 15, y - 82, t < 58 ? t - 48 : Math.max(2, 68 - t), '#ffffff');
}
function zeichneKreide(q) {
  if (q.c === 8) return schallwelle(q);
  if (q.c === 16) { w.save(); w.translate(Math.round(q.x), Math.round(q.y)); w.scale(Math.sign(q.vx), 1); w.drawImage(B.joint, (zeit >> 2) % 3 * 32, 0, 32, 12, -16, -6, 32, 12); w.restore(); return; }      // Nanes' Joint
  if (q.c >= 9) { const x = Math.round(q.x), y = Math.round(q.y), t = zeit + Math.round(q.c * 3), v = Math.hypot(q.vx, q.vy) || 1; if (q.c === 9) { w.fillStyle = '#e8ecf4'; for (let i = 1; i < 5; i++) { w.globalAlpha = .5 - i * .1; w.fillRect(Math.round(x - q.vx / v * i * 6) - 1, Math.round(y - q.vy / v * i * 6) - 1, 3, 3); } w.globalAlpha = 1; geldBild(6, (t >> 2) % 4, x, y); }
    else { w.fillStyle = '#ffffff'; w.globalAlpha = .22; for (let i = 1; i < 4; i++) w.fillRect(Math.round(x - q.vx / v * (12 + i * 7)), y - 4 + i * 2, 8, 1); w.globalAlpha = 1; geldBild(q.c - 10, [0, 1, 0, 3][(t >> 2) % 4], x, y, Math.atan2(q.vy, q.vx) + Math.PI / 2); } return; }
  if (q.c >= 3) {                                        // Fussball mit Schweif
    const x = Math.round(q.x), y = Math.round(q.y); if (q.c === 4 && q.tot < 14 && q.tot & 2) return;
    if (q.c === 3) { w.fillStyle = '#ffffff'; for (let i = 1; i < 6; i++) { w.globalAlpha = .4 - i * .06; const g = 11 - i * 2; w.fillRect(Math.round(x - q.vx * i * 1.1) - (g >> 1), Math.round(y - (q.vy || 0) * i * 1.1) - (g >> 1), g, g); } w.globalAlpha = 1; }
    w.drawImage(B.ball, (Math.floor(q.x / 6) % 4 + 4) % 4 * 20, 0, 20, 20, x - 10, y - 10, 20, 20); return;
  }
  const x = Math.round(q.x), y = Math.round(q.y), d = Math.sign(q.vx); w.fillStyle = PUDER[q.c];
  for (let i = 1; i < 9; i++) { w.globalAlpha = .55 - i * .06; const g = i < 4 ? 4 : i < 7 ? 3 : 2; w.fillRect(x - d * (4 + i * 5) - 2, y - 2 + Math.round(Math.sin(i * 2.1 + q.x * .07) * 2), g, g); }
  w.globalAlpha = 1; w.save(); w.translate(x, y); w.scale(d, 1); w.drawImage(B.kreide, (zeit >> 2) % 4 * 20, q.c * 20, 20, 20, -10, -10, 20, 20); w.restore();
}
function ring(f, vorne) {                              // zwei Ringe aus Kanji, sie werden mit der Zeit duenner
  const alter = SCHILD - f.schild, auf = Math.min(1, alter / 11), zu = Math.min(1, f.schild / 10), r = .35 + .65 * auf + (1 - zu) * .25, x = Math.round(f.x), y = Math.round(f.y) - 49, n = vorne ? 24 : 18, a = vorne ? 60 : 45, b = vorne ? 58 : 44;
  if (!vorne) { w.globalAlpha = .13 * zu; w.fillStyle = '#ffffff'; w.beginPath(); w.ellipse(x, y, 60 * r, 58 * r, 0, 0, 7); w.fill(); }
  w.globalAlpha = zu;
  for (let i = 0; i < n; i++) {
    if (i * 7 % n >= Math.max(5, Math.ceil(n * f.schild / SCHILD * 1.25))) continue;
    const u = i / n * Math.PI * 2 + zeit * (vorne ? .022 : -.03);
    w.drawImage(B.kanji, (vorne ? i : (i + 5) % 24) * 24, vorne ? 0 : 24, 24, 24, Math.round(x + Math.cos(u) * a * r) - 12, Math.round(y + Math.sin(u) * b * r) - 12, 24, 24);
  }
  w.globalAlpha = 1;
}
const KICK = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7];
function mattiaBild(f, n) {                            // Mattias Bewegungen, eigene Attacken kommen spaeter dazu
  const t = f.t;
  if (f.weg) return NM.weh;
  if (n === 'aus') return NM.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'weh') return t < 3 ? NM.weiss : NM.weh;
  if (n === 'haengt') return t % 60 < 30 ? NM.hang0 : NM.hang1;
  if (n === 'klettert') return t < 8 ? NM.klett0 : t < 15 ? NM.klett1 : NM.hocke;
  if (n === 'schlag') return t < 6 ? NM.s1a : t < 19 ? NM.s1b : NM.deck;
  if (n === 'spezial') return t < 11 ? NM.st1 : t < 28 ? NM.st2 : NM.deck;
  if (n === 'ulti') return t < 22 ? NM.rolle0 : t < 62 ? NM.rolle1 : NM.hocke;
  if (n === 'ulti2') return t < 10 ? NM.rolle1 : t < 54 ? (t % 10 < 5 ? NM.block0 : NM.zeichnet) : t < 82 ? NM.st1 : t < 92 ? NM.schuss1 : t < 96 ? NM.schuss2 : t < 108 ? NM.schuss3 : NM.deck;
  if (n === 'plan') return NM.weh;
  if (n === 'schuss') return t < 9 ? NM.schuss1 : t < 14 ? NM.schuss2 : t < 23 ? NM.schuss3 : NM.deck;
  if (n === 'luftschuss') return NM.kick0 + (t < 4 ? 1 : t < 8 ? 2 : t < 13 ? 3 : t < 20 ? 4 : t < 24 ? 5 : t < 27 ? 6 : 7);
  if (n === 'block') return f.stoss > 0 ? NM.block1 : t < 12 && t % 6 < 3 ? NM.zeichnet : NM.block0;
  if (f.salto > 0 && (n === 'hoch' || n === 'faellt')) return NM.kick0 + KICK[Math.min(35, 36 - f.salto)];   // Fallrueckzieher beim Doppelsprung
  if (n === 'hoch' || n === 'faellt') return NM[n];
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NM.bremse;
  if (f.land > 0 && n !== 'geht') return NM.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NM.renn0 + (Math.floor(f.lauf / 14) % 8 + 8) % 8;
  if (n === 'geht') return NM.geh0 + (Math.floor(f.lauf / 10) % 8 + 8) % 8;
  return t % 210 > 70 && t % 210 < 78 ? NM.blinzel : t % 104 < 52 ? NM.steh0 : NM.steh1;
}
function matteoBild(f, n) {                            // Matteos Bewegungen
  const t = f.t;
  if (f.weg) return NT.weh;
  if (n === 'aus') return NT.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'absprung') return t < 16 || t >= 50 && t < 60 ? NT.hocke : t < 24 || t >= 60 ? NT.hoch : t < 40 ? NT.huerde2 : NT.faellt;
  if (n === 'rueck') return t < 12 ? NT.hoch : t < 28 ? NT.huerde2 : t < 40 ? NT.faellt : NT.hocke;
  if (n === 'weh') return t < 3 ? NT.weiss : NT.weh;
  if (n === 'plan') return NT.weh;
  if (n === 'haengt') return t % 60 < 30 ? NT.hang0 : NT.hang1;
  if (n === 'klettert') return t < 8 ? NT.klett0 : t < 15 ? NT.klett1 : NT.hocke;
  if (n === 'wirbel') return t < 3 ? NT.hocke : t < 7 ? NT.flip0 : t < 11 ? NT.flip1 : t < 36 ? NT.wirbel0 + Math.floor((t - 11) / 2) % 6 : t < 40 ? NT.flip2 : t < 44 ? NT.flip3 : NT.hocke;
  if (n === 'sprint') return t < 10 ? NT.start : t < SPRINTENDE ? NT.renn0 + (Math.floor(f.lauf / 17) % 8 + 8) % 8 : NT.bremse;
  if (n === 'block') return f.stoss > 0 ? NT.block1 : NT.block0;
  if (f.salto > 0 && (n === 'hoch' || n === 'faellt')) return NT.huerde0 + [0, 1, 2, 2, 2, 3][Math.min(5, Math.floor((30 - f.salto) / 5))];   // Huerdensprung beim Doppelsprung
  if (n === 'hoch' || n === 'faellt') return NT[n];
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NT.bremse;
  if (f.land > 0 && n !== 'geht') return NT.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NT.renn0 + (Math.floor(f.lauf / 14) % 8 + 8) % 8;
  if (n === 'geht') return NT.geh0 + (Math.floor(f.lauf / 10) % 8 + 8) % 8;
  return t % 230 > 90 && t % 230 < 98 ? NT.blinzel : t % 88 < 44 ? NT.steh0 : NT.steh1;
}
function enyaBild(f, n) {                              // Enyas Bewegungen
  const t = f.t;
  if (f.weg) return NE.weh;
  if (n === 'aus') return NE.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'weh') return t < 3 ? NE.weiss : NE.weh;
  if (n === 'plan') return NE.weh;
  if (n === 'haengt') return t % 60 < 30 ? NE.hang0 : NE.hang1;
  if (n === 'klettert') return t < 8 ? NE.klett0 : t < 15 ? NE.klett1 : NE.hocke;
  if (n === 'schlag') return t < 4 ? NE.klappe0 : t < 8 ? NE.klappe1 : t < 20 ? NE.klappe2 : NE.deck;
  if (n === 'schlag2') return t < 7 ? NE.klappe3 : t < 21 ? NE.klappe4 : NE.deck;
  if (n === 'blitz') return t < 5 ? NE.foto0 : t < BLITZT ? NE.foto1 : t < BLITZT + 8 ? NE.foto2 : t < 28 ? NE.foto1 : NE.foto0;
  if (n === 'krebse') return t < 9 ? NE.ruf0 : t < 16 ? NE.ruf1 : t % 16 < 8 ? NE.ruf2 : NE.ruf3;
  if (n === 'block') return f.stoss > 0 ? NE.block1 : NE.block0;
  if (f.salto > 0 && (n === 'hoch' || n === 'faellt')) return NE.surf0 + Math.min(7, Math.floor((32 - f.salto) / 4));   // Surf-Drehung beim Doppelsprung
  if (n === 'hoch' || n === 'faellt') return NE[n];
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NE.bremse;
  if (f.land > 0 && n !== 'geht') return NE.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NE.renn0 + (Math.floor(f.lauf / 13) % 8 + 8) % 8;
  if (n === 'geht') return NE.geh0 + (Math.floor(f.lauf / 9) % 8 + 8) % 8;
  if (zeit - (f.nz ?? zeit - 200) >= 420 || zeit < f.nz) f.nz = zeit;      // Nasenspitze: alle 7 Sekunden kurz und ganz leicht nach oben
  const u = zeit - (f.nz ?? -99), b = t % 92 < 46;
  if (f.nz === undefined) f.nz = zeit - 200;
  if (u < 30) return u < 5 || u >= 24 ? b ? NE.nase1a : NE.nase1b : b ? NE.nase2a : NE.nase2b;
  return t % 206 > 80 && t % 206 < 88 ? NE.blinzel : b ? NE.steh0 : NE.steh1;
}
function peerBild(f, n) {                              // Peers Bewegungen, eigene Attacken kommen spaeter dazu
  const t = f.t;
  if (f.weg) return NP.weh;
  if (n === 'aus') return NP.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'weh') return t < 3 ? NP.weiss : NP.weh;
  if (n === 'plan') return NP.weh;
  if (n === 'haengt') return t % 60 < 30 ? NP.hang0 : NP.hang1;
  if (n === 'klettert') return t < 8 ? NP.klett0 : t < 15 ? NP.klett1 : NP.hocke;
  if (n === 'schlag') return t < 7 ? NP.koffer0 : t < 10 ? NP.koffer1 : t < 20 ? NP.koffer2 : NP.koffer3;
  if (n === 'anzug') return t < 18 ? NP.verw0 : t < 48 ? NP.verw1 : NP.pose;
  if (n === 'geld') return f.fpause > 5 || f.gw > 55 ? NP.geld1 : NP.geld0;
  if (n === 'spruch') return t < SPRUCHT - 1 ? NP.spruch0 : NP.spruch1;
  if (n === 'block') return f.stoss > 0 ? NP.block1 : t < 4 ? NP.deck : NP.block;
  if (n === 'hoch' || n === 'faellt') return NP[n];
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NP.bremse;
  if (f.land > 0 && n !== 'geht') return NP.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NP.renn0 + (Math.floor(f.lauf / 15) % 8 + 8) % 8;
  if (n === 'geht') return NP.geh0 + (Math.floor(f.lauf / 10.5) % 8 + 8) % 8;
  return t % 214 > 90 && t % 214 < 98 ? NP.blinzel : t % 108 < 54 ? NP.steh0 : NP.steh1;
}
function nanesBild(f, n) {                             // Nanes' Bewegungen
  const t = f.t;
  if (f.weg) return NN.weh;
  if (n === 'aus') return NN.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'weh') return t < 3 ? NN.weiss : NN.weh;
  if (n === 'plan') return NN.weh;
  if (n === 'haengt') return t % 60 < 30 ? NN.hang0 : NN.hang1;
  if (n === 'klettert') return t < 8 ? NN.klett0 : t < 15 ? NN.klett1 : NN.hocke;
  if (f.z === 'holo') return t < 22 ? NN.hol0 : t < 30 ? NN.hocke : t % 16 < 8 ? NN.hol1 : NN.hol1;
  if (f.holo > 0 && f.holo < FINALE && !f.luft && n !== 'block' && !(n === 'geht' && Math.abs(f.vx) > 1)) return f.holo > FINT + 2 ? NN.hol1 : f.holo > 12 ? NN.mix1 : NN.steh0;
  if (f.holo > 0 && f.hs > 0 && (n === 'steht' || n === 'geht' && Math.abs(f.vx) < 1.2)) return f.hs % 12 < 6 ? NN.mix0 : NN.mix1;
  if (n === 'spruehen') return t < 6 ? NN.spray0 : !f.luft && Math.abs(f.vx) > .3 ? NN.sprg0 + (Math.floor(f.lauf / 7) % 8 + 8) % 8 : NN.spray1;
  if (n === 'wurf') return t < 8 ? NN.wurf0 : t < 33 ? (t - 8) % 6 < 4 || t > 26 ? NN.wurf1 : NN.wurf2 : NN.deck;
  if (n === 'spezial') return t < 11 ? NN.st1 : t < 28 ? NN.st2 : NN.hocke;
  if (n === 'block') return f.stoss > 0 ? NN.djt0 + (f.stoss >> 2 & 1) : t < 3 ? NN.deck : NN.dj0 + (t >> 2) % 4;
  if (n === 'hoch' || n === 'faellt') return NN[n];
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NN.bremse;
  if (f.land > 0 && n !== 'geht') return NN.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NN.renn0 + (Math.floor(f.lauf / 13) % 8 + 8) % 8;
  if (n === 'geht') return NN.geh0 + (Math.floor(f.lauf / 9.5) % 8 + 8) % 8;
  return t % 222 > 100 && t % 222 < 108 ? NN.blinzel : t % 100 < 50 ? NN.steh0 : NN.steh1;
}
function eigenesBild(f, n) {                           // Cyrils Bewegungen
  if (f.k.bild === 'figur-matteo') return matteoBild(f, n) + (f.dir < 0 && !spaeht(f) ? f.k.schrift : 0);
  if (f.k.bild === 'figur-mattia') return mattiaBild(f, n);
  if (f.k.bild === 'figur-enya') return enyaBild(f, n);
  if (f.k.bild === 'figur-peer') return peerBild(f, n);
  if (f.k.bild === 'figur-nanes') return nanesBild(f, n);
  const t = f.t;
  if (f.weg) return NR.weh;
  if (n === 'aus') return NR.aus0 + (t > 70 ? 3 : Math.min(3, Math.floor(t / 9)));
  if (n === 'weh') return t < 3 ? NR.weiss : NR.weh;
  if (n === 'plan') return NR.weh;
  if (n === 'haengt') return t % 60 < 30 ? NR.hang0 : NR.hang1;
  if (n === 'klettert') return t < 8 ? NR.klett0 : t < 15 ? NR.klett1 : NR.hocke;
  if (n === 'schlag') return t < 4 ? NR.s1a : t < 13 ? NR.s1b : NR.deck;
  if (n === 'schlag2') return t < 3 ? NR.s2a : t < 12 ? NR.s2b : NR.deck;
  if (n === 'schlag3') return t < 6 ? NR.s3a : t < 20 ? NR.s3b : NR.deck;
  if (n === 'wurf') return t < 9 ? NR.w1 : t < 12 ? NR.w2 : t < 15 ? NR.w3 : t < 18 ? NR.w2 : t < 21 ? NR.w3 : t < 24 ? NR.w2 : t < 27 ? NR.w3 : t < 33 ? NR.w2 : NR.deck;
  if (n === 'block') return (f.dir < 0 ? NR.tafelL0 : NR.tafel0) + (f.stoss > 0 ? 2 : t < 4 ? 0 : 1);
  if (f.salto > 0 && (n === 'hoch' || n === 'faellt')) return NR.salto0 + Math.min(7, Math.floor((SALTO - f.salto) / SALTO * 8));
  if (f.schild > SCHILD - 16) return NR.schild;
  if (n === 'hoch' || n === 'faellt') return n === 'hoch' ? NR.hoch : NR.faellt;
  if (f.brems > 0 && (n === 'geht' || n === 'steht')) return NR.bremse;
  if (f.land > 0 && n !== 'geht') return NR.hocke;
  if (n === 'geht' && Math.abs(f.vx) > 2.3) return NR.renn0 + (Math.floor(f.lauf / 13) % 8 + 8) % 8;
  if (n === 'geht') return NR.geh0 + (Math.floor(f.lauf / 10) % 8 + 8) % 8;
  return t % 192 > 60 && t % 192 < 68 ? NR.blinzel : t % 96 < 48 ? NR.steh0 : NR.steh1;
}
function ultiBoden() {                                 // Nacht, ausgerollter Plan am Boden und die Rolle davor
  const f = F.find(q => q.z === 'ulti' || q.z === 'ulti2'); if (!f) return;
  const t = f.t, g = f.z === 'ulti2' ? opferVon(f) : gegner(f), zwei = f.z === 'ulti2', a = zwei ? .48 * Math.min(1, Math.max(0, (120 - t) / 12)) : .3 * Math.min(1, t / 26) * Math.min(1, Math.max(0, (76 - t) / 14));
  w.fillStyle = 'rgba(12,14,44,' + a.toFixed(3) + ')'; w.fillRect(X0 - 60, OBEN - 60, X1 - X0 + 120, H - OBEN + 120);
  const weit = ultiWeit(f), k = zwei ? 1 : t < 46 ? Math.max(0, (t - 30) / 16) : t < 60 ? 1 : Math.max(0, 1 - (t - 60) / 14); let von = 18, bis = 18 + weit * k;
  if (zwei) { if (t > 12) return; const m = (g.x - f.x) * f.dir, u = t / 12; von += (m - 46 - von) * u; bis += (m + 46 - bis) * u; }
  else if (t < 23) return;
  w.save(); w.translate(Math.round(f.x), BODEN); w.scale(f.dir, 1); von = Math.round(von); bis = Math.round(bis); const l = Math.max(0, Math.min(300, bis - von));
  if (l > 1) { w.fillStyle = 'rgba(20,14,10,.5)'; w.fillRect(von, 5, l, 3); w.drawImage(B['ulti-boden'], 0, 0, l, 15, von, -10, l, 15); }
  if (!zwei) { const s = Math.round(26 * (1 - .4 * k)); w.drawImage(B['ulti-papier'], 120 + (Math.floor(bis / 9) % 4) * 26, 124, 26, 26, bis - (s >> 1), 6 - s, s, s); }
  w.restore();
}
function zeichnePlan(f) {                              // der Getroffene: Blatt klappt hoch, Zeichnung, zerknuellen, Papierkugel
  const t = f.t, g = taeter(f), x = Math.round(f.x), y = BODEN + 6, nr = K.indexOf(f.k);
  if (t < 56) {
    const h = Math.round(124 * Math.min(1, (t + 1) / 12)), z = t > 48 ? (t & 2) - 1 : 0;
    w.drawImage(B['ulti-plan'], nr * 100, 124 - h, 100, h, x - 50 + z, y - h, 100, h); if (h < 124) w.drawImage(B['ulti-plan'], nr * 100, 0, 100, 8, x - 50, y - h - 4, 100, 8);
    if (t > 10 && t < 18) { w.globalAlpha = (18 - t) / 8; w.fillStyle = '#ffffff'; w.fillRect(x - 49, y - h + 7, 98, h - 14); w.globalAlpha = 1; }
  } else if (t < 80) w.drawImage(B['ulti-papier'], Math.min(3, Math.floor((t - 56) / 6)) * 100, 0, 100, 124, x - 50 + (t & 2) - 1, y - 124, 100, 124);
  else {
    const fuss = g.x + g.dir * 27; let u, bx, by;
    if (t < 90) { u = (t - 80) / 10; bx = f.x + (fuss - f.x) * u; by = BODEN - 14 - Math.sin(u * Math.PI) * 46; }
    else if (t < 94) { bx = fuss; by = BODEN - 14; }
    else { u = Math.min(1, (t - 94) / 14); const ort = v => [fuss + (f.x - fuss) * v, BODEN - 14 - 34 * v - Math.sin(v * Math.PI) * 26]; [bx, by] = ort(u);
      w.fillStyle = '#ffffff'; for (let i = 1; i < 5; i++) { const [sx, sy] = ort(Math.max(0, u - i * .07)); w.globalAlpha = .45 - i * .09; w.fillRect(Math.round(sx) - 6 + i, Math.round(sy) - 6 + i, 12 - i * 2, 12 - i * 2); } w.globalAlpha = 1; }
    w.drawImage(B['ulti-papier'], (t >> 1) % 4 * 24, 124, 24, 24, Math.round(bx) - 12, Math.round(by) - 12, 24, 24);
  }
}
function lichtkegel() {                                // Kamerablitz: Kegel aus Pixelspalten, verblasst schnell
  for (const f of F) {
    if (f.z !== 'blitz' || f.weg || f.t < BLITZT || f.t > BLITZT + 12) continue;
    const u = 1 - (f.t - BLITZT) / 13, x0 = Math.round(f.x) + f.dir * 30, y0 = Math.round(f.y) - 74;
    for (const [q, a] of [[1, .36], [.66, .4], [.34, .5]]) { w.fillStyle = q === 1 ? '#fff3b8' : '#ffffff'; for (let i = 0; i < BLITZWEIT - 20; i += 4) { const h = Math.round((6 + i * .3) * q / 2) * 2; w.globalAlpha = a * u * (1 - i / (BLITZWEIT + 10)); w.fillRect(f.dir > 0 ? x0 + i : x0 - i - 4, Math.round(y0 + i * .1) - h, 4, h * 2); } }
    w.globalAlpha = 1;
  }
}
function luftwirbel(f, vorne) { if (f.z === 'wirbel' && !f.weg && f.t > 11 && f.t < 36) w.drawImage(B.wirbel, (f.t >> 1) % 4 * 148, vorne * 36, 148, 36, Math.round(f.x) - 74, Math.round(f.y) - 82, 148, 36); }
const fernMass = f => { const t = f.t; return f.z === 'absprung' ? t < 16 ? 1 : t < 50 ? 1 - .64 * (t - 16) / 34 : t < 60 ? .36 : .36 - .11 * Math.min(1, (t - 60) / 24) : f.z === 'rueck' && t < 40 ? .25 + .75 * t / 40 : 1; };
function sprayBild(f) {                               // Dose in der Hand, davor der Spruehnebel, jede Attacke in einer anderen Farbe
  const t = f.t, y = f.farbe * 64, vorn = t >= 6, wackelt = t < 6 ? (t >> 1) % 2 * 2 : 0; w.drawImage(B.spray, 10, y + 22, 20, 34, vorn ? 20 : 12, (vorn ? -81 : -94) + wackelt, 20, 34);
  const i = t < 7 ? 0 : t < 8 ? 1 : t < 9 ? 2 : 3 + (t >> 1) % 3; if (i) w.drawImage(B.spray, i * 124, y, 124, 64, 31, -104, 124, 64);
}
function zeichneFigur(f) {
  if (f.z === 'turm' || f.z === 'absprung' && f.t >= 84 || ffa && f.z === 'aus' && f.t > 96) return;
  if (f.z === 'plan' && f.t >= 11) return zeichnePlan(f);
  let n = f.z; if (n === 'luft') n = f.vy < 0 ? 'hoch' : 'faellt'; if (f.weg) n = 'weh';
  let [st, an, d] = ANIM[n]; let i = Math.floor(f.t / d);
  i = n === 'steht' || n === 'geht' ? i % an : f.weg ? 1 : Math.min(an - 1, i);
  if (n === 'aus' && f.t > 70) i = 3;
  const stoer = f.z === 'wandel' ? (f.t % 9 < 7 ? Math.min(7, Math.floor(f.t / WANDEL * 8)) : Math.floor(f.t / 5) % 8) : f.z === 'rueck' && f.t >= 40 ? Math.max(0, 7 - Math.floor((f.t - 40) / 22 * 8)) : f.spaeh > 0 && f.z === 'steht' && zeit % 120 < 4 ? 7 : -1;
  const s = stoer >= 0 ? stoer : f.k.eigen ? eigenesBild(f, n) : st + i, b = stoer >= 0 ? B.wandel : spaeht(f) ? B['figur-spaeher'] : imAnzug(f) ? B['figur-anzug'] : f.k.holo && (f.holo > 0 || f.z === 'holo' && f.t > 13) ? B['figur-nanes-dj'] : B[f.k.bild], fw = f.k.w, mass = f.gr * fernMass(f);
  if (f.z === 'sprint' && f.t >= 10 && f.t < SPRINTENDE + 2) for (let i = 3; i > 0; i--) {              // Nachbilder beim Sprint
    w.save(); w.globalAlpha = .3 - i * .07; w.translate(Math.round(f.x - f.dir * i * 16), Math.round(f.y)); w.scale(f.dir, 1); w.drawImage(b, s % 8 * fw, Math.floor(s / 8) * 112, fw, 112, -fw / 2, -104, fw, 112); w.restore();
  }
  w.save(); if (n === 'haengt' && f.t < 26 && f.t % 6 > 3) w.globalAlpha = .55;
  w.translate(Math.round(f.x), Math.round(f.y)); if (f.spaeh > 0 && (f.spaeh < 60 ? f.spaeh % 12 < 4 : zeit % 90 < 3)) w.globalAlpha = .5; w.scale(f.dir * mass * (f.z === 'luftschuss' && !f.weg ? -1 : 1), mass); if (f.weg) { w.translate(0, -40); w.rotate(f.t * .07); w.translate(0, 40); }
  if (n === 'aus') w.rotate(-Math.min(1.45, f.t * .05));
  if (n === 'schlag' && f.k.meter && f.t < 19) {            // Doppelmeter klappt aus und wieder ein
    const t = f.t, v = t < 6, m = v ? 0 : t < 8 ? 1 : t < 11 ? 2 : t < 15 ? 3 : 1;
    w.drawImage(B.doppelmeter, m * 104, 0, 104, 44, v ? -34 : 34, v ? -68 : -79, 104, 44);
  }
  w.drawImage(b, s % 8 * fw, Math.floor(s / 8) * 112, fw, 112, -fw / 2, -104, fw, 112); if (n === 'spruehen') sprayBild(f); w.restore();
  if (f.z === 'plan') return zeichnePlan(f);
  if (f.k.spray && f.tank < TANK - 3 && lebt(f) && !fort(f)) {      // wie viel Farbe noch in der Dose ist
    const x = Math.round(f.x) - 13, y = Math.round(f.y) - 112; w.fillStyle = '#14101c'; w.fillRect(x, y, 26, 5); w.fillStyle = '#4a4654'; w.fillRect(x + 1, y + 1, 24, 3); w.fillStyle = f.z !== 'spruehen' && f.tank < 40 ? '#8b8790' : PUDER[10 + f.farbe]; w.fillRect(x + 1, y + 1, Math.round(24 * f.tank / TANK), 3);
  }
  if (!f.weg && n !== 'aus' && !fort(f)) { const x = Math.round(f.x), y = Math.round(f.y) - (f.k.eigen ? 99 + (f.k.hoch || 0) : 92) + (zeit % 60 < 30 ? 0 : 1); w.fillStyle = '#1d1410'; w.fillRect(x - 5, y - 1, 11, 3); w.fillRect(x - 3, y + 2, 7, 2); w.fillRect(x - 1, y + 4, 3, 2); if (ffa && f.nr === lokalNr()) { w.fillStyle = '#ffffff'; w.fillRect(x - 6, y - 3, 13, 2); } w.fillStyle = PFARBE[f.nr]; w.fillRect(x - 4, y, 9, 1); w.fillRect(x - 3, y + 1, 7, 1); w.fillRect(x - 2, y + 2, 5, 1); w.fillRect(x - 1, y + 3, 3, 1); w.fillRect(x, y + 4, 1, 1); }
}
// ---------- Anzeige ----------
function hud4() {                                       // vier kleine Anzeigen oben
  const l = $('leiste4'); while (l.children.length < 4) { const d = document.createElement('div'); d.className = 'feld'; for (const k of ['n', 'l', 'u']) { const e = document.createElement(k === 'n' ? 'span' : 'div'); e.className = k; if (k !== 'n') e.append(document.createElement('i')); d.append(e); } l.append(d); }
  [...l.children].forEach((d, i) => { const f = F[i]; d.hidden = !f; if (!f) return; const [n, b, u] = d.children; d.style.setProperty('--pf', PFARBE[i]); d.classList.toggle('raus', f.hp <= 0); d.classList.toggle('ich', i === lokalNr()); n.textContent = namen(i) + (N.rolle && i === lokalNr() ? ' (du)' : ''); b.firstChild.style.transform = 'scaleX(' + Math.max(0, f.hp) / 100 + ')'; b.firstChild.style.background = f.hp < 30 ? '#d8452f' : f.hp < 60 ? '#f2b13a' : '#4fb35c'; u.hidden = !f.k.ulti; });
}
function hud() {
  document.body.classList.toggle('ffa', ffa); if (ffa) return hud4();
  for (const f of F) { const k = 'scaleX(' + f.hp / 100 + ')', n = f.nr + 1; $('h' + n).style.transform = k; $('h' + n + 'b').style.transform = k; $('h' + n).style.background = f.hp < 30 ? '#d8452f' : f.hp < 60 ? '#f2b13a' : '#4fb35c'; [...$('p' + n).children].forEach((e, i) => e.classList.toggle('an', i < punkte[f.nr])); }
  for (const f of F) $('s' + (f.nr + 1)).hidden = !f.k.schild;
  $('n1').textContent = namen(0); $('n2').textContent = namen(1);
}
let letzte = '';
function texte() {
  let t = '', k = '';
  if (phase === 'start') t = ffa ? ph < 48 ? 'Alle gegen alle' : 'Los!' : ph < 48 ? 'Runde ' + (punkte[0] + punkte[1] + 1) : 'Los!';
  if (phase === 'kampf' && F.some(f => f.z === 'ulti2' && f.t > 10 && f.t < 56)) t = 'Ab in den Plan!';
  if (phase === 'kampf' && F.some(f => f.z === 'wandel' && f.t > 8)) t = 'Späher!';
  if (phase === 'kampf' && F.some(f => f.z === 'holo' && f.t > 16)) t = 'Riesen-Nanes!';
  if (phase === 'kampf' && F.some(f => f.z === 'turm' && f.t < 70 && f !== schuetze())) t = 'Weich aus!';
  if (ffa && phase === 'kampf' && rausZeit > 0) t = rausText;
  if (phase === 'ende') t = ffa && rausZeit > 60 ? rausText : ansage;
  if (phase === 'schluss') { const s_ = ffa ? Math.max(0, punkte.indexOf(1)) : punkte[0] > punkte[1] ? 0 : 1; t = ''; }
  if (t + k !== letzte) { letzte = t + k; $('ansage').textContent = t; if (k) { const s = document.createElement('small'); s.textContent = k; $('ansage').append(s); } }
  const ich = F[lokalNr()] || F[0]; document.body.classList.toggle('zuschauen', ffa && szene === 'kampf' && (!!ich.tot || phase === 'schluss')); $('th').classList.toggle('warte', ich.z === 'turm' ? ich.kt < 43 || ich.sch < 1 : ich.holo > 0 ? ich.ha[0] > 0 || ich.holo <= FINALE : ich.fpause > 0 && !(ich.k.klappe && ich.z === 'schlag'));
  { const z = ich.z === 'turm'; for (const [id, a, b_] of [['th', 'Schlag', 'Schuss'], ['ts', 'Sprung', 'Hoch'], ['tb', 'Block', 'Runter']]) { const q = z ? b_ : ich.geld > 0 ? id === 'th' ? 'Scheine' : b_ : a; if ($(id).textContent !== q) $(id).textContent = q; } $('tasten').classList.toggle('sprinter', !!ich.k.sprint); const zi = !!schuetze(); if (zi !== $('tasten').classList.contains('zielt')) { $('tasten').classList.toggle('zielt', zi); taste[0] = {}; joy.id = null; joyZeig(0, 0); for (const [id, b] of finger) { if (b) $(b).classList.remove('an'); finger.set(id, null); } } const ri = ich.z === 'holo' || ich.holo > 0; if (ri !== $('tasten').classList.contains('riese')) { $('tasten').classList.toggle('riese', ri); taste[0].h = taste[0].x = taste[0].b = false; for (const [id, b] of finger) if (b && !/^(tl|tr|ts)$/.test(b)) { $(b).classList.remove('an'); finger.set(id, null); } } if (ri) for (const [id, s] of [['hl', 0], ['hr', 1]]) $(id).classList.toggle('warte', ich.z === 'holo' || ich.ha[s] > 0 || ich.holo <= FINALE); const fl = !!flieger(); if (fl !== $('tasten').classList.contains('fliegt')) { $('tasten').classList.toggle('fliegt', fl); if (finger.size) taste[0] = {}; joy.id = null; joyZeig(0, 0); for (const [id, b] of finger) { if (b) $(b).classList.remove('an'); finger.set(id, null); } } } $('tx').classList.toggle('warte', ich.holo > 0 ? ich.ha[1] > 0 || ich.holo <= FINALE : ich.geld > 0 ? ich.gw > 0 : ich.warte > 0); $('tc').classList.toggle('warte', ich.slade > 0);
  { const da = !!(ich.k.schild || ich.k.sprint), t_ = ich.k.sprint ? 'Sprint' : 'Schild'; if ($('tc').hidden === da) $('tc').hidden = !da; if ($('tc').textContent !== t_) $('tc').textContent = t_; }
  if ($('tx').hidden !== !!ich.k.sprint) $('tx').hidden = !!ich.k.sprint;
  const wort = ich.k.joints ? 'Joints' : ich.k.wurf ? 'Kreide' : ich.k.ball ? 'Ball' : ich.k.blitz ? 'Blitz' : ich.k.spruch ? ich.geld > 0 ? 'Münzen' : 'Spruch' : 'Spezial'; if ($('tx').textContent !== wort) $('tx').textContent = wort;
  if (ffa) for (const f of F) { const u = $('leiste4').children[f.nr]?.children[2]; if (!u || !f.k.ulti) continue; const v = Math.round(60 * (f.spaeh > 0 ? f.spaeh / SPAEHZEIT : f.z === 'turm' ? Math.max(0, 1 - f.t / ZIELZEIT) : 1 - f.ulti / ULTI)); if (u.stand !== v) { u.stand = v; u.firstChild.style.transform = 'scaleX(' + v / 60 + ')'; u.classList.toggle('voll', f.ulti <= 0); } }
  else for (const f of F) {
    $('s' + (f.nr + 1)).classList.toggle('leer', f.slade > 0);
    const u = $('u' + (f.nr + 1)), voll = Math.round(120 * (f.spaeh > 0 ? f.spaeh / SPAEHZEIT : f.z === 'turm' ? Math.max(0, 1 - f.t / ZIELZEIT) : 1 - f.ulti / ULTI)); if (u.hidden === !!f.k.ulti) u.hidden = !f.k.ulti;
    if (u.stand !== voll) { u.stand = voll; u.firstChild.style.transform = 'scaleX(' + voll / 120 + ')'; u.classList.toggle('voll', f.ulti <= 0); }
  }
  $('tu').classList.toggle('warte', ich.ulti > 0); if ($('tu').hidden === !!ich.k.ulti) $('tu').hidden = !ich.k.ulti;
  const e = phase === 'schluss' && szene === 'kampf' && ph > 70; document.body.classList.toggle('sieg', phase === 'schluss' && szene === 'kampf'); if ($('schluss').hidden === e) { $('schluss').hidden = !e; if (e) { const g = ffa && N.rolle === 'g'; $('nochmal').hidden = $('andere').hidden = g; $('warten').hidden = !g; if (!g) $('nochmal').focus(); } }
}
// ---------- Vollbild: auf dem Handy beim Antippen eines Menueknopfs, damit die Leisten der App verschwinden ----------
const VB = { nein: false, el: () => document.fullscreenElement || document.webkitFullscreenElement };
async function vollbild(frage) {
  const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen;
  try { if (!f) throw 0; await f.call(e, { navigationUI: 'hide' }); try { await screen.orientation?.lock?.('landscape'); } catch (x) {} return true; }
  catch (x) { if (frage) $('vb-text').hidden = false; return false; }
}
function vollbildAus() { VB.nein = true; try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}); } catch (e) {} }
function vollbildZeigen() { const an = !!VB.el(); $('b-voll').textContent = $('voll').textContent = an ? 'Vollbild aus' : 'Vollbild'; groesse(); }
for (const id of ['b-voll', 'voll']) $(id).addEventListener('click', () => { if (VB.el()) vollbildAus(); else { VB.nein = false; vollbild(true); } });
for (const id of ['b-cpu', 'b-online', 'b-ffa', 'b-still', 'w-los', 'nochmal', 'andere', 'o-neu', 'o-neu4', 'o-liste']) $(id).addEventListener('click', () => { if (document.body.classList.contains('touch') && !VB.nein && !VB.el()) vollbild(false); });
let vbWar = false; for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { const an = !!VB.el(); if (vbWar && !an) VB.nein = true; vbWar = an; vollbildZeigen(); });
// ---------- Einstellfenster ----------
function panel(auf) { $('panel').hidden = !auf; taste[0] = {}; taste[1] = {}; if (auf) $('los').focus(); else $('menue').blur(); }
function reglerZeigen() {
  $('regler').replaceChildren(...REGLER.map(([id, name, a, b, s, , fmt]) => {
    const l = document.createElement('label'), t = document.createElement('span'), o = document.createElement('output'), i = document.createElement('input');
    t.textContent = name; o.textContent = fmt(+E[id]); Object.assign(i, { type: 'range', id: 'r-' + id, min: a, max: b, step: s, value: E[id] });
    i.addEventListener('input', () => { E[id] = +i.value; o.textContent = fmt(E[id]); merke(); }); l.append(t, o, i); return l;
  }));
  $('ton').textContent = E.ton ? 'Ton an' : 'Ton aus'; $('ton').setAttribute('aria-pressed', E.ton);
}
$('menue').addEventListener('click', () => panel(true)); $('los').addEventListener('click', () => panel(false));
$('neu').addEventListener('click', () => { panel(false); nochmal('n'); });
$('heim').addEventListener('click', () => { panel(false); titel(); });
$('std').addEventListener('click', () => { for (const r of REGLER) E[r[0]] = r[5]; merke(); reglerZeigen(); });
$('ton').addEventListener('click', () => { E.ton = !E.ton; merke(); reglerZeigen(); });
// ---------- Hauptmenue und Figurenauswahl ----------
function zeige(sz) {
  szene = sz; document.body.dataset.szene = sz;
  for (const id of ['titel', 'wahl', 'online']) $('s-' + id).hidden = id !== sz;
  taste[0] = {}; taste[1] = {}; kante[0] = {}; kante[1] = {}; groesse();
}
function namen(i) {
  if (ffa) { const f = F?.[i]; if (bots[i]) return K[wahl.f[i]].name + ' (PC)'; return N.rolle ? (i === 0 && N.rolle === 'h' ? N.name : i === N.ich && N.rolle === 'g' ? N.name : N.na?.[i]) || 'Spieler ' + (i + 1) : 'Du'; }
  if (N.rolle) { const n = [N.rolle === 'h' ? N.name : N.fname, N.rolle === 'g' ? N.name : N.fname][i]; return n || 'Spieler ' + (i + 1); }
  return i === 0 ? 'Spieler 1' : E.gegner === 'zwei' ? 'Spieler 2' : E.gegner === 'still' ? 'Übungsgegner' : 'Computer';
}
function titel(text) {
  netzEnde(); ffa = false; ANZ = 2; bots = []; E.gegner = 'cpu'; punkte = [0, 0]; zeige('titel'); runde();
  $('meldung').textContent = text || ''; $('b-cpu').focus({ preventScroll: true });
}
function zurWahl(gegner) {
  if (gegner) E.gegner = gegner;
  if (gegner === 'ffa') { ffa = true; ANZ = 4; }
  wahl.dran = lokalNr(); wahl.fertig = [false, false, false, false]; punkte = [0, 0, 0, 0]; if (ffa) platzieren(); zeige('wahl'); runde(); wahlZeigen(); netzSelbst();
}
function platzieren() {                                 // wer steht auf welchem Platz, freie Plaetze bekommt der Computer
  if (N.rolle === 'g') return; const menschen = N.rolle ? 1 + N.sl.length : 1; ANZ = !N.rolle || N.pc ? 4 : Math.max(2, menschen); bots = Array.from({ length: ANZ }, (_, i) => i >= menschen);
  const weg = wahl.f.slice(0, menschen); for (let i = menschen; i < ANZ; i++) { if (weg.includes(wahl.f[i])) { const frei = K.map((_, k) => k).filter(k => !weg.includes(k)); wahl.f[i] = frei[0]; } weg.push(wahl.f[i]); }
}
function kartenBauen() {
  $('karten').replaceChildren(...K.map((k, i) => {
    const b = document.createElement('button'), v = document.createElement('canvas'), n = document.createElement('span');
    b.type = 'button'; b.className = 'karte'; v.width = 40; v.height = 36; n.textContent = k.name;
    const g = v.getContext('2d'); g.drawImage(B[k.bild], k.kopf[0], k.kopf[1], 40, 36, 0, 0, 40, 36);
    b.append(v, n); b.addEventListener('click', () => nimm(i)); return b;
  }));
}
function nimm(i) {
  const d = wahl.dran; if (wahl.fertig[d]) return;
  wahl.f[d] = i; if (ffa) { platzieren(); runde(); } else F[d] = figur(d, d ? 682 : 470, d ? -1 : 1); ton('schlag'); wahlZeigen(); netzSelbst();
}
function wahlTaste(e) {
  const r = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (!r) return false;
  e.preventDefault(); nimm((wahl.f[wahl.dran] + r + K.length) % K.length); return true;
}
function wahlZeigen() {
  if (ffa) return wahlZeigen4();
  const d = wahl.dran, k = K[wahl.f[d]], on = !!N.rolle;
  $('w-titel').textContent = on ? 'Wähle deine Figur' : d === 0 ? (E.gegner === 'zwei' ? 'Spieler 1 wählt' : 'Wähle deine Figur') : E.gegner === 'zwei' ? 'Spieler 2 wählt' : 'Wähle den Gegner';
  [...$('karten').children].forEach((c, i) => { if (i >= K.length) return; c.classList.toggle('eins', wahl.f[0] === i); c.classList.toggle('zwei', wahl.f[1] === i && (d === 1 || on)); c.setAttribute('aria-pressed', wahl.f[d] === i); });
  $('w-name').textContent = k.name; $('w-art').textContent = k.art;
  $('w-werte').replaceChildren(...[['Tempo', k.tempo], ['Kraft', k.kraft], ['Leben', k.leben], ['Sprung', k.sprung]].map(([t, v]) => {
    const z = document.createElement('div'), a = document.createElement('span'), b = document.createElement('i'), c = document.createElement('b'); a.textContent = t; c.style.width = Math.round((v - .5) / .9 * 100) + '%'; b.append(c); z.append(a, b); return z;
  }));
  $('w-los').textContent = on ? (wahl.fertig[d] ? 'Warte …' : 'Bereit') : d === 0 ? 'Weiter' : 'Kampf starten';
  $('w-los').disabled = on && wahl.fertig[d]; $('w-zufall').hidden = on && wahl.fertig[d];
  $('w-pc').hidden = true; $('w-info').textContent = !on ? '' : !N.gegen ? 'Warte, bis dein Gegner beitritt. Er öffnet dieselbe Seite und wählt «Online».' : wahl.fertig[1 - d] ? namen(1 - d) + ' ist bereit.' : namen(1 - d) + ' wählt noch.';
}
function wahlZeigen4() {
  const d = wahl.dran, k = K[wahl.f[d]], gast = N.rolle === 'g', host = N.rolle === 'h';
  $('w-titel').textContent = 'Alle gegen alle'; [...$('karten').children].forEach((c, i) => { if (i >= K.length) return; c.classList.toggle('eins', wahl.f[d] === i); c.classList.remove('zwei'); c.setAttribute('aria-pressed', wahl.f[d] === i); });
  $('w-name').textContent = k.name; $('w-art').textContent = k.art;
  $('w-werte').replaceChildren(...F.map((f, i) => { const e = document.createElement('p'), b = document.createElement('b'); b.style.color = PFARBE[i]; b.textContent = namen(i); e.className = 'dabei'; e.append(b, bots[i] ? '' : ' ' + K[wahl.f[i]].name + (N.rolle && i > 0 ? wahl.fertig[i] ? ' ✓' : ' …' : '')); return e; }));
  const alle = wahl.fertig.slice(1, 1 + N.sl.length).every(Boolean), genug = N.pc || N.sl.length > 0;
  $('w-los').textContent = gast ? wahl.fertig[d] ? 'Warte …' : 'Bereit' : 'Kampf starten'; $('w-los').disabled = gast ? !d || wahl.fertig[d] : host && !(alle && genug); $('w-zufall').hidden = gast && wahl.fertig[d];
  $('w-pc').hidden = !host; $('w-pc').textContent = 'Computer auffüllen: ' + (N.pc ? 'an' : 'aus');
  $('w-info').textContent = gast ? wahl.fertig[d] ? 'Warte, bis ' + (N.na?.[0] || 'der Gastgeber') + ' startet.' : '' : host ? !N.sl.length ? 'Warte auf Kollegen. Sie öffnen dieselbe Seite und wählen «Online».' : alle ? N.sl.length < 3 ? 'Alle bereit. Es hat noch Platz für mehr.' : 'Alle bereit.' : 'Noch nicht alle sind bereit.' : 'Drei Gegner vom Computer. Wer raus ist, ist raus.';
}
$('w-pc').addEventListener('click', () => { N.pc = !N.pc; platzieren(); runde(); wahlZeigen(); netzSelbst(); });
$('w-los').addEventListener('click', () => {
  if (ffa) { if (N.rolle === 'g') { wahl.fertig[wahl.dran] = true; wahlZeigen(); netzSelbst(); } else { platzieren(); kampf(); } return; }
  if (N.rolle) { wahl.fertig[wahl.dran] = true; wahlZeigen(); netzSelbst(); hostStart(); return; }
  if (wahl.dran === 0) { wahl.dran = 1; wahlZeigen(); } else kampf();
});
$('w-zufall').addEventListener('click', () => nimm(Math.floor(Math.random() * K.length)));
$('w-zurueck').addEventListener('click', () => { if (!N.rolle && wahl.dran === 1) { wahl.dran = 0; wahlZeigen(); } else titel(); });
function kampf() { zeige('kampf'); neuerKampf(); netzSelbst(); document.activeElement?.blur?.(); }
function nochmal(was) {               // n = nochmal, a = andere Figuren
  if (ffa) { if (N.rolle === 'g') return; if (was === 'n') { platzieren(); neuerKampf(); netzSelbst(); } else zurWahl(); return; }
  if (N.rolle === 'g') { N.z[was]++; netzSelbst(); return; }
  if (was === 'n') { neuerKampf(); netzSelbst(); } else zurWahl();
}
$('b-ffa').addEventListener('click', () => zurWahl('ffa')); $('b-cpu').addEventListener('click', () => zurWahl('cpu')); $('b-still').addEventListener('click', () => zurWahl('still')); $('b-zwei').addEventListener('click', () => zurWahl('zwei')); $('b-online').addEventListener('click', onlineSeite);
$('nochmal').addEventListener('click', () => nochmal('n')); $('andere').addEventListener('click', () => nochmal('a')); $('haupt').addEventListener('click', () => titel()); $('o-zurueck').addEventListener('click', () => titel());
// ---------- Online: der Gastgeber rechnet, der Gast schickt Tasten und zeigt an ----------
const sauber = t => String(typeof t === 'string' ? t : '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 12);
function melde(e) { if (N.rolle === 'h' && szene === 'kampf') { N.ev.push([++N.evNr, ...e]); if (N.ev.length > 8) N.ev.shift(); } }
// Zeigt, ob man wirklich verbunden ist und wer sonst noch da ist
const GRUND = window.NETZ ? 'Die Online-Verbindung klappt gerade nicht. Prüfe dein Internet und lade die Seite neu. In manchen WLANs, zum Beispiel in der Schule, ist sie gesperrt.' : 'Du bist nicht verbunden, darum siehst du keine Spiele. Online geht nur mit E-Mail-Einladung: Nimm die Einladung an, melde dich bei Claude an und öffne das Spiel dann neu. Über einen öffentlichen Link oder ohne Anmeldung geht es nicht.';
const leute = () => (N.lobby?.peers() || []).filter(p => !p.sameTab && !p.isMe && p.kind !== 'agent');
function lage() {
  if (szene === 'wahl') andereSpiele(); if (szene !== 'online' || !N.lobby) return; const an = N.lobby.connected?.() !== false, l = leute(), n = l.map(p => sauber(p.presence?.da)).filter(Boolean);
  $('o-lage').className = !an ? 'aus' : l.length ? 'an' : 'allein';
  $('o-lage').textContent = !an ? 'Noch nicht verbunden …' : l.length ? 'Verbunden. Gerade ' + (l.length === 1 ? 'ist 1 anderer' : 'sind ' + l.length + ' andere') + ' da' + (n.length ? ': ' + n.slice(0, 8).join(', ') : '') + '.' : 'Verbunden, aber sonst ist gerade niemand da. Deine Kollegen müssen das Spiel gleichzeitig offen haben.';
}
function andereSpiele() {                                // zwei haben gleichzeitig ein Spiel eroeffnet: in der Auswahl eines davon anbieten
  $('w-link').hidden = !(window.NETZ && N.rolle === 'h' && (ffa ? N.sl.length < 3 : !N.gegen)); const allein = N.rolle === 'h' && (ffa ? !N.sl.length : !N.gegen), l = allein ? leute().filter(p => /^[a-z]{5}$/.test(p.presence?.offen || '')) : [], b = $('w-andere'), p = l[0]; b.hidden = !p; if (!p) return;
  b.textContent = (sauber(p.presence.name) || 'Jemand') + ' hat auch ein Spiel offen. Dort mitspielen'; b.onclick = async () => { const c = p.presence.offen, v = p.presence.m === 4; titel(); await onlineSeite(); if (N.lobby) verbinde(c, 'g', v); };
}
setInterval(lage, 1500);
// Eigene Webseite: Einladungslink verschicken und ueber den Link direkt ins Spiel
$('w-link').addEventListener('click', async () => {
  const u = location.origin + location.pathname + '?spiel=' + N.code + (ffa ? '4' : ''), b = $('w-link'), sag = t => { b.textContent = t; setTimeout(() => { b.textContent = 'Freunde einladen: Link schicken'; }, 2500); };
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Scuol Smash', text: 'Komm in mein Spiel!', url: u }); else { await navigator.clipboard.writeText(u); sag('Link kopiert!'); } } catch (e) { if (e?.name !== 'AbortError') prompt('Diesen Link schicken:', u); }
});
async function perLink() {
  const m = window.NETZ && /^([a-z]{5})(4?)$/.exec(new URLSearchParams(location.search).get('spiel') || ''); if (!m) return; history.replaceState(null, '', location.pathname);
  await onlineSeite(); if (N.lobby && szene === 'online') verbinde(m[1], 'g', !!m[2]);
}
async function onlineSeite() {
  zeige('online'); $('o-text').textContent = 'Verbinde …'; $('o-lage').textContent = ''; $('o-leer').hidden = true; $('o-liste').replaceChildren(); const lang = setTimeout(() => { if (szene === 'online' && !N.lobby) $('o-text').textContent = 'Das dauert ungewöhnlich lange. ' + GRUND; }, 9000); $('o-neu').disabled = $('o-neu4').disabled = true; $('o-name').value = N.name;
  try { N.lobby = N.lobby || await window.claude?.use?.('room') || null; } catch (e) { N.lobby = null; }
  clearTimeout(lang); if (szene !== 'online') return;
  if (!N.lobby) { $('o-text').textContent = GRUND; return; }
  N.lobby.presence({ da: N.name || 'Jemand' }).catch(() => {});
  $('o-neu').disabled = $('o-neu4').disabled = false; $('o-text').textContent = '';
  if (!N.hoert) { N.hoert = true; N.lobby.onPeers(() => { offene(); lage(); }, e => { N.lobby = null; N.hoert = false; if (szene === 'online') { $('o-lage').textContent = ''; $('o-neu').disabled = $('o-neu4').disabled = true; $('o-text').textContent = e?.code === 'not_granted' ? GRUND : 'Die Verbindung ist weg. Lade die Seite neu.'; } }); N.lobby.onConnection?.(lage); } offene(); lage();
}
function offene() {
  if (szene !== 'online' || !N.lobby) return;
  const l = N.lobby.peers().filter(p => !p.sameTab && /^[a-z]{5}$/.test(p.presence?.offen || '')).slice(0, 12);
  $('o-liste').replaceChildren(...l.map(p => { const b = document.createElement('button'); b.type = 'button'; const viele = p.presence.m === 4, nm = sauber(p.presence.name) || 'Unbekannt'; b.textContent = viele ? 'Alle gegen alle bei ' + nm + ' (' + Math.max(1, Math.min(4, p.presence.an | 0)) + ' von 4)' : 'Gegen ' + nm + ' spielen'; b.addEventListener('click', () => verbinde(p.presence.offen, 'g', viele)); return b; }));
  $('o-leer').hidden = l.length > 0;
}
$('o-name').addEventListener('input', () => { N.name = sauber($('o-name').value); try { localStorage.setItem('own2d-name', N.name); } catch (e) {} N.lobby?.presence({ da: N.name || 'Jemand' }).catch(() => {}); });
const neuerCode = () => Array.from({ length: 5 }, () => 'bcdfghjkmnpqrstvwxz'[Math.floor(Math.random() * 19)]).join('');
$('o-neu').addEventListener('click', () => verbinde(neuerCode(), 'h')); $('o-neu4').addEventListener('click', () => verbinde(neuerCode(), 'h', true));
async function verbinde(code, rolle, viele) {
  $('o-text').textContent = 'Verbinde …'; $('o-neu').disabled = $('o-neu4').disabled = true;
  let raum; try { raum = await N.lobby.join('own2d-' + code); } catch (e) { $('o-neu').disabled = $('o-neu4').disabled = false; $('o-text').textContent = 'Das hat nicht geklappt. Versuch es noch einmal.'; return; }
  if (szene !== 'online') { raum.leave(); return; }
  Object.assign(N, { raum, rolle, gegen: null, fname: '', z: { s: 0, h: 0, x: 0, c: 0, n: 0, a: 0, u: 0 }, alt: null, fern: {}, ev: [], evNr: 0, evAlt: -1, nr: 0, weg: 0, seit: Date.now(), code, sl: [], ich: 0, pc: true, na: [], fernM: [], eAltM: [], wegM: {} });
  ffa = !!viele; if (viele) { ANZ = 4; bots = [false, true, true, true]; }
  if (rolle === 'h') N.lobby.presence({ offen: code, name: N.name || 'Spieler 1', m: viele ? 4 : null, an: viele ? 1 : null }).catch(() => {});
  zurWahl('online'); raum.onPeers(netzNeu, () => { if (N.raum === raum) titel('Die Verbindung wurde getrennt.'); });
  clearInterval(N.uhr); N.uhr = setInterval(netzWache, 500);
}
const tasten4 = i => [taste[0].l ? 1 : 0, taste[0].r ? 1 : 0, taste[0].b ? 1 : 0, taste[0].s ? 1 : 0, N.z.s, N.z.h, N.z.x, N.z.n, N.z.a, N.z.c, N.z.u, ...(F[i]?.z === 'turm' && F[i].t > 6 ? [Math.round(F[i].zx), Math.round(F[i].zy)] : F[i]?.geld > 0 ? [Math.round(joy.x * 100), Math.round(joy.y * 100), taste[0].h ? 1 : 0] : F[i]?.k.spray ? [0, 0, taste[0].h ? 1 : 0] : [])];
function netzSelbst4() {
  if (N.rolle === 'g') { N.raum.presence({ r: 'g', n: N.name || 'Gast', f: wahl.f[wahl.dran], b: wahl.fertig[wahl.dran], sz: szene, e: tasten4(N.ich), q: N.tick }).catch(() => {}); return; }
  N.raum.presence({ r: 'h', m: 4, n: N.name || 'Spieler 1', sz: szene, sl: N.sl, fa: wahl.f.slice(0, ANZ), fb: wahl.fertig.slice(0, ANZ), na: Array.from({ length: ANZ }, (_, i) => bots[i] ? '' : namen(i)), bo: bots.map(b => b ? 1 : 0) }).catch(() => {});
  const offen = szene === 'wahl' && N.sl.length < 3; N.lobby?.presence({ offen: offen ? N.code : null, name: offen ? N.name || 'Spieler 1' : null, m: 4, an: 1 + N.sl.length }).catch(() => {});
}
function netzHost4() {                                  // Gastgeber: Plaetze, Figuren und Tasten von bis zu drei Gaesten
  const da = N.raum.peers().filter(p => !p.sameTab && p.presence?.r === 'g'), per = new Map(da.map(p => [p.peer, p.presence])); let neu = false;
  if (szene !== 'kampf') {
    for (const id of N.sl) if (per.has(id)) delete N.wegM[id]; else N.wegM[id] ||= Date.now();
    const sl = N.sl.filter(id => per.has(id) || Date.now() - N.wegM[id] < 3000); for (const p of da) if (!sl.includes(p.peer) && sl.length < 3) sl.push(p.peer);
    if (sl.join() !== N.sl.join()) { N.sl = sl; neu = true; }
    N.sl.forEach((id, i) => { const p = per.get(id); if (!p) return; const f = Number.isInteger(p.f) && p.f >= 0 && p.f < K.length ? p.f : 0, b = p.b === true && p.sz === 'wahl'; if (wahl.f[i + 1] !== f || !!wahl.fertig[i + 1] !== b || N.na[i + 1] !== sauber(p.n)) neu = true; wahl.f[i + 1] = f; wahl.fertig[i + 1] = b; N.na[i + 1] = sauber(p.n); });
    if (neu) { platzieren(); if (szene === 'wahl') { runde(); wahlZeigen(); } netzSelbst(); }
  }
  N.sl.forEach((id, i) => {
    const p = per.get(id), n = i + 1; schrittVon(n, p); if (!p) { N.wegM[id] ||= Date.now(); if (szene === 'kampf' && !bots[n] && Date.now() - N.wegM[id] > 4000) { bots[n] = true; taste[n] = {}; netzSelbst(); hud(); } return; }
    delete N.wegM[id]; if (!Array.isArray(p.e)) return; const e = p.e.map(v => Number(v) || 0), a = N.eAltM[n]; N.fernM[n] = { l: !!e[0], r: !!e[1], b: !!e[2], s: !!e[3], zx: e[11], zy: e[12], h: !!e[13] };
    if (a) [['s', 4], ['h', 5], ['x', 6], ['c', 9], ['u', 10]].forEach(([k, j]) => { if (e[j] > a[j]) kante[n][k] = 7; }); N.eAltM[n] = e;
  });
}
function netzGast4() {
  const alle = N.raum.peers(), ich = alle.find(p => p.sameTab), g = alle.find(p => p.presence?.r === 'h'); if (!g) { if (N.gegen && !N.weg) N.weg = Date.now(); return; }
  N.gegen = g.peer; N.weg = 0; const p = g.presence, sl = Array.isArray(p.sl) ? p.sl.slice(0, 3) : [], nr = ich ? sl.indexOf(ich.peer) + 1 : 0; N.fname = sauber(p.n); N.na = (Array.isArray(p.na) ? p.na : []).slice(0, 4).map(sauber); N.na[0] = N.fname;
  if (!nr) { if (szene === 'kampf' || p.sz === 'kampf' || sl.length >= 3) titel('Dieses Spiel ist voll oder läuft schon.'); return; }
  if (nr !== N.ich) { wahl.f[nr] = wahl.f[wahl.dran]; wahl.fertig[nr] = wahl.fertig[wahl.dran]; N.ich = nr; wahl.dran = nr; netzSelbst(); }
  const fa = (Array.isArray(p.fa) ? p.fa : []).slice(0, 4), n = Math.max(2, Math.min(4, fa.length)), bo = (Array.isArray(p.bo) ? p.bo : []).slice(0, n).map(Boolean); let neu = n !== ANZ || bo.join() !== bots.join(); ANZ = n; bots = bo;
  fa.forEach((v, i) => { if (i === nr && szene === 'wahl' && p.sz !== 'kampf') return; const f = Number.isInteger(v) && v >= 0 && v < K.length ? v : 0; if (wahl.f[i] !== f) { wahl.f[i] = f; neu = true; } if (i !== nr) { const b = !!p.fb?.[i]; if (!!wahl.fertig[i] !== b) neu = true; wahl.fertig[i] = b; } });
  if (p.sz === 'kampf' && szene === 'wahl') { N.alt = null; N.evAlt = -1; kampf(); } else if (p.sz === 'wahl' && szene === 'kampf') zurWahl(); else if (szene === 'wahl' && neu) { runde(); }
  if (szene === 'wahl') wahlZeigen(); if (szene === 'kampf') { if (F.length !== ANZ) runde(); if (neu) hud(); if (p.s && typeof p.s === 'object' && p.s.nr !== N.alt?.nr) N.alt = p.s; }
}
function netzSelbst() {
  if (!N.raum) return; if (ffa) return netzSelbst4(); const me = N.rolle === 'g' ? 1 : 0;
  N.raum.presence({ r: N.rolle, n: N.name || 'Spieler ' + (me + 1), f: wahl.f[me], b: wahl.fertig[me], sz: szene, gegen: N.rolle === 'h' ? N.gegen : null, e: N.rolle === 'g' ? tasten4(1) : null, q: N.rolle === 'g' ? N.tick : null }).catch(() => {});
}
function netzNeu() {
  if (!N.raum) return; if (ffa) return N.rolle === 'h' ? netzHost4() : netzGast4(); const alle = N.raum.peers(), ich = alle.find(p => p.sameTab), ander = N.rolle === 'h' ? 'g' : 'h';
  let g = alle.find(p => p.peer === N.gegen);
  if (!g && !N.gegen) {
    g = alle.find(p => !p.sameTab && p.presence?.r === ander);
    if (g && N.rolle === 'g' && g.presence.gegen && ich && g.presence.gegen !== ich.peer) { titel('Dieses Spiel ist schon voll.'); return; }
    if (g) { N.gegen = g.peer; if (N.rolle === 'h') { N.lobby?.presence({ offen: null, name: null }).catch(() => {}); netzSelbst(); } }
  }
  if (!g) { if (N.gegen && !N.weg) N.weg = Date.now(); return; }
  N.weg = 0; const p = g.presence, o = N.rolle === 'h' ? 1 : 0;
  if (N.rolle === 'g' && p.gegen && ich && p.gegen !== ich.peer) { titel('Dieses Spiel ist schon voll.'); return; }
  N.fname = sauber(p.n);
  const f = Number.isInteger(p.f) && p.f >= 0 && p.f < K.length ? p.f : 0;
  if (N.rolle === 'g') {
    if (p.sz === 'kampf' && szene === 'wahl' && wahl.fertig[1]) { wahl.f[0] = f; N.alt = null; kampf(); }
    else if (p.sz === 'wahl' && szene === 'kampf') zurWahl();
    if (szene === 'kampf' && p.s && typeof p.s === 'object' && p.s.nr !== N.alt?.nr) N.alt = p.s;
  } else if (Array.isArray(p.e)) {
    schrittVon(1, p);
    const e = p.e.map(v => Number(v) || 0), a = N.eAlt; N.fern = { l: !!e[0], r: !!e[1], b: !!e[2], s: !!e[3], zx: e[11], zy: e[12], h: !!e[13] };
    if (a) { ['s', 'h', 'x'].forEach((k, i) => { if (e[4 + i] > a[4 + i]) kante[1][k] = 7; }); if (e[9] > a[9]) kante[1].c = 7; if (e[10] > a[10]) kante[1].u = 7; if (szene === 'kampf') { if (e[7] > a[7]) nochmal('n'); else if (e[8] > a[8]) nochmal('a'); } }
    N.eAlt = e;
  }
  if (szene === 'wahl') { if (wahl.f[o] !== f || !F[o]) { wahl.f[o] = f; F[o] = figur(o, o ? 682 : 470, o ? -1 : 1); } wahl.fertig[o] = p.b === true && p.sz === 'wahl'; wahlZeigen(); hud(); hostStart(); }
}
function schrittVon(n, p) { if (Number.isInteger(p?.q) && p.q !== N.qs[n]?.[0]) N.qs[n] = [p.q, 0]; }
function hostStart() { if (N.rolle === 'h' && N.gegen && szene === 'wahl' && wahl.fertig[0] && wahl.fertig[1]) kampf(); }
function hostEingabe() { if (ffa) { for (let i = 1; i < ANZ; i++) taste[i] = bots[i] ? {} : N.fernM[i] || {}; } else taste[1] = N.fern; }
function hostSenden() {
  if (!stopp) for (const q of N.qs) if (q) q[1]++;
  if (++N.nr % 2 || !N.raum) return; const q = v => Math.round(v * 10) / 10, c = v => Math.round(v * 100) / 100;
  N.raum.presence({ s: { vg: F.map(f => N.qs[f.nr] ? [...N.qs[f.nr], c(f.x), c(f.y), c(f.vx), c(f.vy), f.luft ? 1 : 0, f.antritt || 0, f.spr || 0, f.coyote || 0, f.durch || 0] : 0), et: [E.tempo, E.sprung], nr: N.nr, p: phase, ph, pk: punkte, a: ansage, st: stopp, w: q(wackel), ev: N.ev, f: F.map(f => [q(f.x), q(f.y), f.dir, f.z, f.t, q(f.hp), q(f.vy), q(f.gr), f.weg ? 1 : 0, f.warte, f.schild, Math.ceil(f.slade / 10), f.salto, f.stoss, Math.ceil(f.ulti / 30), ...(spaeht(f) ? [f.spaeh, Math.round(f.zx), Math.round(f.zy), f.sch, f.kt, Math.round(f.kx), Math.round(f.ky)] : [])]), k: kreiden.map(e => [q(e.x), q(e.y), q(e.vx), e.c, q(e.vy || 0), ...(e.c === 8 ? [e.t] : [])]), ...(krebse.length ? { kr: krebse.map(e => [e.id, Math.round(e.x), Math.round(e.y), e.z, q(e.vx), e.vy, e.an, e.pl, e.t]) } : {}), ...(F.some(f => f.k.spray) ? { sf: F.map(f => f.farbe), sk: F.map(f => Math.round(f.tank / 2)) } : {}), ...(F.some(f => f.belei || f.blase) ? { pb: F.map(f => [f.belei, f.blase, f.sp]) } : {}), ...(F.some(f => f.geld) ? { gd: F.map(f => [f.geld, f.fpause, f.gw]) } : {}), ...(F.some(f => f.holo) ? { ho: F.map(f => f.holo ? [f.holo, f.ha[0], f.ha[1], f.hs] : 0) } : {}), ...(F.some(f => f.regen) ? { rg: F.map(f => f.regen) } : {}) } }).catch(() => {});
}
// Vorhersage beim Gast: Laufen, Springen und Ducken der eigenen Figur rechnet er sofort selbst. Jede Meldung des Gastgebers sagt, bis zu welchem
// Schritt dessen Stand reicht. Von dort rechnet der Gast mit seinen gemerkten Tasten bis jetzt nach und gleicht den Rest weich aus.
const V = { b: null, t: [], neu: [], s: 0, dx: 0, dy: 0, aus: 0 };
function vorEingabe() {
  N.tick++; const h = N.z.s !== V.s; V.s = N.z.s; V.t[N.tick % 64] = { n: N.tick, l: !!taste[0].l, r: !!taste[0].r, b: !!taste[0].b, s: !!taste[0].s, h }; while (V.neu.length && V.neu[0] < N.tick - 60) V.neu.shift();
}
function vorSchritt(b, i, f) {
  const r = i.r - i.l, voll = V.tempo * f.k.tempo * (1 - .15 * krebse.filter(q => q.an === f.nr).length); if (i.h) b.js = 7;
  for (const n of ['antritt', 'durch']) if (b[n] > 0) b[n]--;
  const block = i.b && !b.luft; if (!block && r) { if (!b.luft && Math.abs(b.vx) < voll * .2 && !b.antritt) { b.antritt = 9; b.vx = r * voll * .7; } b.dir = r; } else b.dir = 0;
  b.vx += ((block ? 0 : r * voll * (b.antritt > 0 && !b.luft ? 1.18 : 1)) - b.vx) * (b.luft ? r ? .2 : .06 : .34);
  if (i.b && b.luft && b.vy > -3) b.vy = Math.max(b.vy, SCHNELLFALL);
  if (!b.luft) b.z = i.b ? 'block' : r ? 'geht' : 'steht';
  if (b.js > 0 && (!b.luft || b.coyote > 0 || b.spr < spruenge(f))) { const zweit = b.luft && b.coyote <= 0; b.spr = zweit ? Math.max(1, b.spr) + 1 : 1; b.coyote = 0; b.js = 0; b.vy = -Math.sqrt(2 * G * V.sprung * f.k.sprung * KOERPER * (zweit ? .7 : 1)); b.luft = true; b.z = 'luft'; }
  if (b.js > 0) b.js--;
  if (b.luft) { b.vy = Math.min(17, b.vy + G * (!i.s && b.vy < 0 ? 1.9 : b.vy > 0 ? FALL : 1)); b.y += b.vy; if (b.coyote > 0) b.coyote--; }
  b.x = Math.max(X0 + 40, Math.min(X1 - 40, b.x + b.vx));
  for (const g of F) if (g !== f && !g.weg && !(ffa && g.tot) && g.z !== 'plan' && Math.abs(g.y - b.y) < 50) { const d = g.x - b.x; if (Math.abs(d) < 26) b.x -= (26 - Math.abs(d)) / 4 * (d >= 0 ? 1 : -1); }      // nicht durch den Gegner laufen
  if (!b.luft && unter(b.x, b.y) !== b.y) { b.luft = true; b.coyote = 7; b.spr = Math.max(b.spr, 1); b.vy = 0; b.z = 'luft'; }
  const land = y => { b.y = y; b.vy = 0; b.luft = false; b.spr = 0; b.z = 'steht'; };
  if (b.luft && b.vy > 0 && !(b.durch > 0) && !i.b) for (const p of PLATT) if (b.y >= p.y && b.y - b.vy <= p.y + 1 && Math.abs(b.x - p.x) < p.b + 6) { land(p.y); break; }
  if (b.luft && b.vy >= 0 && b.y >= BODEN && aufBruecke(b.x)) { if (b.y - b.vy <= BODEN + 6) land(BODEN); else if (b.y > BODEN + 14) { b.x = b.x < 576 ? RL - 2 : RR + 2; b.vx = 0; } }
}
function vorhersage(f, s, v, z, neu) {
  const m = Array.isArray(s.vg) ? s.vg[f.nr] : 0;
  if (!Array.isArray(m) || m.length < 11 || !(z === 'steht' || z === 'geht' || z === 'luft' || z === 'block') || phase !== 'kampf' || f.weg || !(+v[5] > 0) || f.geld > 0 || v[15] > 0 || f.y > BODEN + 30) { if (V.b) V.aus = 14; V.b = null; return null; }
  if (s.st > 0 && V.b) return { x: V.b.x + V.dx, y: V.b.y + V.dy };
  if (neu) {
    const n = m.map(Number), alt = { x: f.x, y: f.y }, b = { x: n[2] || 0, y: n[3] || 0, vx: n[4] || 0, vy: n[5] || 0, luft: !!n[6], antritt: n[7] | 0, spr: n[8] | 0, coyote: n[9] | 0, durch: n[10] | 0, dir: 0, js: 0, z };
    V.tempo = +s.et?.[0] || E.tempo; V.sprung = +s.et?.[1] || E.sprung;
    let bis = n[0] + n[1] - 1; const offen = V.neu.find(q => q > n[0]); if (offen !== undefined) bis = Math.min(bis, offen - 1);      // spaetere Tasten kennt der Gastgeber noch nicht
    bis = Math.max(N.tick - 30, Math.min(N.tick - 1, bis)); for (let q = bis - 6; q <= bis; q++) { const i = V.t[(q + 64) % 64]; if (i?.n === q && i.h && b.vy >= 0 && !b.luft) b.js = 7 - (bis - q); }
    for (let q = bis + 1; q < N.tick; q++) { const i = V.t[q % 64]; if (i?.n === q) vorSchritt(b, i, f); }
    V.b = b; vorSchritt(b, V.t[N.tick % 64], f); V.dx = alt.x + b.vx - b.x; V.dy = alt.y + (b.luft ? b.vy : 0) - b.y; if (Math.abs(V.dx) + Math.abs(V.dy) > 110) V.dx = V.dy = 0;
  } else if (V.b) vorSchritt(V.b, V.t[N.tick % 64], f); else return null;
  V.dx *= .8; V.dy *= .7; if (!V.b.luft && Math.abs(V.dy) < 3) V.dy = 0; return { x: V.b.x + V.dx, y: V.b.y + V.dy };
}
function gastSchritt() {
  fx = fx.filter(e => ++e.t < e.a.n * 2); if (wackel > 0) wackel *= .86; ph++; teileSchritt(); for (const e of kreiden) { e.x += e.vx; e.y += e.vy || 0; }
  for (const e of krebse) { e.t++; if (e.z < 2) { e.x += e.vx; e.y += e.z ? 0 : e.vy; } } for (const f of F) { for (const n of ['regen', 'belei', 'blase', 'geld', 'gw', 'holo', 'hs']) if (f[n] > 0) f[n]--; for (const s of [0, 1]) if (f.ha[s] > 0 && ++f.ha[s] > HANDENDE) f.ha[s] = 0; }
  vorEingabe();
  const t = [taste[0].l, taste[0].r, taste[0].b, taste[0].s, taste[0].h, N.z.s, N.z.h, N.z.x, N.z.c, N.z.u].join(); if (t !== N.tAlt || (F[lokalNr()].z === 'turm' || F[lokalNr()].geld > 0) && zeit % 3 === 0 || N.tick % 30 === 0) { if (t !== N.tAlt) V.neu.push(N.tick); N.tAlt = t; netzSelbst(); }
  const s = N.alt; if (!s || !Array.isArray(s.f)) return;
  const neu = s.nr !== N.gez, sprung = Math.max(1, Math.min(12, s.nr - N.gez || 2)); N.gez = s.nr; N.her = neu ? 0 : (N.her || 0) + 1;
  if (neu) {
    if (['start', 'kampf', 'ende', 'schluss'].includes(s.p)) phase = s.p; ph = Number(s.ph) || 0; ansage = s.a === 'K.o.!' ? 'K.o.!' : 'Abgestürzt!'; wackel = Math.min(9, Number(s.w) || 0);
    if (Array.isArray(s.pk)) punkte = [0, 1, 2, 3].map(i => s.pk[i] | 0);
    for (const e of Array.isArray(s.ev) ? s.ev.slice(-10) : []) if (e[0] > N.evAlt) { if (N.evAlt >= 0 || s.nr > 0) { if (Object.hasOwn(FX, e[1])) { if (e.length > 2) effekt(e[1], +e[2] || 0, +e[3] || 0, e[4] < 0 ? -1 : 1, e[5] | 0); } } N.evAlt = e[0]; if (e.length === 2) ton(String(e[1])); }
  }
  if (neu) kreiden = (Array.isArray(s.k) ? s.k.slice(0, 48) : []).map(e => ({ x: +e[0] || 0, y: +e[1] || 0, vx: +e[2] || 1, c: Math.min(16, Math.max(0, e[3] | 0)), vy: +e[4] || 0, von: 0, t: e[5] | 0 }));
  if (neu) {
    krebse = (Array.isArray(s.kr) ? s.kr.slice(0, 60) : []).filter(Array.isArray).map(e => ({ id: e[0] | 0, x: +e[1] || 0, y: +e[2] || 0, z: Math.max(0, Math.min(2, e[3] | 0)), vx: +e[4] || 0, vy: +e[5] || 0, an: Math.max(0, Math.min(F.length - 1, e[6] | 0)), pl: Math.max(0, Math.min(2, e[7] | 0)), t: e[8] | 0, von: 0 }));
    F.forEach((f, i) => { if (Array.isArray(s.sf)) f.farbe = Math.abs(s.sf[i] | 0) % 6; if (Array.isArray(s.sk)) f.tank = Math.max(0, Math.min(TANK, (s.sk[i] | 0) * 2)); const b = Array.isArray(s.pb) && Array.isArray(s.pb[i]) ? s.pb[i] : [0, 0, f.sp]; f.belei = Math.max(0, Math.min(BELEIDIGT, b[0] | 0)); f.blase = Math.max(0, Math.min(84, b[1] | 0)); f.sp = Math.max(0, Math.min(SPRUECHE - 1, b[2] | 0)); const m = Array.isArray(s.gd) && Array.isArray(s.gd[i]) ? s.gd[i] : [0, 0, 0]; f.geld = Math.max(0, Math.min(GELD, m[0] | 0)); if (f.geld > 0) f.fpause = Math.max(0, Math.min(99, m[1] | 0)); f.gw = Math.max(0, Math.min(99, m[2] | 0)); { const m = Array.isArray(s.ho) && Array.isArray(s.ho[i]) ? s.ho[i] : [0, 0, 0, 0]; f.holo = Math.max(0, Math.min(HOLO, m[0] | 0)); f.ha = [1, 2].map(j => Math.max(0, Math.min(HANDENDE, m[j] | 0))); f.hs = Math.max(0, Math.min(99, m[3] | 0)); } f.regen = Array.isArray(s.rg) ? Math.max(0, Math.min(REGEN, s.rg[i] | 0)) : 0; });
  }
  s.f.slice(0, F.length).forEach((v, i) => {
    const f = F[i], mein = i === lokalNr(), fx0 = f.x, inLuft = f.luft, x = +v[0] || 0, y = +v[1] || 0, z = Object.hasOwn(ANIM, v[3]) || v[3] === 'luft' ? v[3] : 'steht', weit = Math.abs(x - f.x) + Math.abs(y - f.y) > 110;
    if (neu) { f.zug = f.altX === undefined || weit ? 0 : Math.max(-9, Math.min(9, (x - f.altX) / sprung)); f.altX = x; }
    const vor = mein && vorhersage(f, s, v, z, neu), k = s.st > 0 ? 0 : Math.min(5, N.her);      // zwischen zwei Meldungen laufen die anderen im gleichen Tempo weiter
    if (vor) { f.x = vor.x; f.y = vor.y; } else { const zart = mein && V.aus > 0; if (zart) V.aus--; f.x += (x + (mein ? 0 : f.zug * k) - f.x) * (weit ? 1 : zart ? .16 : .42); f.y += (y - f.y) * (weit ? 1 : .5); }
    f.dir = v[2] < 0 ? -1 : 1; f.vy = +v[6] || 0; f.gr = Math.max(.3, Math.min(1, +v[7] || 1)); f.weg = !!v[8]; if (f.weg && ffa) f.y = Math.min(f.y, H + 400); f.warte = v[9] | 0; f.luft = Math.abs(y - (unter(x, y) ?? 9999)) > 1.5 || z === 'haengt' || z === 'klettert'; { const v = f.x - fx0, d0 = f.vx; f.vx += (Math.max(-9, Math.min(9, v)) - f.vx) * .4; if (!f.luft && f.z === 'geht' && Math.abs(d0) > 1.6 && d0 * f.dir < 0 && !f.brems) f.brems = 7; f.lauf += v * f.dir; }
    if (vor) { f.vy = V.b.vy; f.luft = V.b.luft; if (V.b.dir) f.dir = V.b.dir; }
    if (neu) { f.schild = Math.min(SCHILD, v[10] | 0); f.slade = (v[11] | 0) * 10; f.ulti = Math.max(0, Math.min(ULTI, (v[14] | 0) * 30)); f.salto = Math.min(40, v[12] | 0); f.stoss = v[13] | 0; } else for (const n of ['schild', 'salto', 'stoss']) if (f[n] > 0) f[n]--;
    if (f.brems > 0) f.brems--; if (f.land > 0) f.land--; if (inLuft && !f.luft && !f.weg) f.land = 9;
    if (f.fpause > 0) f.fpause--; if (z === 'wirbel' && f.z !== z) f.fpause = WIRBELPAUSE;
    if (vor) { if (V.b.z !== f.z) { f.z = V.b.z; f.t = 0; } else if (!(s.st > 0)) f.t++; }
    else if (z !== f.z) { f.z = z; f.t = v[4] | 0; } else if (neu && Math.abs(f.t - v[4]) > 5) f.t = v[4] | 0; else if (!(s.st > 0)) f.t++;
    if (neu) { f.spaeh = Math.max(0, Math.min(SPAEHZEIT, v[15] | 0)); if (z === 'turm') { f.sch = v[18] | 0; if (mein && f.kt > 42 && (v[19] | 0) < 30 && f.t > 5) f.ay -= 7; f.kt = Math.max(0, v[19] | 0); f.kx = v[20] | 0; f.ky = v[21] | 0; } } else { if (f.spaeh > 1) f.spaeh--; if (f.kt < 99) f.kt++; }
    if (z === 'turm' && v.length > 17) { const e = f.t < 5 ? 1 : mein ? 0 : .4; if (mein) zielen(f, { l: taste[0].l, r: taste[0].r, b: taste[0].b, halt: !!taste[0].s }); f.zx += ((v[16] | 0) - f.zx) * e; f.zy += ((v[17] | 0) - f.zy) * e; }
    const hp = Math.max(0, Math.min(100, +v[5] || 0)); if (hp !== f.hp) { f.hp = hp; hud(); } if (ffa && hp > 0 && f.gemeldet) { f.gemeldet = false; f.tot = false; }
  });
  if (ffa) rausPruefen();
  const pt = punkte.join(); if (pt !== N.pAlt) { N.pAlt = pt; hud(); }
}
function netzWache() {
  if (!N.raum) return;
  if (N.weg && Date.now() - N.weg > 5000) titel((N.fname || 'Dein Gegner') + ' hat das Spiel verlassen.');
  else if (N.rolle === 'g' && !N.gegen && Date.now() - N.seit > (window.NETZ ? 45000 : 12000)) titel('Dieses Spiel gibt es nicht mehr.');
  else netzNeu();
}
function netzEnde() {
  N.qs = []; V.b = null; V.neu = []; clearInterval(N.uhr); const r = N.raum; if (!r && !N.rolle) return;
  if (N.rolle === 'h') N.lobby?.presence({ offen: null, name: null }).catch(() => {});
  Object.assign(N, { sl: [], ich: 0, na: [], fernM: [], eAltM: [], wegM: {}, raum: null, rolle: null, gegen: null, alt: null, eAlt: null, tAlt: null, gez: null, weg: 0, fern: {} }); try { r?.leave()?.catch?.(() => {}); } catch (e) {}
}
// ---------- Start ----------
const bilder = ['himmel', 'wolken', ...EBENEN.map(e => e[0]), 'kanji', 'kreide', 'ball', 'doppelmeter', 'bauplan', 'ulti-boden', 'ulti-plan', 'ulti-papier', 'wirbel', 'figur-spaeher', 'wandel', 'visier', 'turm', 'plattform', 'krebs', 'zeichen', 'tierkreis', 'sprueche', 'figur-anzug', 'geld', 'rennvelo', 'spray', 'joint', 'figur-nanes-dj', 'riese-koerper', 'riese-arm', 'riese-platte', 'riese-glanz', 'sieg', ...K.map(k => k.bild), ...Object.values(FX).filter(f => f.bild).map(f => f.bild)];
let geladen = 0, alt = 0, rest = 0;
Promise.all(bilder.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { $('ansage').textContent = 'Lade ' + Math.round(++geladen / bilder.length * 100) + ' %'; ok(); }; i.onerror = () => no(n); i.src = 'bilder/' + n + '.png'; B[n] = i; }))).then(() => {
  reglerZeigen(); groesse(); kartenBauen(); titel(); kamera(true); $('ansage').textContent = ''; setTimeout(perLink, 60);
  const lauf = t => { requestAnimationFrame(lauf); rest += Math.min(100, t - alt || 0); alt = t; if (!$('panel').hidden && !N.rolle) { rest = 0; male(); return; } if (window.__test.halt) rest = 0; while (rest >= 1000 / 60) { schritt(); kamera(); rest -= 1000 / 60; } male(); texte(); };
  requestAnimationFrame(lauf);
  window.__test = { ffa: () => ffa, bots: () => bots, gegner, istBot, halt: false, kihand: computer, weiter: (n, blind) => { while (n-- > 0) { schritt(); if (!blind) kamera(); } if (!blind) { male(); texte(); } }, K, kreiden: () => kreiden, krebse: () => krebse, teile: () => teile, N, wahl, szene: () => szene, F: () => F, cam, E, taste, kante, phase: () => phase, punkte: () => punkte };
}).catch(n => { $('ansage').textContent = 'Ein Bild fehlt: ' + n; });
}
