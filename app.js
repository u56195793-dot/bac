const app = document.getElementById('app');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n };
const card = (...k) => el('div', {className:'c'}, ...k);
const btn = (text, onclick, className = '') => el('button', {textContent:text, onclick, className});
const h = t => el('h2', {textContent:t});
const p = (t, c = '') => el('p', {textContent:t, className:c});
let branch = load('branch', null), tick = null;
if (!BRANCHES[branch]) branch = null;

function show(view) {
  clearInterval(tick); app.replaceChildren(); window.scrollTo(0, 0);
  (branch ? view : start)();
}
function start() {
  app.append(h('اختر شعبتك'), ...Object.keys(BRANCHES).map(b => btn(b, () => { branch = b; save('branch', b); show(home) }, 'full')));
}
function home() {
  const date = load('date', '2027-06-13');
  const days = Math.max(0, Math.ceil((new Date(date + 'T08:00') - new Date()) / 864e5));
  const input = el('input', {type:'date', value:date, onchange:e => { if (e.target.value) { save('date', e.target.value); show(home) } }});
  app.append(h('نقطة ضعفي'), p('شعبة ' + branch, 'm'),
    card(el('div', {className:'big', textContent:days}), p('يومًا على البكالوريا (التاريخ تقديري، عدّله عند الإعلان الرسمي)', 'm'), input),
    card(p('نصيحة اليوم: ' + TIPS[new Date().getDate() % TIPS.length])),
    btn('مؤقت التركيز', () => show(timer), 'full'), btn('بطاقات المراجعة', () => show(cards), 'full'),
    btn('جدول الأسبوع', () => show(week), 'full'),
    btn('الوضع الليلي', () => { save('dark', document.body.classList.toggle('dark')) }, 'full'),
    btn('تغيير الشعبة', () => { branch = null; show(home) }, 'full'));
}
function quiz() {
  if (!BRANCHES[branch].some(x => x[0] === 'الرياضيات' && x[2].includes('المتتاليات')))
    return app.append(h('التشخيص'), card(p('التشخيص الحالي خاص بالمتتاليات للشعب العلمية. أضف أسئلة شعبتك في data.js')));
  let i = 0; const wrong = [];
  const step = () => {
    app.replaceChildren(h('تشخيص المتتاليات'));
    if (i === QUIZ.length) {
      save('result', {score:QUIZ.length - wrong.length, wrong}); return result();
    }
    const q = QUIZ[i], box = card(p(`السؤال ${i + 1} من ${QUIZ.length}`, 'm'), p(q.q));
    let done = false;
    q.o.forEach((o, j) => box.append(btn(o, () => {
      if (done) return; done = true;
      if (j !== q.a) wrong.push(i);
      box.append(p((j === q.a ? '✅ صحيح. ' : '❌ خطأ. ') + q.e), btn('التالي', () => { i++; step() }, 'p'));
    }, 'full')));
    app.append(box);
  };
  const old = load('result', null);
  if (!old) return step();
  result();
  function result() {
    const r = load('result', old);
    app.replaceChildren(h('نتيجتك'), card(el('div', {className:'big', textContent:`${r.score}/${QUIZ.length}`}),
      p(r.wrong.length ? 'نقاط ضعفك، راجع واحدة كل يوم:' : 'ممتاز، انتقل إلى تمارين الباك.')),
      ...r.wrong.map((k, d) => card(p(`اليوم ${d + 1}: ${QUIZ[k].t}`), p(QUIZ[k].e, 'm'), p('20 دقيقة: راجع القاعدة ثم حل 3 تمارين', 'm'))),
      btn('أعد الاختبار', () => { i = 0; wrong.length = 0; step() }, 'p'));
  }
}
function calc() {
  const notes = load('notes-' + branch, {}), out = card(), target = load('target', 14);
  const update = () => {
    let sum = 0, filled = 0, total = 0;
    BRANCHES[branch].forEach(([n, c]) => { total += c; if (notes[n] !== undefined) { sum += notes[n] * c; filled += c } });
    out.replaceChildren(el('div', {className:'big', textContent: filled ? (sum / filled).toFixed(2) : '—'}), p('معدل المواد المملوءة', 'm'));
    if (filled < total) {
      const need = (load('target', 14) * total - sum) / (total - filled);
      out.append(p(need > 20 ? 'الهدف غير ممكن بهذه العلامات.' : `للوصول إلى هدفك تحتاج معدل ${Math.max(0, need).toFixed(2)} في المواد الباقية.`));
    }
  };
  const num = (value, fn) => el('input', {type:'number', min:0, max:20, step:0.25, value, oninput:e => {
    const v = e.target.value === '' ? undefined : Math.min(20, Math.max(0, +e.target.value)); fn(v); update() }});
  app.append(h('حاسبة المعدل'), out,
    card(el('div', {className:'row'}, el('b', {textContent:'المعدل المطلوب'}), num(target, v => save('target', v ?? 0))),
      ...BRANCHES[branch].map(([n, c]) => el('div', {className:'row'}, el('span', {textContent:`${n} (×${c})`}),
        num(notes[n] ?? '', v => { notes[n] = v; save('notes-' + branch, notes) })))),
    p('المعاملات تقريبية، تحقق منها من مصدر رسمي.', 'm'));
  update();
}
function progress() {
  const done = load('done-' + branch, {});
  app.append(h('تقدمي'));
  BRANCHES[branch].forEach(([name, , units]) => {
    const bar = el('progress', {max:units.length}), box = card(el('b', {textContent:name}), bar);
    const count = () => bar.value = units.filter(u => done[name + u]).length;
    units.forEach(u => box.append(el('label', {className:'row'}, el('span', {textContent:u}),
      el('input', {type:'checkbox', checked:!!done[name + u], onchange:e => { done[name + u] = e.target.checked; save('done-' + branch, done); count() }}))));
    count(); app.append(box);
  });
}
function timer() {
  let end = 0, mins = 25;
  const clock = el('div', {className:'big', textContent:'25:00'}), msg = p('', 'm');
  const run = (m) => {
    clearInterval(tick); mins = m; end = Date.now() + m * 60000; msg.textContent = m > 10 ? 'ركز' : 'راحة';
    const draw = () => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      if (!s) { clearInterval(tick); msg.textContent = 'انتهى الوقت ✅'; navigator.vibrate?.(600) }
    };
    draw(); tick = setInterval(draw, 500);
  };
  app.append(h('مؤقت التركيز'), card(clock, msg, ...[25, 50, 5, 10].map(m => btn(m + ' دقيقة', () => run(m), 'full'))));
}
function cards() {
  let i = 0, back = false;
  const text = el('div', {className:'c big'});
  const draw = () => text.textContent = CARDS[i][back ? 1 : 0];
  app.append(h('بطاقات المراجعة'), text, btn('اقلب', () => { back = !back; draw() }, 'full'),
    btn('التالي', () => { i = (i + 1) % CARDS.length; back = false; draw() }, 'full'));
  draw();
}
function week() {
  const list = [...BRANCHES[branch]].filter(x => x[0] !== 'التربية البدنية'), credit = list.map(() => 0);
  const total = list.reduce((a, x) => a + x[1], 0);
  const next = skip => {
    list.forEach((x, i) => credit[i] += x[1]);
    let best = -1;
    credit.forEach((c, i) => { if (i !== skip && (best < 0 || c > credit[best])) best = i });
    credit[best] -= total; return best;
  };
  app.append(h('جدول الأسبوع'), p('حصتان يوميًا حسب المعاملات. الجمعة للراحة والاستدراك.', 'm'));
  ['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس'].forEach(d => {
    const a = next(-1), b = next(a);
    app.append(card(el('b', {textContent:d}), p(`${list[a][0]} + ${list[b][0]}`)));
  });
}
[['الرئيسية', home], ['التشخيص', quiz], ['المعدل', calc], ['تقدمي', progress]]
  .forEach(([t, v]) => document.getElementById('nav').append(btn(t, () => show(v))));
if (load('dark', false)) document.body.classList.add('dark');
show(home);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
