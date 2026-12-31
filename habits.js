/* The tools use calendar dates and clock times only. No network, storage or URL state. */
(function () {
  'use strict';
  const two = n => String(n).padStart(2,'0');
  const localDay = now => [now.getFullYear(), two(now.getMonth()+1), two(now.getDate())].join('-');
  const dayMs = 86400000;
  function dayNumber(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const time = Date.parse(value + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== value) return NaN;
    return time/dayMs;
  }
  function streak(from, today) {
    const start = dayNumber(from), days = dayNumber(today) - start + 1;
    if (!Number.isFinite(days) || days < 1 || from < '0001-01-01') return null;
    const goal = [3,7,14,30,60,90,120,180,270,365,730].find(n => n > days)
      || (Math.floor(days / 365)+1) * 365;
    return { days, goal, date: new Date((start+goal-1)*dayMs) };
  }
  function plan(time, offset) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || ![15,30,60].includes(offset)) return null;
    const [h,m] = time.split(':').map(Number);
    const start = h*60 + m - offset;
    const mins = (start+1440)%1440;
    return { clock: two(Math.floor(mins/60))+':'+two(mins%60), previous: start<0 };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { streak, localDay, plan };
  if (typeof document === 'undefined') return;
  const byId = id => document.getElementById(id);
  const root = byId('try-tool');
  if (!root) return;
  const ja = document.documentElement.lang === 'ja';
  const field = byId('start'), offset = byId('before'), result = byId('answer');
  const hint = byId('suggestion'), bar = byId('milestone');
  const pretty = new Intl.DateTimeFormat(ja?'ja-JP':'en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
  const today = () => localDay(new Date());
  function update() {
    if (offset) {
      const p = plan(field.value, Number(offset.value));
      result.textContent = p ? p.clock : '—';
      const prev = p && p.previous ? (ja?'前日の':'the day before ') : '';
      hint.textContent = !p ? (ja?'就寝時刻を選んでください。':'Choose a bedtime.') :
        ja ? prev + p.clock + 'にスマホを充電場所へ。就寝までの' + offset.value + '分は画面を閉じてみましょう。'
           : 'Put your phone on its charger at ' + p.clock + (prev?' the day before':'') + '. Leave the last ' + offset.value + ' minutes screen-free.';
      return;
    }
    field.max = today();
    const s = streak(field.value,field.max);
    bar.hidden = !s;
    if (!s) {
      result.textContent = '—';
      hint.textContent = field.value > field.max ?
        (ja?'未来の日付です。今日以前の日付を選んでください。':'Choose today or an earlier date.') :
        (ja?'開始日を選んでください。':'Choose your start date.');
      return;
    }
    bar.max = s.goal;
    bar.value = s.days;
    const n = s.goal-s.days;
    result.textContent = ja ? s.days+'日目' : 'Day '+s.days;
    hint.textContent = ja ? s.goal+'日目は'+pretty.format(s.date)+'。あと'+n+'日です。'
      : n+(n===1?' day':' days')+' until day '+s.goal+' on '+pretty.format(s.date)+'.';
  }
  const reset = () => {
    field.value = offset?'23:30':today();
    if (offset) offset.value='30';
    update();
  };
  root.addEventListener('input', update);
  root.addEventListener('change', update);
  byId('reset-tool').addEventListener('click',reset);
  reset();
  root.hidden = false;
  window.addEventListener('pagehide',reset);
  window.addEventListener('pageshow',update);
  if (!offset) {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
    window.setInterval(() => { if (field.max!==today()) update(); }, 30000);
  }
})();
