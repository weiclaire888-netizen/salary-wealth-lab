// 露米 Lumi：點牠，牠用一兩句話說明目前的畫面。內容依畫面上的資料產生，不會傳出任何東西。
// 開關：網址加 ?lumi=1 打開、?lumi=2 試玩（驚喜輪流出現）、?lumi=0 關閉（只影響這支手機）。
// 點一下：說明畫面。長按：摸摸，摸到光圈轉滿有驚喜。按住拖動：抱著走。
// 等頁面閒下來才開始，而且一小段一小段做，不讓頁面卡住
const pause = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 30));
await pause(); const { Stage, Lumi, prepare } = await import('./lumi-pet.js?v=11'); await pause();
const mind = window.RH ? await import('./lumi-mind.js?v=1') : null; // 復健海島才有題目記憶
const $ = s => document.querySelector(s), tx = s => ($(s)?.innerText || '').trim(), num = s => { const m = tx(s).replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; }, nt = n => 'NT$\u00a0' + Math.round(n).toLocaleString();
const EN = /\/en(\.html)?$/.test(location.pathname), L2 = (zh, en) => EN ? en : zh; // 看網址，不看 lang：瀏覽器自動翻譯會把 lang 改成中文
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'], stop = t => /[。！？.!?]$/.test(t) ? t : t + L2('。', '.');
const island = !!$('#sheet') && !!$('#tags'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const PK = island ? 'lumi-at-island' : 'lumi-at-pay'; let at = get(PK, {});

/* ---------- 每個網站：站在哪裡、說什麼 ---------- */
const paycalm = {
  size: 104,
  spot() { const nav = $('.bottom-nav'), r = nav && nav.getBoundingClientRect(), b = r && r.height && r.top < innerHeight && r.top > innerHeight / 2 ? r.top : innerHeight; const L = at.s === 'l', y = at.y ? Math.max(130, Math.min(b - 50, at.y * innerHeight)) : b - 50; return { x: L ? 50 : innerWidth - 50, y, side: L ? 'l' : 'r' }; },
  say() {
    const v = $('main > section.on')?.dataset.view || 'home';
    if (v === 'check') {
      if (!$('#ckResult')?.offsetParent) { const i = num('#incTotal'), e = num('#expTotal'); return $('#expTotal')?.offsetParent && i ? (e ? L2(`目前收入 ${nt(i)}，支出 ${nt(e)}，${i >= e ? `還有 ${nt(i - e)}` : `多花了 ${nt(e - i)}`}。先不用很準，大概就好。`, `So far ${nt(i)} in and ${nt(e)} out: ${nt(Math.abs(i - e))} ${i >= e ? 'left' : 'over'}. Rough numbers are fine.`) : L2('接下來勾支出。不用翻帳單，想到什麼勾什麼，大概的數字就夠了。', 'Next, tick your spending. No need to dig out bills. Rough numbers are enough.')) : L2('先勾你有的收入，填大概的數字就好。填的東西只會留在你的手機裡。', 'Tick the income you have and fill in rough amounts. It all stays on your phone.'); }
      const a = num('#ckResult #vsOutN'), i = num('#incTotal'); if (a && !$('#demoBar')?.offsetParent) { const d = new Date(), mk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), h = get('lumi-pay', {}), old = Object.keys(h).filter(x => x < mk).sort().pop(); h[mk] = { o: a, i }; put('lumi-pay', h);
        if (old) { const p = h[old], df = p.o - a, mn = L2(+old.slice(5) + ' 月', MON[+old.slice(5) - 1]); return df > 0 ? L2(`比 ${mn}少花了 ${nt(df)}，照這樣一年可以多留 ${nt(df * 12)}。你有做到。`, `You spent ${nt(df)} less than in ${mn}. Keep it up and that is ${nt(df * 12)} more in a year. You did it.`) : df < 0 ? L2(`比 ${mn}多花了 ${nt(-df)}。先找出是哪一項變多，不用整個重來。`, `You spent ${nt(-df)} more than in ${mn}. Find the one item that grew. No need to start over.`) : L2(`跟 ${mn}花的一樣多，很穩定。想多存的話，挑一項少 500 就好。`, `Same as in ${mn}, nice and steady. To save more, trim 500 from one item.`); } }
      return stop(tx('#ckVerdict') || L2('結果出來了', 'Here is your result')) + (a ? L2(`這個月花了 ${nt(a)}。`, ` You spent ${nt(a)} this month.`) : '') + L2('往下看建議，挑一項最容易少花的開始就好，不用一次全改。', ' Scroll down for advice and start with the easiest item to trim.');
    }
    if (v === 'allocator') { const n = num('#valNeeds'), w = num('#valWants'), s = num('#valInvest'), d = num('#dayNeeds'), nm = x => tx(x).replace(/\s*\([\d.]+%\)$/, ''); return s ? L2(`薪水進來先轉走 ${nt(s)} 存起來。「${nm('#nameNeeds')}」最多 ${nt(n)}，一天大約 ${nt(d)}；「${nm('#nameWants')}」留 ${nt(w)}。`, `On payday, move ${nt(s)} to savings first. ${nm('#nameNeeds')}: up to ${nt(n)}, about ${nt(d)} a day. ${nm('#nameWants')}: ${nt(w)}.`) : n ? L2('這個分法沒有留錢給儲蓄。先從固定支出或收入下手，再回來調。', 'This split leaves nothing to save. Work on fixed costs or income first, then come back.') : L2('填上每個月拿到的薪水，我幫你看怎麼分。', 'Fill in your monthly pay and I will help you split it.'); }
    if (v === 'tools') return tx('#nextGoal').split(/\n/)[0] || L2('挑一個想存的目標，看每個月要放多少進去。', 'Pick a goal and see how much to set aside each month.');
    if (v === 'compound') { const p = num('#kpiPrincipal'), g = num('#kpiGain'); return p ? L2(`你自己存進去 ${nt(p)}，按這個假設會多出 ${nt(g)}。這是試算，不是保證，實際報酬會有高有低。`, `You put in ${nt(p)}, and this assumption adds ${nt(g)}. It is an estimate, not a promise. Real returns go up and down.`) : L2('調整金額和年數，看看時間帶來的差別。', 'Change the amount and years to see what time does.'); }
    if (v === 'learn') return L2('這裡把前面的數字排成一份發薪日計畫。照順序做：先存，再留必要支出，剩下的才花。', 'Your numbers become a payday plan here. In order: save first, keep money for needs, then spend the rest.');
    return L2('嗨，我是露米。從第 1 步開始，勾一勾收入和支出，就知道下個月可以存多少。', 'Hi, I am Lumi. Start with step 1: tick your income and spending to see what you can save next month.');
  },
  watch() { let last = ''; addEventListener('hashchange', () => { hide(); }); setInterval(() => { const t = $('#toast.show')?.innerText || ''; if (t && t !== last && !document.hidden) pet.feel('happy', 1.1); last = t; }, 700); }
};
const quiz = {
  size: 104,
  spot() { const sh = $('#sheet'), on = document.body.classList.contains('open') && !document.body.classList.contains('intro'); if (!on) return null; const wide = innerWidth >= 900, h = sh.offsetHeight; return wide ? { x: innerWidth - 16 - 430 - 58, y: innerHeight - 74, side: 'none' } : { x: Math.max(52, Math.min(innerHeight - h - 80 < 64 ? innerWidth - 214 : innerWidth - 52, (at.x || 0) * innerWidth || 58)), y: innerHeight - h - 36, side: 'none', down: 1 }; },
  say() {
    const q = tx('#body .q'), done = $('#body .v.y, #body .v.n'), e = tx('#body .e');
    if (done && mind) return mind.after(this.done(done, e)); if (done) return this.done(done, e);
    if (q) { const b = this.hint(q); return mind ? mind.before(b) : b; }
    if ($('#sheet').innerText.includes('一次只練一科') || $('#sheet').innerText.includes('成績與錯題')) return mind?.overview() || '挑一科就好，今天先練最不熟的那一科。';
    return '慢慢看，我在這裡陪你。';
  },
  done(done, e) { const c = x => x?.innerText.split(/\n/).slice(1).join('').replace(/（[^）]*）/g, '').trim() || '', no = c($('#body .a.no')), ok = c($('#body .a.ok')), more = e ? '先記住這兩個差在哪，再看下面的解析。' : '這題還沒有整理好的解析，先記住這兩個差在哪。';
      return done.classList.contains('y') ? '答對了，你有記住。' + (e ? '花十秒看一下解析，會記得更牢。' : '') : no && ok && no.length + ok.length < 60 ? `沒關係。你選「${no}」，正確是「${ok}」。${more}` : '沒關係，先看清楚正確答案，這題之後會再回來找你。'; },
  hint(q) { const neg = q.match(/最不[^，。？、\s（]{0,4}|何者錯誤|何者有誤|何者不[^，。？、\s（]{0,4}|不包括|不屬於|錯誤的是|除了/); return neg ? `小心，這題問的是「${neg[0]}」，要找最不符合的那一個。先把確定符合的選項刪掉。` : /何者正確|何者為是/.test(q) ? '一個一個選項看，找出句子裡最關鍵的那個詞。有一個地方不對，就可以刪掉。' : '先遮住選項，想想自己會怎麼回答，再打開來對。沒把握就先刪兩個。'; },
  watch() { let was = ''; new MutationObserver(() => { const v = $('#body .v.y, #body .v.n'), k = v ? v.className + tx('#body .q') + tx('#body .a') : ''; if (k && k !== was) { pet.feel(v.classList.contains('y') ? 'happy' : 'sad', 2); wake = now() + 3; } was = k; hide(); if (mind) { if (v?.classList.contains('n')) mind.chose($('#body .a.no')?.innerText.split(/\n/).slice(1).join('').replace(/（[^）]*）/g, '').trim()); if (!v && $('#sheet').innerText.includes('一次只練一科') && !g) setTimeout(() => { if (open || g || !pos || !$('#sheet').innerText.includes('一次只練一科')) return; const o = mind.overview(); if (o && mind.firstToday()) { put('lumi-hint', 1); talk(o); } }, 1100); } }).observe($('#body'), { childList: true }); }
};
const site = island ? quiz : paycalm;

/* ---------- 外觀 ---------- */
const css = document.createElement('style'); css.textContent = `
#lumi{position:fixed;left:0;top:0;z-index:${island ? 6 : 90};padding:0;border:0;background:none;cursor:pointer;opacity:0;transition:opacity .3s;touch-action:none;pointer-events:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#lumi.on{opacity:1}#lumi canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block;max-width:none;pointer-events:none}#lumi span{position:absolute;inset:-7px;border-radius:50%;opacity:0;transition:opacity .2s;background:conic-gradient(#f0a500,#ffd84d calc(var(--p,0)*1%),#17332d1f 0);-webkit-mask:radial-gradient(closest-side,#0000 calc(100% - 8px),#000 calc(100% - 7px));mask:radial-gradient(closest-side,#0000 calc(100% - 8px),#000 calc(100% - 7px));pointer-events:none}#lumi::after{content:"";position:absolute;inset:16% 16% 8%;border-radius:50%;pointer-events:none}#lumi.on::after{pointer-events:auto}#lumi:focus-visible{outline:0}#lumi:focus-visible::after{outline:3px solid #e4622f}
#lumiSay{position:fixed;z-index:${island ? 7 : 91};width:max-content;max-width:min(300px,calc(100vw - 28px));padding:13px 17px;border-radius:20px;background:#17332d;color:#fff;font:500 16px/1.6 "Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif;box-shadow:0 8px 26px #0b2f3640;white-space:pre-line;opacity:0;visibility:hidden;transform:translateY(8px) scale(.97);transition:.22s;max-height:42vh;overflow:auto}
#lumiSay.on{opacity:1;visibility:visible;transform:none}#lumiSay b{display:block;font-size:18px;font-weight:700}#lumiSay .bk{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:11px 0 1px;text-align:center;font-size:13px;line-height:1.3}#lumiSay .bk i{display:grid;place-items:center;width:42px;height:42px;margin:0 auto 3px;border-radius:14px;background:#ffffff1c;font-style:normal;font-size:18px;font-weight:700;color:#ffffff80}#lumiSay .bk .lmg i{background:#ffd9c9;color:#8a3350}#lumiSay .bk .lmg.nw i{animation:lmp .6s cubic-bezier(.2,1.8,.4,1)}@keyframes lmp{0%{transform:scale(.2)}}#lumiSay .bk svg{width:26px;height:26px}#lumiSay button{display:block;min-height:44px;margin:4px 0 -8px;padding:0;border:0;background:none;color:#ffcdb8;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:4px;cursor:pointer}#lumiSay button.lmgo{width:100%;margin:10px 0 2px;padding:0 14px;border-radius:13px;background:#ffd98a;color:#17332d;text-decoration:none}
@media(prefers-reduced-motion:reduce){#lumiSay .bk i{animation:none!important}}@media print{#lumi,#lumiSay{display:none}}`; document.head.append(css);
const b = document.createElement('button'), cv = document.createElement('canvas'), say = document.createElement('div'), Z = site.size; b.id = 'lumi'; b.translate = say.translate = false; b.type = 'button'; b.setAttribute('aria-label', L2('露米，點一下說明這個畫面', 'Lumi. Tap for help with this page')); say.id = 'lumiSay'; say.setAttribute('role', 'status'); b.style.width = b.style.height = Z + 'px'; const ring = document.createElement('span'); b.append(ring, cv); cv.style.display = 'none'; document.body.append(b, say);
const now = () => performance.now() / 1000; let wake = now() + 3, pos = null, tuck = 0, scrolled = -9, under = false, ptr = null, open = false, sy = 0;
let stage; try { stage = new Stage(cv, Z); } catch (e) { b.remove(); say.remove(); throw e; } // 裝置不支援 3D 就完全不出現
await pause(); stage.light(); await pause(); await prepare(pause);
const pet = stage.add(new Lumi()); pet.shadow.visible = !island || innerWidth >= 900;
const fit = k => { stage.zoom(k); cv.style.width = cv.style.height = Z * k + 'px'; }; fit(1);
function hide() { if (!open) return; open = false; say.classList.remove('on'); pet.next = 'idle'; pet.feel('idle'); }
function show(t, el, face = 'talk') { say.textContent = ''; if (el) say.append(el); else say.textContent = t; open = true; const r = pos, H = innerHeight, below = r.y < H * .32, right = r.x > innerWidth / 2; for (const k of ['left', 'right', 'top', 'bottom', 'maxWidth']) say.style[k] = '';
  if (island && r.y < 215) { say.style[right ? 'right' : 'left'] = '14px'; say.style.top = r.y + 44 + 'px'; } // 題目很長、上面放不下：說話框改到下面
  else if (below) { say.style[right ? 'right' : 'left'] = (right ? innerWidth - r.x : r.x) + 44 + 'px'; say.style.maxWidth = `min(300px,${(right ? r.x : innerWidth - r.x) - 58}px)`; say.style[island ? 'bottom' : 'top'] = (island ? H - r.y - 28 : Math.max(10, r.y - 52)) + 'px'; }
  else { say.style[right ? 'right' : 'left'] = Math.max(14, (right ? innerWidth - r.x : r.x) - 40) + 'px'; say.style.bottom = H - r.y + Z * (pet.fx === 'rain' ? .95 : .42) + 'px'; }
  say.classList.add('on'); if (face) { pet.next = 'idle'; pet.feel(face, Math.min(6, 1 + t.length / 14)); } sy = scrollY; }

/* ---------- 驚喜圖鑑 ---------- */
const sv = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, FX = {
  star: [L2('變身', 'Golden glow'), L2('你摸到我發出金光了，等一下就會變回來。', 'Your petting made me glow gold. I will change back soon.'), sv('<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>')],
  flower: [L2('開花', 'Flower'), L2('今天戴著這朵花陪你，明天再長新的。', 'I will wear this flower today and grow a new one tomorrow.'), sv('<circle cx="12" cy="12" r="2.6"/><path d="M12 9.4c-3-4 3-7 0 0c3-4 6 1 2.6 2M14.6 12c5-1 4 5 .4 3M12 14.6c3 4-3 7 0 0c-3 4-6-1-2.6-2M9.4 12c-5 1-4-5-.4-3"/>')],
  rain: [L2('下小雨', 'Light rain'), L2('下雨也沒關係，你看，後面有彩虹。', 'A little rain is fine. Look, there is a rainbow.'), sv('<path d="M7 14a4 4 0 0 1 .6-7.9A5 5 0 0 1 17 7.5a3.3 3.3 0 0 1 0 6.5zM8 17l-1 3M12.5 17l-1 3M17 17l-1 3"/>')],
  nap: [L2('睡著', 'Asleep'), L2('呼……好舒服。點我一下就會醒。', 'Zzz… so comfy. Tap me to wake me.'), sv('<path d="M5 5h7l-7 8h7M14 12h5l-5 6h5"/>')],
  twins: [L2('分身', 'Triplets'), L2('你遇到最少見的三胞胎了！', 'You found the rarest one: triplets!'), sv('<path d="M12 3c3 4 4.5 6 4.5 8.500a4.500 4.500 0 0 1-9 0C7.500 9 9 7 12 3zM5.500 14c1.500 2 2.300 3 2.300 4.300a2.300 2.300 0 0 1-4.600 0C3.200 17 4 16 5.500 14zM18.500 14c1.500 2 2.300 3 2.300 4.300a2.300 2.300 0 0 1-4.600 0c0-1.300.8-2.300 2.300-4.300z"/>')] };
const KS = Object.keys(FX), today = () => new Date().toLocaleDateString('en-CA'), have = () => KS.filter(k => get('lumi-book', {})[k]).length;
function book(nw) { const d = document.createElement('div'), h = get('lumi-book', {}); d.className = 'bk'; d.innerHTML = KS.map(k => h[k] ? `<div class="lmg${k === nw ? ' nw' : ''}"><i>${FX[k][2]}</i>${FX[k][0]}</div>` : '<div><i>?</i>' + L2('還沒', 'Not yet') + '</div>').join(''); return d; }
function talk(pre) { let r = pre || site.say(); if (typeof r === 'string') r = { t: r }; const t = r.t, d = document.createElement('div'); d.append(t); if (r.go) { const x = document.createElement('button'); x.type = 'button'; x.className = 'lmgo'; x.dataset.a = 'redo'; x.dataset.s = r.go.s; x.textContent = r.go.text; d.append(x); } if (have()) { const x = document.createElement('button'); x.type = 'button'; x.textContent = L2(`驚喜圖鑑 ${have()}／5`, `Surprises ${have()}/5`); x.onclick = e => { e.stopPropagation(); x.replaceWith(book()); }; d.append(x); } show(t, d); }
function pick() { const tried = get('lumi-n', 0) + 1, last = get('lumi-last', ''), h = get('lumi-book', {}); put('lumi-n', tried); let trial = 0; try { trial = localStorage.getItem('lumi') === '2'; } catch (e) {}
  let k; if (trial) k = KS[(KS.indexOf(last) + 1) % 5]; else if (!have()) k = 'star'; else { const since = tried - get('lumi-tw', 0); if (Math.random() < .05 || since >= 20) k = 'twins'; else if (get('lumi-fl', '') !== today() && Math.random() < .3) k = 'flower'; else { const o = ['star', 'rain', 'nap'].filter(x => x !== last && !(x === 'rain' && pos && pos.y < 130)), n = o.filter(x => !h[x]); k = (n.length ? n : o)[Math.floor(Math.random() * (n.length || o.length))]; } }
  if (k === 'twins') put('lumi-tw', tried); if (k === 'flower') put('lumi-fl', today()); put('lumi-last', k); return k; }
function surprise(k, p) { const h = get('lumi-book', {}), nw = !h[k]; h[k] = 1; put('lumi-book', h); hide(); if (pet.fx) pet.stop(); pet.next = 'idle'; if (k !== 'nap') pet.feel('happy', 1.2); fit(k === 'star' || k === 'flower' ? 1.4 : 2); pet.start(k, p); wake = now() + 9; try { navigator.vibrate?.(14); } catch (e) {}
  setTimeout(() => { if (!pos || pet.fx !== k) return; const d = document.createElement('div'), t = document.createElement('b'); t.textContent = nw ? L2('新發現：', 'New: ') + FX[k][0] : FX[k][0]; d.append(t, FX[k][1]); if (nw) d.append(book(k)); show(FX[k][1], d, null); }, k === 'twins' ? 1500 : 900); }
if (get('lumi-fl', '') === today()) pet.flower(true);

/* ---------- 點、摸、抱 ---------- */
let g = null, eat = false;
b.oncontextmenu = e => e.preventDefault();
b.onpointerdown = e => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch (x) {} g = { x: e.clientX, y: e.clientY, lx: e.clientX, t: now(), dx: pos.x - e.clientX, dy: pos.y - e.clientY }; wake = now() + 4; pet.hold = true; try { navigator.vibrate?.(8); } catch (x) {} g.h = setTimeout(() => { if (!g || g.drag) return; g.pet = true; hide(); if (pet.fx === 'nap') { fit(1); pet.stop(); } pet.hold = true; pet.next = 'purr'; pet.feel('purr'); g.p = now(); g.b = setInterval(() => { pet.burst(4); wake = now() + 2; }, 260); g.s = setTimeout(() => { if (!g || g.drag) return; g.won = true; clearInterval(g.b); pet.hold = false; surprise(pick()); }, 1500); }, 220); };
b.onpointermove = e => { if (!g) return; if (!g.drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) > (g.pet ? 26 : 12)) { g.drag = true; clearTimeout(g.h); clearTimeout(g.s); clearInterval(g.b); pet.hold = false; pet.next = 'idle'; pet.feel('happy', .7); hide(); } if (g.drag) { g.cx = e.clientX + g.dx; g.cy = e.clientY + g.dy; pet.sw -= (e.clientX - g.lx) * .045; g.lx = e.clientX; wake = now() + 2; } };
function end(e) { if (!g) return; const a = g; g = null; clearTimeout(a.h); clearTimeout(a.s); clearInterval(a.b); pet.hold = false; eat = !!(a.pet || a.drag); setTimeout(() => eat = false, 80);
  if (a.drag && a.cx != null) { at = island ? { x: Math.max(.12, Math.min(.88, a.cx / innerWidth)) } : { s: a.cx < innerWidth / 2 ? 'l' : 'r', y: Math.max(.1, Math.min(.95, a.cy / innerHeight)) }; put(PK, at); setTimeout(look, 500); }
  else if (a.pet && !a.won) { pet.next = 'idle'; pet.hv = 3.4; pet.burst(14); pet.feel('happy', .9); } }
b.onpointerup = end; b.onpointercancel = end;
b.onclick = () => { if (eat) return; wake = now() + 8; if (pet.fx === 'nap') { pet.stop(); hide(); return show(L2('嗯……我醒了，繼續陪你。', 'Mm… I am awake. Still here with you.')); } pet.sv = -7; pet.hv = 3.2; pet.burst(12); if (open) hide(); else talk(); };
addEventListener('pointerdown', e => { ptr = { x: e.clientX, y: e.clientY, t: now() }; wake = Math.max(wake, now() + 2); if (open && !b.contains(e.target) && !say.contains(e.target)) hide(); }, { passive: true });
addEventListener('scroll', () => { scrolled = now(); if (open && Math.abs(scrollY - sy) > 60) hide(); }, { passive: true });

/* 停下來時看看腳下：有按鈕、輸入框或文字就讓到邊邊，只探出半個頭 */
const rg = document.createRange(), mine = e => b.contains(e) || say.contains(e);
function look() { const p = site.spot(); if (!p || p.side === 'none') return under = false; const L = p.x - 34, R = p.x + 34, T = p.y - 40, B = p.y + 40, seen = new Set();
  for (const y of [T, p.y - 14, p.y + 12, B]) for (const x of [L, p.x, R]) for (const e of document.elementsFromPoint(Math.max(2, Math.min(x, innerWidth - 2)), y)) { if (mine(e) || seen.has(e)) continue; seen.add(e); if (e.closest('.bottom-nav')) continue; if (e.closest('button,a,input,select,textarea,label,summary')) return under = true; }
  for (const e of seen) for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) { rg.selectNodeContents(c); for (const r of rg.getClientRects()) if (r.right > L && r.left < R && r.bottom > T && r.top < B) return under = true; }
  under = false; }
setInterval(() => { if (!document.hidden && now() - scrolled > .25) look(); }, 500);

/* ---------- 只在需要時畫：平常每秒 20 格，有動作才 60 格 ---------- */
let sp = null, spT = 0, last = 0, slow = 0, n = 0, gap = calm ? 200 : island ? 66 : 50; window.__lumi = { frames: 0, ms: 0, pet, surprise };
function loop(t) { requestAnimationFrame(loop); if (document.hidden) return; const T = now(); if (!sp || T - spT > (g || island ? 0 : .2)) { sp = site.spot(); spT = T; } const p = sp; b.classList.toggle('on', !!p); if (!p) { if (open) hide(); if (pet.fx) pet.stop(); pos = null; return; }
  const busy = T < wake || g || pet.fx && pet.fx !== 'nap' || open && pet.mood === 'talk' || pet.u.uFront.value < 1 || T - scrolled < .5, dt0 = t - last; if (dt0 < (busy ? (island ? 30 : 15) : gap)) return; const dt = Math.min(.06, dt0 / 1000); last = t; const c0 = performance.now();
  tuck += (((T - scrolled < .3 || under) && !open && !g && !pet.fx ? 1 : 0) - tuck) * (1 - Math.exp(-dt * 9)); const tx = p.x + tuck * (p.side === 'r' ? 46 : p.side === 'l' ? -46 : 0) + (pet.fx && pet.fx !== 'star' && pet.fx !== 'flower' ? (p.side === 'r' || p.x > innerWidth - 90 ? -34 : p.x < 90 ? 34 : 0) : 0), ty = p.y; if (!pos) pos = { x: tx, y: ty + 26 }; const f = 1 - Math.exp(-dt * (p.down ? 14 : 11)); if (g && g.drag && g.cx != null) { pos.x = g.cx; pos.y = Math.max(60, g.cy); } else { pos.x += (tx - pos.x) * f; pos.y += (ty - pos.y) * f; }
  b.style.transform = `translate3d(${(pos.x - Z / 2).toFixed(1)}px,${(pos.y - Z / 2).toFixed(1)}px,0) scale(${(1 + pet.press * .28).toFixed(3)})`; const pg = g && g.pet && !g.won ? Math.min(1, (T - g.p) / 1.5) : 0; ring.style.opacity = pg ? 1 : 0; if (pg) ring.style.setProperty('--p', (pg * 100).toFixed(1));
  const l = g && g.pet ? { x: 0, y: 0 } : ptr && T - ptr.t < 3 ? { x: Math.max(-1, Math.min(1, (ptr.x - pos.x) / 160)), y: Math.max(-1, Math.min(1, (pos.y - ptr.y) / 200)) } : { x: pos.x > innerWidth / 2 ? -.45 : .45, y: island ? -.3 : .1 };
  pet.update(dt, l, .8); if (!pet.fx && stage.k > 1) fit(1); const D = stage.size; stage.begin(); stage.draw(pet, D / 2, D / 2, D); __lumi.frames++; const c = performance.now() - c0; __lumi.ms += c;
  if (busy) { slow += dt0; if (++n === 60) { if (slow / 60 > 34 && stage.dpr > 1) { stage.dpr = Math.max(1, stage.dpr - .5); stage.resize(); gap = 80; } n = slow = 0; } } }
setTimeout(() => { if (!have() && !open && !g && pos && !get('lumi-hint', 0)) { put('lumi-hint', 1); under = false; show(L2('我是露米。長按摸摸我，會有驚喜喔。', 'I am Lumi. Press and hold to pet me for a surprise.'), null, 'happy'); setTimeout(hide, 5000); } }, 3500);
await pause(); await stage.warm(pet, pause); cv.style.display = ''; await pause();
site.watch(); look(); requestAnimationFrame(loop);
