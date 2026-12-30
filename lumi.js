// 露米 Lumi：點牠，牠用一兩句話說明目前的畫面。內容依畫面上的資料產生，不會傳出任何東西。
// 開關：網址加 ?lumi=1 打開、?lumi=0 關閉（只影響這支手機）。
import { Stage, Pet } from './lumi-pet.js';
const $ = s => document.querySelector(s), tx = s => ($(s)?.innerText || '').trim(), num = s => { const m = tx(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; }, nt = n => 'NT$\u00a0' + Math.round(n).toLocaleString();
const island = !!$('#sheet') && !!$('#tags'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 每個網站：站在哪裡、說什麼 ---------- */
const paycalm = {
  size: 104,
  spot() { const nav = $('.bottom-nav'), r = nav && nav.getBoundingClientRect(), b = r && r.height && r.top < innerHeight && r.top > innerHeight / 2 ? r.top : innerHeight; return { x: innerWidth - 50, y: b - 50, side: 'r' }; },
  say() {
    const v = $('main > section.on')?.dataset.view || 'home';
    if (v === 'check') {
      if (!$('#ckResult')?.offsetParent) { const i = num('#incTotal'), e = num('#expTotal'); return $('#expTotal')?.offsetParent && i ? (e ? `目前收入 ${nt(i)}，支出 ${nt(e)}，${i >= e ? `還有 ${nt(i - e)}` : `多花了 ${nt(e - i)}`}。先不用很準，大概就好。` : '接下來勾支出。不用翻帳單，想到什麼勾什麼，大概的數字就夠了。') : '先勾你有的收入，填大概的數字就好。填的東西只會留在你的手機裡。'; }
      const a = num('#ckResult #vsOutN'), i = num('#incTotal'); return `${$('#ckResult h3, #ckResult h2')?.innerText.trim() || '結果出來了'}。${a ? `這個月花了 ${nt(a)}。` : ''}往下看建議，挑一項最容易少花的開始就好，不用一次全改。`;
    }
    if (v === 'allocator') { const n = num('#valNeeds'), w = num('#valWants'), s = num('#valInvest'), d = num('#dayWants'); return s ? `薪水進來先轉走 ${nt(s)} 存起來。必要支出留 ${nt(n)}，剩下 ${nt(w)} 可以開心花，一天大約 ${nt(d)}。` : '填上每個月拿到的薪水，我幫你看怎麼分。'; }
    if (v === 'tools') return tx('#nextGoal').split(/\n/)[0] || '挑一個想存的目標，看每個月要放多少進去。';
    if (v === 'compound') { const p = num('#kpiPrincipal'), g = num('#kpiGain'); return p ? `你自己存進去 ${nt(p)}，按這個假設會多出 ${nt(g)}。這是試算，不是保證，實際報酬會有高有低。` : '調整金額和年數，看看時間帶來的差別。'; }
    if (v === 'learn') return '這裡把前面的數字排成一份發薪日計畫。照順序做：先存，再留必要支出，剩下的才花。';
    return '嗨，我是露米。從第 1 步開始，勾一勾收入和支出，就知道下個月可以存多少。';
  },
  watch() { let last = ''; addEventListener('hashchange', () => { hide(); }); setInterval(() => { const t = $('#toast.show')?.innerText || ''; if (t && t !== last && !document.hidden) pet.feel('happy', 1.1); last = t; }, 700); }
};
const quiz = {
  size: 104,
  spot() { const sh = $('#sheet'), on = document.body.classList.contains('open') && !document.body.classList.contains('intro'); if (!on) return null; const wide = innerWidth >= 900, h = sh.offsetHeight; return wide ? { x: innerWidth - 16 - 430 - 58, y: innerHeight - 74, side: 'none' } : { x: 58, y: innerHeight - h - 36, side: 'none', down: 1 }; },
  say() {
    const q = tx('#body .q'), done = $('#body .v.y, #body .v.n'), e = tx('#body .e');
    if (done) { const c = x => x?.innerText.split(/\n/).slice(1).join('').replace(/（[^）]*）/g, '').trim() || '', no = c($('#body .a.no')), ok = c($('#body .a.ok')), more = e ? '先記住這兩個差在哪，再看下面的解析。' : '這題還沒有整理好的解析，先記住這兩個差在哪。';
      return done.classList.contains('y') ? '答對了，你有記住。' + (e ? '花十秒看一下解析，會記得更牢。' : '') : no && ok && no.length + ok.length < 60 ? `沒關係。你選「${no}」，正確是「${ok}」。${more}` : '沒關係，先看清楚正確答案，這題之後會再回來找你。'; }
    if (q) { const neg = q.match(/最不[^，。？、\s（]{0,4}|何者錯誤|何者有誤|何者不[^，。？、\s（]{0,4}|不包括|不屬於|錯誤的是|除了/); return neg ? `小心，這題問的是「${neg[0]}」，要找最不符合的那一個。先把確定符合的選項刪掉。` : /何者正確|何者為是/.test(q) ? '一個一個選項看，找出句子裡最關鍵的那個詞。有一個地方不對，就可以刪掉。' : '先遮住選項，想想自己會怎麼回答，再打開來對。沒把握就先刪兩個。'; }
    if ($('#sheet').innerText.includes('一次只練一科')) return '挑一科就好，今天先練最不熟的那一科。';
    return '慢慢看，我在這裡陪你。';
  },
  watch() { let was = ''; new MutationObserver(() => { const v = $('#body .v.y, #body .v.n'), k = v ? v.className + tx('#body .q') + tx('#body .a') : ''; if (k && k !== was) { pet.feel(v.classList.contains('y') ? 'happy' : 'sad', 2); wake = now() + 3; } was = k; hide(); }).observe($('#body'), { childList: true }); }
};
const site = island ? quiz : paycalm;

/* ---------- 外觀 ---------- */
const css = document.createElement('style'); css.textContent = `
#lumi{position:fixed;left:0;top:0;z-index:${island ? 6 : 90};padding:0;border:0;background:none;cursor:pointer;opacity:0;transition:opacity .3s;touch-action:manipulation;pointer-events:none;-webkit-tap-highlight-color:transparent}
#lumi.on{opacity:1}#lumi canvas{display:block;pointer-events:none}#lumi::after{content:"";position:absolute;inset:16% 16% 8%;border-radius:50%;pointer-events:none}#lumi.on::after{pointer-events:auto}#lumi:focus-visible{outline:0}#lumi:focus-visible::after{outline:3px solid #e4622f}
#lumiSay{position:fixed;z-index:${island ? 7 : 91};width:max-content;max-width:min(300px,calc(100vw - 28px));padding:13px 17px;border-radius:20px;background:#17332d;color:#fff;font:500 16px/1.6 "Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif;box-shadow:0 8px 26px #0b2f3640;white-space:pre-line;opacity:0;visibility:hidden;transform:translateY(8px) scale(.97);transition:.22s;max-height:42vh;overflow:auto}
#lumiSay.on{opacity:1;visibility:visible;transform:none}@media print{#lumi,#lumiSay{display:none}}`; document.head.append(css);
const b = document.createElement('button'), cv = document.createElement('canvas'), say = document.createElement('div'), Z = site.size; b.id = 'lumi'; b.type = 'button'; b.setAttribute('aria-label', '露米，點一下說明這個畫面'); say.id = 'lumiSay'; say.setAttribute('role', 'status'); cv.style.width = cv.style.height = Z + 'px'; b.append(cv); document.body.append(b, say);
const now = () => performance.now() / 1000; let wake = now() + 3, pos = null, tuck = 0, scrolled = -9, under = false, ptr = null, open = false, sy = 0;
let stage; try { stage = new Stage(cv, Z); } catch (e) { b.remove(); say.remove(); throw e; } // 裝置不支援 3D 就完全不出現
const pet = stage.add(new Pet('drop')); pet.shadow.visible = !island || innerWidth >= 900;
function hide() { if (!open) return; open = false; say.classList.remove('on'); pet.next = 'idle'; pet.feel('idle'); }
function talk() { const t = site.say(); say.textContent = t; open = true; const r = pos, H = innerHeight, below = r.y < H * .32; say.style.left = say.style.right = say.style.top = say.style.bottom = 'auto'; if (r.x > innerWidth / 2) say.style.right = Math.max(14, innerWidth - r.x - 40) + 'px'; else say.style.left = '14px';
  if (below) { if (r.x < innerWidth / 2) say.style.left = r.x + 44 + 'px'; say.style.maxWidth = `min(300px,${innerWidth - r.x - 58}px)`; say.style[island ? 'bottom' : 'top'] = (island ? H - r.y - 28 : Math.max(10, r.y - 52)) + 'px'; } else say.style.bottom = H - r.y + Z * .42 + 'px'; say.classList.add('on'); pet.next = 'idle'; pet.feel('talk', Math.min(6, 1 + t.length / 14)); sy = scrollY; }
b.onclick = () => { wake = now() + 8; pet.sv = -7; pet.hv = 3.2; pet.burst(12); if (open) hide(); else talk(); };
addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY, t: now() }; wake = Math.max(wake, now() + 2); if (open && !b.contains(e.target) && !say.contains(e.target)) hide(); }, { passive: true });
addEventListener('scroll', () => { scrolled = now(); if (open && Math.abs(scrollY - sy) > 60) hide(); }, { passive: true });

/* 停下來時看看腳下：有按鈕、輸入框或文字就讓到邊邊，只探出半個頭 */
const rg = document.createRange(), mine = e => b.contains(e) || say.contains(e);
function look() { const p = site.spot(); if (!p || p.side !== 'r') return under = false; const L = p.x - 34, R = p.x + 34, T = p.y - 40, B = p.y + 40, seen = new Set();
  for (const y of [T, p.y - 14, p.y + 12, B]) for (const x of [L, p.x, R]) for (const e of document.elementsFromPoint(Math.min(x, innerWidth - 2), y)) { if (mine(e) || seen.has(e)) continue; seen.add(e); if (e.closest('.bottom-nav')) continue; if (e.closest('button,a,input,select,textarea,label,summary')) return under = true; }
  for (const e of seen) for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) { rg.selectNodeContents(c); for (const r of rg.getClientRects()) if (r.right > L && r.left < R && r.bottom > T && r.top < B) return under = true; }
  under = false; }
setInterval(() => { if (!document.hidden && now() - scrolled > .25) look(); }, 500);

/* ---------- 只在需要時畫：平常每秒 20 格，有動作才 60 格 ---------- */
let last = 0, slow = 0, n = 0, gap = calm ? 200 : island ? 66 : 50; window.__lumi = { frames: 0, ms: 0, pet };
function loop(t) { requestAnimationFrame(loop); if (document.hidden) return; const T = now(), p = site.spot(); b.classList.toggle('on', !!p); if (!p) { if (open) hide(); pos = null; return; }
  const busy = T < wake || open && pet.mood === 'talk' || pet.u.uFront.value < 1 || T - scrolled < .5, dt0 = t - last; if (dt0 < (busy ? (island ? 30 : 15) : gap)) return; const dt = Math.min(.06, dt0 / 1000); last = t; const c0 = performance.now();
  tuck += (((T - scrolled < .3 || under) && !open ? 1 : 0) - tuck) * (1 - Math.exp(-dt * 9)); const tx = p.x + tuck * (p.side === 'r' ? 58 : 0), ty = p.y; if (!pos) pos = { x: tx, y: ty + 26 }; const f = 1 - Math.exp(-dt * (p.down ? 14 : 11)); pos.x += (tx - pos.x) * f; pos.y += (ty - pos.y) * f;
  b.style.transform = `translate3d(${(pos.x - Z / 2).toFixed(1)}px,${(pos.y - Z / 2).toFixed(1)}px,0)`;
  const l = ptr && T - ptr.t < 3 ? { x: Math.max(-1, Math.min(1, (ptr.x - pos.x) / 160)), y: Math.max(-1, Math.min(1, (pos.y - ptr.y) / 200)) } : { x: pos.x > innerWidth / 2 ? -.45 : .45, y: island ? -.3 : .1 };
  pet.update(dt, l, .8); stage.begin(); stage.draw(pet, Z / 2, Z / 2, Z); __lumi.frames++; const c = performance.now() - c0; __lumi.ms += c;
  if (busy) { slow += dt0; if (++n === 60) { if (slow / 60 > 34 && stage.dpr > 1) { stage.dpr = Math.max(1, stage.dpr - .5); stage.resize(); gap = 80; } n = slow = 0; } } }
site.watch(); look(); requestAnimationFrame(loop);
