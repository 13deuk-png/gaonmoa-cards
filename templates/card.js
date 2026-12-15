// 데이터 기반 카드 렌더러. window.renderCard(data) → DOM, window.setTime(t) → 모션 상태(결정적).
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// *강조* → <span class>, \n → <br>
const rich = (s, tag, cls) => esc(s).replace(/\*(.+?)\*/g, `<${tag}${cls ? ` class="${cls}"` : ''}>$1</${tag}>`).replace(/\n/g, '<br>');

function mascot(body, cheek, screen, screenText, ink = '#1A1A1A') {
  return `<svg width='250' height='300' viewBox='0 0 250 300'>
<path d='M40 190 C10 200 8 150 30 120' stroke='${ink}' stroke-width='9' fill='none' stroke-linecap='round'/>
<path d='M210 190 C240 200 244 150 222 118' stroke='${ink}' stroke-width='9' fill='none' stroke-linecap='round'/>
<rect x='62' y='258' width='34' height='34' rx='12' fill='${ink}'/><rect x='154' y='258' width='34' height='34' rx='12' fill='${ink}'/>
<rect x='36' y='20' width='178' height='246' rx='34' fill='${body}' stroke='${ink}' stroke-width='8'/>
<rect x='56' y='40' width='138' height='64' rx='14' fill='${screen}' stroke='${ink}' stroke-width='6'/>
<text x='125' y='88' font-family='BHS' font-size='${screenText.length <= 5 ? 44 : screenText.length <= 7 ? 34 : 28}' text-anchor='middle' fill='#7CFF9B'>${esc(screenText)}</text>
<circle cx='96' cy='150' r='12' fill='${ink}'/><circle cx='154' cy='150' r='12' fill='${ink}'/><circle cx='100' cy='146' r='4' fill='#fff'/><circle cx='158' cy='146' r='4' fill='#fff'/>
<ellipse cx='72' cy='176' rx='16' ry='10' fill='${cheek}'/><ellipse cx='178' cy='176' rx='16' ry='10' fill='${cheek}'/>
<path d='M104 182 Q125 206 146 182' stroke='${ink}' stroke-width='8' fill='none' stroke-linecap='round'/>
<g fill='${ink}' opacity='.9'>${[0,1,2].map(i => `<rect x='${66+i*38}' y='222' width='28' height='18' rx='5'/>`).join('')}</g></svg>`;
}
const BILLS = "<svg width='260' height='200' viewBox='0 0 260 200'><g transform='translate(8,20)'><rect x='0' y='60' width='210' height='100' rx='10' fill='#2E8B57' stroke='#14532D' stroke-width='5'/><rect x='14' y='38' width='210' height='100' rx='10' fill='#3FA96B' stroke='#14532D' stroke-width='5'/><rect x='28' y='16' width='210' height='100' rx='10' fill='#7BD08F' stroke='#14532D' stroke-width='5'/><circle cx='133' cy='66' r='26' fill='#3FA96B' stroke='#14532D' stroke-width='4'/><text x='133' y='78' font-family='BHS' font-size='34' text-anchor='middle' fill='#14532D'>₩</text><rect x='96' y='8' width='30' height='112' fill='#FFD23F' opacity='.95'/></g></svg>";
const ARROW = c => `<svg width='170' height='90' viewBox='0 0 170 90'><path d='M150 60 C110 90 50 80 22 40' stroke='${c}' stroke-width='12' fill='none' stroke-linecap='round'/><path d='M14 62 L18 28 L52 36' stroke='${c}' stroke-width='12' fill='none' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
const STAR = (c, t) => `<svg width='170' height='170' viewBox='0 0 190 190'><polygon points='95,4 117,33 152,22 154,59 189,72 166,101 184,134 148,142 139,178 104,166 78,190 62,158 26,164 32,128 2,106 28,82 20,46 56,48' fill='${c}' stroke='#7A0E0E' stroke-width='5'/><text x='95' y='88' font-family='JUA' font-size='42' text-anchor='middle' fill='#fff'>${esc(t[0])}</text><text x='95' y='132' font-family='JUA' font-size='42' text-anchor='middle' fill='#fff'>${esc(t[1])}</text></svg>`;
const THEME = {
  A: { body:'#FFD23F', cheek:'#FF8A80', screen:'#1F3B2D', star:'#E53935' },
  B: { body:'#7FB2FF', cheek:'#FFB4B4', screen:'#0B2A66', star:'#FF6B35' },
};

let D, EL = {}, ROWS = [];
const numOf = v => parseInt(v.replace(/[^\d]/g, ''), 10);
const unitOf = v => v.replace(/^[\d,\s]+/, ''); // "600만 원" → "만 원"
const answerText = () => D.rows.find(r => r.core).value;

window.renderCard = async function (data) {
  D = data;
  const H = data.ratio === '4x5' ? 1350 : 1920;
  const root = document.getElementById('root');
  root.className = `${data.theme} h${H}`;
  const th = THEME[data.theme];
  const core = data.rows.find(r => r.core);
  const coreShort = core.value.replace(/\s*원$/, '');
  const rowsHtml = data.rows.map((r, i) => {
    const hh = r.core ? 'var(--hc)' : 'var(--hr)';
    const fs = r.core ? 68 : 50;
    const bg = r.core ? 'var(--core)' : (i % 2 === 0 ? 'var(--row0)' : 'var(--row1)');
    const vlen = (r.value || '').replace(/\s/g,'').length;
    const vfs = vlen >= 8 ? fs - 20 : vlen >= 7 ? fs - 12 : fs - 4;
    return `<div class="row" data-i="${i}" style="height:${hh};background:${bg};font-size:${fs}px;color:${r.core ? 'var(--ink)' : 'var(--ff)'}">
      <div class="c1">${esc(r.years)}${esc(data.unit || '')}</div><div class="c2">${esc(r.formula)}</div>
      <div class="c3" style="color:${r.core ? 'var(--corev)' : 'var(--fv)'};font-size:${vfs}px">${esc(r.value)}</div></div>`;
  }).join('');
  const hd = data.table_header || ['', '', ''];
  const coreIdx = data.rows.findIndex(r => r.core);
  root.innerHTML = `
  <div class="bgd" style="left:-120px;top:${H === 1920 ? 520 : 400}px;width:380px;height:380px"></div>
  <div class="bgd" style="right:-140px;top:${H === 1920 ? 1000 : 760}px;width:420px;height:420px"></div>
  <div id="g_hdr">
    <div class="abs" id="star" style="left:34px;top:var(--star);transform:rotate(-12deg)">${STAR(th.star, data.sticker || ['', ''])}</div>
    <div class="abs sub">${esc(data.sub || '')}</div>
    <div class="abs title">${rich(data.title, 'span', 'a')}</div>
  </div>
  <div id="g_mas">
    <div class="abs" style="left:36px;top:var(--mas)">${mascot(th.body, th.cheek, th.screen, coreShort.replace(/\s/g, ''))
      .replace("width='250' height='300'", `width='${Math.floor(parseInt(H === 1920 ? 280 : 210) * 240 / 280)}' height='${H === 1920 ? 280 : 210}'`)}</div>
    ${data.photo && data.photoUrl ? `<div class="abs photo" style="top:calc(var(--bub) - 14px);background-image:url('${data.photoUrl}')"></div>` : ''}
    <div class="abs bubble">${rich(data.bubble, 'b')}</div>
  </div>
  <div class="abs card" id="g_card"><div class="hd" id="hd"><div style="width:150px;padding-left:22px">${esc(hd[0])}</div><div style="flex:1;text-align:center">${esc(hd[1])}</div><div style="width:320px;text-align:right;padding-right:22px">${esc(hd[2])}</div></div>${rowsHtml}</div>
  <div class="abs" id="bills" style="right:16px;top:var(--bills)">${BILLS}</div>
  <div class="abs" id="arrow" style="right:20px;top:var(--arr);transform:rotate(-8deg)">${ARROW('#E53935')}</div>
  <div class="abs here" id="here">${esc(data.here_label || '')}</div>
  <div class="abs tip" id="tip">${rich(data.tip, 'b')}</div>
  <div class="abs cta" id="cta"><span id="ctatext"></span></div>
  <div class="abs stamp" id="stamp">${esc(data.stamp || '')}</div>
  <div class="abs src" id="src">${esc(data.source)}<br><span class="warn">주의</span> ${esc(data.warning)}</div>`;
  ROWS = [...root.querySelectorAll('.row')];
  for (const id of ['g_hdr','g_mas','g_card','bills','arrow','here','tip','cta','stamp','src','hd']) EL[id] = document.getElementById(id);
  EL.ctatext = document.getElementById('ctatext');
  EL.coreIdx = coreIdx;
  setCta(1);
  // 여기/화살표: 라벨은 강조 행 오른쪽 위(글자 32px+), 화살표는 라벨 아래에서 왼쪽으로 강조 행을 가리킴(글자와 비겹침)
  const rootRect = root.getBoundingClientRect();
  const coreRow = ROWS[EL.coreIdx] || ROWS[ROWS.length - 1];
  const coreRect = coreRow ? coreRow.getBoundingClientRect() : null;
  const coreMid = coreRect ? (coreRect.top - rootRect.top + coreRect.height / 2) : 900;
  const hereText = (data.here_label || '').trim();
  const isLong = hereText.length > 7;
  const fsHere = 34;
  const lineH = Math.round(fsHere * 1.18);
  const labelH = (isLong ? 2 : 1) * lineH;
  const hereTop = Math.round(coreMid - labelH - 52);
  const arrowTop = Math.round(coreMid - 36);
  if (EL.here) {
    EL.here.innerHTML = isLong ? esc(hereText).replace(/\s*(여기!?|여기!|여기)\s*$/, '<br>$1') : esc(hereText);
    EL.here.style.top = hereTop + 'px';
    EL.here.style.left = '800px';
    EL.here.style.right = 'auto';
    EL.here.style.width = '240px';
    EL.here.style.fontSize = fsHere + 'px';
    EL.here.style.lineHeight = '1.18';
    EL.here.style.whiteSpace = 'normal';
    EL.here.style.textAlign = 'left';
    EL.here.style.transform = 'rotate(-3deg)';
  }
  if (EL.arrow) { EL.arrow.style.top = arrowTop + 'px'; EL.arrow.style.left = '790px'; EL.arrow.style.right = 'auto'; EL.arrow.style.transform = 'rotate(10deg)'; }
  // 폰트 완전 로드 대기 (스크린샷 전 필수)
  await Promise.all(['BHS','JUA','DOH'].map(f => document.fonts.load(`40px ${f}`, '가나다0123456789₩')));
  await Promise.all([400, 700, 900].map(w => document.fonts.load(`${w} 25px "Noto Sans KR"`, '가나다 abc 123')));
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.decode?.().catch(() => {})));
  return { H };
};

function setCta(prog) { // prog 0..1 : 카운트업
  const core = D.rows.find(r => r.core);
  const n = numOf(core.value), u = unitOf(core.value);
  const shown = prog >= 1 ? core.value : `${Math.round(n * prog).toLocaleString('en-US')}${u}`;
  EL.ctatext.textContent = D.cta.replace('{answer}', shown);
}

// ---- 모션 타임라인 (초) ----
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeBack = x => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const seg = (t, a, d) => clamp((t - a) / d);

function compute(t) {
  const T = D.video?.seconds || 14;
  const k = T / 14; // 길이 비례
  t = t / k;
  const n = D.rows.length, ci = EL.coreIdx;
  const rowStart = i => 2.2 + i * 1.4;
  const p = {
    hdr: seg(t, 0, .7), mas: seg(t, .7, .7), card: seg(t, 1.4, .6), src: seg(t, 1.4, .8),
    rows: D.rows.map((_, i) => seg(t, rowStart(i), .5)),
    // 활성(하이라이트 링): 켜진 뒤 1.4초 동안, core 는 이후에도 유지
    act: D.rows.map((_, i) => {
      const s = rowStart(i); const on = seg(t, s, .25);
      const off = i === ci ? 1 : 1 - seg(t, s + 1.2, .3);
      return +(on * off).toFixed(3);
    }),
    here: seg(t, rowStart(ci) + .3, .5),
    bills: seg(t, rowStart(n - 1) + .4, .6),
    tip: seg(t, rowStart(n - 1) + 1.4, .6),
    cta: seg(t, 9.0, .5),
    count: seg(t, 9.6, 2.2),
    stamp: seg(t, 11.9, .5),
  };
  for (const k2 of Object.keys(p)) {
    if (typeof p[k2] === 'number') p[k2] = +p[k2].toFixed(3);
    else if (Array.isArray(p[k2])) p[k2] = p[k2].map(v => +(+v).toFixed(3));
  }
  return p;
}
function apply(p) {
  const fade = (el, v, dx = 0, dy = 0) => { el.style.opacity = v; el.style.translate = `${(1 - v) * dx}px ${(1 - v) * dy}px`; };
  fade(EL.g_hdr, easeOut(p.hdr), 0, -40);
  fade(EL.g_mas, easeOut(p.mas), -120, 0);
  fade(EL.g_card, easeOut(p.card), 0, 40);
  EL.src.style.opacity = easeOut(p.src);
  ROWS.forEach((r, i) => {
    const v = easeOut(p.rows[i]);
    r.style.opacity = .28 + .72 * v;
    r.style.translate = `${(1 - v) * -60}px 0`;
    r.style.filter = `saturate(${.3 + .7 * v})`;
    const a = p.act[i], core = i === EL.coreIdx;
    r.style.boxShadow = a > 0 ? `0 0 0 ${Math.round(8 * a)}px ${core ? 'var(--corev)' : 'var(--acc)'}` : 'none';
    r.style.scale = `${1 + (core ? .035 : .02) * a}`;
    r.style.zIndex = a > 0 ? 2 : 0;
  });
  EL.here.style.opacity = easeOut(p.here); EL.arrow.style.opacity = easeOut(p.here);
  EL.bills.style.opacity = easeOut(p.bills); EL.bills.style.translate = `0 ${(1 - easeOut(p.bills)) * 40}px`;
  EL.tip.style.opacity = easeOut(p.tip); EL.tip.style.translate = `0 ${(1 - easeOut(p.tip)) * 30}px`;
  EL.cta.style.opacity = easeOut(p.cta); EL.cta.style.translate = `0 ${(1 - easeOut(p.cta)) * 50}px`;
  setCta(p.cta < 1 ? 0 : easeOut(p.count));
  const s = easeBack(p.stamp);
  EL.stamp.style.opacity = p.stamp > 0 ? Math.min(1, p.stamp * 3) : 0;
  EL.stamp.style.scale = `${3 - 2 * s}`;
}
window.stateKey = t => JSON.stringify(compute(t));
window.setTime = t => { apply(compute(t)); return window.stateKey(t); };
