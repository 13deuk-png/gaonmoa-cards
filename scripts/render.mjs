// 사용: node scripts/render.mjs [--only <topic>] [--video] [--no-static]
// data/*.json × themes × ratios → out/*.png (2x, 1x lanczos) · 모션 → out/*.mp4
import { chromium } from 'playwright';
import fs from 'fs'; import path from 'path'; import { pathToFileURL, fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const doVideo = !args.includes('--no-video');
const doStatic = !args.includes('--no-static');
const FPS = 30;
const TEMPLATE = pathToFileURL(path.join(ROOT, 'templates', 'card.html')).href;
const SIZES = { '9x16': 1920, '4x5': 1350 };

const ff = (a) => { const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.error || r.status !== 0) throw new Error('ffmpeg 실패: ' + a.join(' ')); };

const topics = fs.readdirSync(path.join(ROOT, 'data')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'))).filter(d => !only || d.topic === only);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined, args: ['--font-render-hinting=none', '--disable-lcd-text'] });

async function openPage(d, theme, ratio, scale) {
  const H = SIZES[ratio];
  const ctx = await browser.newContext({ viewport: { width: 1080, height: H }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.goto(TEMPLATE);
  // 절대 경로 @font-face 주입: file:// 상대경로 해석 실패/폰트 로드 누락 방지
  const fontFace = (family, file, extra='') => `@font-face{font-family:${family};src:url('${pathToFileURL(path.join(ROOT,'fonts',file)).href}') format('truetype');${extra}}`;
  await page.addStyleTag({ content: [
    fontFace('BHS', 'BlackHanSans-Regular.ttf'),
    fontFace('JUA', 'Jua-Regular.ttf'),
    fontFace('DOH', 'DoHyeon-Regular.ttf'),
    fontFace("'Noto Sans KR'", 'NotoSansKR.ttf', 'font-weight:100 900;'),
  ].join('\n') });
  await page.evaluate(() => document.fonts.ready);
  const data = { ...d, theme, ratio, photoUrl: d.photo ? pathToFileURL(path.join(ROOT, d.photo)).href : null };
  await page.evaluate(x => window.renderCard(x), data);
  const fontStatus = await page.evaluate(() => ({status: document.fonts.status, count: document.fonts.size}));
  console.log('fonts', fontStatus);
  return { page, ctx, H };
}

async function layoutCheck(page, ctxMeta) {
  const issues = await page.evaluate(({ topic, theme, ratio, H, pad }) => {
    const root = document.getElementById('root').getBoundingClientRect();
    const issues = [];
    const q = (s) => document.querySelector(s);
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left:r.left-root.left, top:r.top-root.top, right:r.right-root.left, bottom:r.bottom-root.top, w:r.width, h:r.height };
    };
    const inside = (name, r) => {
      if (!r || r.w === 0 || r.h === 0) return;
      if (r.left < pad || r.top < pad || r.right > 1080 - pad || r.bottom > H - pad) {
        issues.push(`${topic} ${theme} ${ratio}: ${name} margin/outside l=${r.left.toFixed(1)} t=${r.top.toFixed(1)} r=${r.right.toFixed(1)} b=${r.bottom.toFixed(1)} canvas=1080x${H} pad=${pad}`);
      }
    };
    inside('here', rect(q('#here')));
    inside('arrow', rect(q('#arrow')));
    inside('src', rect(q('#src')));
    inside('bubble', rect(q('.bubble')));
    [...document.querySelectorAll('.c3')].forEach((el, i) => inside(`c3[${i}](${(el.textContent||'').trim()})`, rect(el)));
    const overlap = (a,b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const here = rect(q('#here'));
    const arrow = rect(q('#arrow'));
    if (overlap(here, arrow)) issues.push(`${topic} ${theme} ${ratio}: label overlaps arrow here=${JSON.stringify(here)} arrow=${JSON.stringify(arrow)}`);
    [...document.querySelectorAll('.c3')].forEach((el, i) => {
      const r = rect(el);
      if (overlap(here, r)) issues.push(`${topic} ${theme} ${ratio}: label overlaps c3[${i}](${(el.textContent||'').trim()}) here=${JSON.stringify(here)} c3=${JSON.stringify(r)}`);
    });
    return issues;
  }, ctxMeta);
  if (issues.length) throw new Error('Layout check failed:\n' + issues.join('\n'));
  console.log('layout ok', ctxMeta.topic, ctxMeta.theme, ctxMeta.ratio);
}

for (const d of topics) {
  if (doStatic) for (const theme of d.themes || ['A', 'B']) for (const ratio of d.ratios || ['9x16', '4x5']) {
    const { page, ctx, H } = await openPage(d, theme, ratio, 2);
    await layoutCheck(page, { topic: d.topic, theme, ratio, H, pad: 24 });
    const base = `${d.topic}_${theme}_${ratio}`;
    const big = path.join(OUT, `${base}_2160x${H * 2}.png`);
    await page.screenshot({ path: big, clip: { x: 0, y: 0, width: 1080, height: H } });
    ff(['-i', big, '-vf', 'scale=1080:-1:flags=lanczos+accurate_rnd+full_chroma_int', path.join(OUT, `${base}_1080x${H}.png`)]);
    await ctx.close(); console.log('PNG', base);
  }
  if (doVideo) for (const theme of d.video?.themes || ['A']) {
    const secs = d.video?.seconds || 14, N = secs * FPS;
    const { page, ctx } = await openPage(d, theme, '9x16', 2);
    const frames = fs.mkdtempSync(path.join(ROOT, 'out', 'frames_'));
    const cache = new Map(); let rendered = 0;
    for (let f = 0; f < N; f++) {
      const key = await page.evaluate(t => window.setTime(t), f / FPS);
      const file = path.join(frames, `f${String(f).padStart(5, '0')}.png`);
      if (cache.has(key)) fs.copyFileSync(cache.get(key), file);
      else { await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1080, height: 1920 } }); cache.set(key, file); rendered++; }
    }
    console.log(`motion ${d.topic}_${theme}: ${N}프레임 중 고유 ${rendered}장 렌더`);
    await ctx.close();
    const base = path.join(OUT, `${d.topic}_${theme}_9x16_motion`);
    // 무손실 중간본: 2160x3840 프레임을 lanczos 로 1080x1920 으로 줄여 FFV1 저장
    ff(['-framerate', String(FPS), '-i', path.join(frames, 'f%05d.png'), '-vf', 'scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv444p', '-c:v', 'ffv1', '-level', '3', base + '_lossless.mkv']);
    const x264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', '-r', String(FPS)];
    ff(['-i', base + '_lossless.mkv', ...x264, '-an', base + '_silent_noaudio.mp4']);
    ff(['-i', base + '_lossless.mkv', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', ...x264, '-c:a', 'aac', '-b:a', '128k', base + '_silent_track.mp4']);
    fs.rmSync(base + '_lossless.mkv'); fs.rmSync(frames, { recursive: true, force: true });
    console.log('MP4', path.basename(base));
  }
}
await browser.close();
