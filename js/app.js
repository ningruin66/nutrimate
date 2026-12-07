/**
 * app.js —— 界面渲染与交互
 * 依赖：data/foods.js、js/engine.js
 */
(() => {
  'use strict';

  const STORE_KEY = 'nutrimate.v1';
  const SPLIT = { breakfast: 0.30, lunch: 0.40, dinner: 0.30 };
  const MEAL_NAME = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐' };
  const MEAL_SUB = { breakfast: '唤醒代谢', lunch: '承担主供能', dinner: '轻负担收尾' };

  /* ---------------- 状态 ---------------- */
  const state = {
    profile: {
      sex: 'female', age: 24, height: 165, weight: 55,
      activity: 'light', goal: 'maintain', prefs: []
    },
    seeds: { breakfast: 20261124, lunch: 771234, dinner: 450198 },
    weekSeed: 880066,
    meals: null,
    metrics: null,
    week: null
  };

  /* ---------------- 工具 ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n, d = 0) => Number(n).toFixed(d);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------------- 读取 / 保存 ---------------- */
  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      Object.assign(state.profile, saved.profile || {});
      if (saved.seeds) Object.assign(state.seeds, saved.seeds);
    } catch (e) { /* 忽略损坏的本地数据 */ }
  }

  function saveProfile() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ profile: state.profile, seeds: state.seeds }));
    } catch (e) { /* 隐私模式下可能不可写 */ }
  }

  /* ---------------- 表单同步 ---------------- */
  function fillForm() {
    const p = state.profile;
    $('input[name="sex"][value="' + p.sex + '"]').checked = true;
    $('input[name="goal"][value="' + p.goal + '"]').checked = true;
    $('#age').value = p.age;
    $('#height').value = p.height;
    $('#weight').value = p.weight;
    $('#activity').value = p.activity;
    $$('#prefChips input').forEach(i => { i.checked = p.prefs.includes(i.value); });
  }

  function readForm() {
    const p = state.profile;
    p.sex = $('input[name="sex"]:checked').value;
    p.goal = $('input[name="goal"]:checked').value;
    p.age = clamp(+$('#age').value || 24, 12, 90);
    p.height = clamp(+$('#height').value || 165, 120, 220);
    p.weight = clamp(+$('#weight').value || 55, 30, 180);
    p.activity = $('#activity').value;
    p.prefs = $$('#prefChips input:checked').map(i => i.value);
    // 纯素覆盖素食，避免两个标签互相冲突
    if (p.prefs.includes('vegan')) p.prefs = p.prefs.filter(x => x !== 'vegetarian');
  }

  /* ---------------- 侧栏体征 ---------------- */
  function renderSide() {
    const p = state.profile, m = state.metrics;
    $('#bmiValue').textContent = m.bmi.toFixed(1);
    const badge = $('#bmiBadge');
    badge.textContent = m.bmiCat;
    badge.className = 'badge' + (m.bmiLevel === 'warn' ? ' is-warn' : m.bmiLevel === 'bad' ? ' is-bad' : '');

    const pos = clamp((m.bmi - 14) / (34 - 14) * 100, 2, 98);
    $('#bmiPin').style.left = pos + '%';

    const tips = {
      low: '体重低于健康区间，建议先保证能量与蛋白质充足，再考虑运动消耗。',
      ok: '体重处于健康区间，保持当前饮食结构即可。',
      warn: '体重略高于健康区间，建议把每日热量缺口控制在 300–500 kcal。',
      bad: 'BMI 已进入肥胖区间，建议在医生或注册营养师指导下制定减重计划。'
    };
    $('#bmiTip').textContent = tips[m.bmiLevel];

    $('#kpiBmr').textContent = Math.round(m.bmr);
    $('#kpiTdee').textContent = Math.round(m.tdee);
    $('#kpiTarget').textContent = m.targetKcal;
    $('#kpiWater').textContent = m.water;
  }

  /* ---------------- 看板 ---------------- */
  function renderDonut(totals) {
    const m = state.metrics;
    const pct = totals.kcal / m.targetKcal;
    const C = 490;
    const arc = $('#donutArc');
    arc.style.strokeDashoffset = String(C * (1 - Math.min(1, pct)));
    arc.setAttribute('stroke', pct > 1.05 ? '#d0702c' : 'url(#gradGreen)');

    $('#donutNum').textContent = Math.round(totals.kcal);
    $('#donutSub').textContent = 'kcal 已配 / 目标 ' + m.targetKcal;
    $('#kcalNote').textContent = pct > 1.05 ? '超出 ' + Math.round((pct - 1) * 100) + '%'
      : pct < 0.95 ? '缺口 ' + Math.round((1 - pct) * 100) + '%' : '达标 ±5%';

    const energy = { p: totals.p * 4, f: totals.f * 9, c: totals.c * 4 };
    const sum = energy.p + energy.f + energy.c || 1;
    const rows = [
      { key: 'p', name: '蛋白质', gram: totals.p, color: '#2f6b4f', target: m.protein },
      { key: 'f', name: '脂肪',   gram: totals.f, color: '#d0702c', target: m.fat },
      { key: 'c', name: '碳水',   gram: totals.c, color: '#c2a35c', target: m.carb }
    ];
    $('#macroLegend').innerHTML = rows.map(r => `
      <li>
        <span class="sw" style="background:${r.color}"></span>
        <span class="nm">${r.name}</span>
        <span class="val">${fmt(r.gram, 0)} g</span>
        <span class="pct">${Math.round(energy[r.key] / sum * 100)}%</span>
      </li>`).join('');
  }

  function renderRadar(data) {
    const svg = $('#radar');
    const cx = 130, cy = 122, R = 74, n = data.length;
    const pt = (i, r) => {
      const a = (-90 + i * 360 / n) * Math.PI / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    let s = '';
    [0.25, 0.5, 0.75, 1].forEach(k => {
      const pts = [];
      for (let i = 0; i < n; i++) { const [x, y] = pt(i, R * k); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
      s += `<polygon points="${pts.join(' ')}" fill="none" stroke="#e8e2d5" stroke-width="1"/>`;
    });
    for (let i = 0; i < n; i++) {
      const [x, y] = pt(i, R);
      s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#efe9dd" stroke-width="1"/>`;
      const [lx, ly] = pt(i, R + 22);
      const cos = Math.cos((-90 + i * 360 / n) * Math.PI / 180);
      const anchor = cos > 0.3 ? 'start' : (cos < -0.3 ? 'end' : 'middle');
      s += `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" fill="#7d7870">${data[i].name}</text>`;
    }
    const pts = data.map((d, i) => {
      const [x, y] = pt(i, R * Math.max(5, Math.min(100, d.score)) / 100);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    s += `<polygon points="${pts}" fill="rgba(47,107,79,.16)" stroke="#2f6b4f" stroke-width="2" stroke-linejoin="round"/>`;
    data.forEach((d, i) => {
      const [x, y] = pt(i, R * Math.max(5, Math.min(100, d.score)) / 100);
      s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#2f6b4f"/>`;
    });
    svg.innerHTML = s;

    $('#radarList').innerHTML = data.map(d => {
      const done = d.score >= 100;
      const txt = done ? '达标' : Math.min(d.score, 99) + '%';
      const color = done ? '#2f6b4f' : d.score >= 60 ? '#b98018' : '#b3261e';
      return `<li><span>${d.name}</span><b style="color:${color}">${txt}</b></li>`;
    }).join('');
  }

  function renderAdvice(list) {
    const icon = { good: '✓', warn: '!', info: 'i' };
    $('#adviceList').innerHTML = list.map((a, i) => `
      <article class="advice ${a.tag}" style="animation-delay:${i * 40}ms">
        <span class="ico">${icon[a.tag]}</span>
        <div><h4>${a.title}</h4><p>${a.text}</p></div>
      </article>`).join('');
  }

  /* ---------------- 今日食谱 ---------------- */
  function renderMeals() {
    const meals = state.meals;
    $('#mealGrid').innerHTML = ['breakfast', 'lunch', 'dinner'].map(type => {
      const items = meals[type];
      const kcal = items.reduce((s, i) => s + i.kcal, 0);
      const p = items.reduce((s, i) => s + i.p, 0);
      const f = items.reduce((s, i) => s + i.f, 0);
      const c = items.reduce((s, i) => s + i.c, 0);
      return `
        <article class="meal-card">
          <div class="meal-head">
            <div class="meal-title"><h3>${MEAL_NAME[type]}</h3><span>${MEAL_SUB[type]}</span></div>
            <div class="meal-kcal">${kcal}<em> kcal</em></div>
          </div>
          <ul class="meal-items">
            ${items.map(i => `
              <li>
                <span class="nm">${i.name}<span class="pt">${i.part}</span></span>
                <span class="gm">${i.gram} g</span>
                <span class="kc">${i.kcal} kcal</span>
              </li>`).join('')}
          </ul>
          <div class="meal-foot">
            <span class="meal-macro">蛋白 ${fmt(p, 0)} · 脂肪 ${fmt(f, 0)} · 碳水 ${fmt(c, 0)} g</span>
            <button class="shuffle" data-meal="${type}" type="button" aria-label="重新生成${MEAL_NAME[type]}">↻ 换一换</button>
          </div>
        </article>`;
    }).join('');

    const t = Engine.sumMeals(meals);
    $('#mealTotal').innerHTML =
      `全天合计 <b>${Math.round(t.kcal)}</b> kcal ｜ 蛋白质 <b>${fmt(t.p, 0)}</b> g ｜ 脂肪 <b>${fmt(t.f, 0)}</b> g ｜ 碳水 <b>${fmt(t.c, 0)}</b> g ｜ 膳食纤维 <b>${fmt(t.fiber, 0)}</b> g`;
  }

  /* ---------------- 一周食谱 ---------------- */
  function renderWeek() {
    const week = state.week;
    const head = `<div class="week-row week-head">
        <span>日期</span><span>早餐</span><span>午餐</span><span>晚餐</span><span style="text-align:right">合计</span>
      </div>`;
    const rows = week.map(d => {
      const cell = t => {
        const items = d.meals[t];
        return `<span class="week-cell"><em>${MEAL_NAME[t]}</em>${items.map(i => i.name).join(' · ')}</span>`;
      };
      return `<div class="week-row">
        <span class="week-day">${d.day}</span>
        ${cell('breakfast')}${cell('lunch')}${cell('dinner')}
        <span class="week-kcal">${Math.round(d.totals.kcal)}<span>kcal</span></span>
      </div>`;
    }).join('');
    $('#weekTable').innerHTML = head + rows;
  }

  /* ---------------- 食物库 ---------------- */
  const foodState = { q: '', cat: 'all' };

  function renderFoods() {
    const q = foodState.q.trim();
    const list = window.FOODS.filter(f =>
      (foodState.cat === 'all' || f.cat === foodState.cat) &&
      (!q || f.name.includes(q))
    );
    if (!list.length) {
      $('#foodGrid').innerHTML = `<p class="empty-note">没有找到匹配「${q}」的食材，换个关键词试试。</p>`;
      return;
    }
    $('#foodGrid').innerHTML = list.map(f => {
      const tags = [];
      if (f.tags.includes('highProtein')) tags.push('<span class="tag hi">高蛋白</span>');
      if (f.tags.includes('lowGI')) tags.push('<span class="tag hi">低GI</span>');
      if (f.tags.includes('vegan')) tags.push('<span class="tag">纯素</span>');
      f.aller.forEach(a => tags.push(`<span class="tag">含${window.ALLERGEN_LABEL[a]}</span>`));
      return `<article class="food-card">
        <div class="food-top"><span class="food-name">${f.name}</span><span class="food-kcal">${f.kcal} kcal</span></div>
        <div class="food-macros">
          <span>蛋白 <b>${f.p}</b>g</span><span>脂肪 <b>${f.f}</b>g</span><span>碳水 <b>${f.c}</b>g</span>
        </div>
        <div class="food-tags">${tags.join('')}</div>
      </article>`;
    }).join('');
  }

  /* ---------------- 综合刷新 ---------------- */
  function computeAll() {
    state.metrics = Engine.calcMetrics(state.profile);
    state.meals = generateMeals();
    state.week = Engine.generateWeek(state.profile, state.metrics, state.weekSeed);
    renderSide();
    refreshDerived();
    renderMeals();
    renderWeek();
  }

  function generateMeals() {
    const pool = Engine.filterPool(state.profile);
    const out = {};
    for (const type of ['breakfast', 'lunch', 'dinner']) {
      out[type] = Engine.buildMeal(type, state.metrics.targetKcal * SPLIT[type], pool, mulberry32(state.seeds[type]), state.metrics.protein * SPLIT[type]);
    }
    return out;
  }

  function refreshDerived() {
    const totals = Engine.sumMeals(state.meals);
    renderDonut(totals);
    renderRadar(Engine.nutritionRadar(state.profile, state.metrics, totals));
    renderAdvice(Engine.buildAdvice(state.profile, state.metrics, totals));
    syncHero(totals);
  }

  function syncHero(totals) {
    const m = state.metrics;
    $('.ring-num').textContent = m.targetKcal;
    const chips = $$('.hero-chips b');
    if (chips.length === 3) {
      chips[0].textContent = fmt(m.protein, 0) + ' g';
      chips[1].textContent = fmt(m.fat, 0) + ' g';
      chips[2].textContent = fmt(m.carb, 0) + ' g';
    }
    $('.hero-card-note').textContent = '按你当前的身体数据实时推算';

    // 三段环形图展示三大营养素的供能占比
    const C = 2 * Math.PI * 72;
    const energy = [m.protein * 4, m.fat * 9, m.carb * 4];
    const sum = energy.reduce((a, b) => a + b, 0) || 1;
    let start = 0;
    [['#ringP', 0], ['#ringF', 1], ['#ringC', 2]].forEach(([sel, i]) => {
      const el = $(sel);
      if (!el) return;
      const len = energy[i] / sum * C;
      el.setAttribute('stroke-dasharray', `${Math.max(0, len - 5)} ${C - Math.max(0, len - 5)}`);
      el.setAttribute('stroke-dashoffset', String(-start));
      start += len;
    });
  }

  function regenerateWeek() {
    state.weekSeed = Math.floor(Math.random() * 9e5) + 1e5;
    state.week = Engine.generateWeek(state.profile, state.metrics, state.weekSeed);
    renderWeek();
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    $('#profileForm').addEventListener('submit', e => {
      e.preventDefault();
      readForm();
      saveProfile();
      $('#formAlert').textContent = '';
      computeAll();
      document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // 任意输入变化即时预览体征读数（不做全量重算，避免打断阅读）
    $('#profileForm').addEventListener('input', () => {
      readForm();
      state.metrics = Engine.calcMetrics(state.profile);
      renderSide();
      saveProfile();
    });

    $('#prefChips').addEventListener('change', () => {
      readForm();
      saveProfile();
      computeAll();
    });

    $('#mealGrid').addEventListener('click', e => {
      const btn = e.target.closest('.shuffle');
      if (!btn) return;
      const type = btn.dataset.meal;
      state.seeds[type] = Math.floor(Math.random() * 9e5) + 1e5;
      const pool = Engine.filterPool(state.profile);
      state.meals[type] = Engine.buildMeal(type, state.metrics.targetKcal * SPLIT[type], pool, mulberry32(state.seeds[type]), state.metrics.protein * SPLIT[type]);
      saveProfile();
      renderMeals();
      refreshDerived();
    });

    $('#shuffleAll').addEventListener('click', () => {
      for (const t of ['breakfast', 'lunch', 'dinner']) state.seeds[t] = Math.floor(Math.random() * 9e5) + 1e5;
      state.meals = generateMeals();
      saveProfile();
      renderMeals();
      refreshDerived();
    });

    $('#regenWeek').addEventListener('click', regenerateWeek);

    $('#foodSearch').addEventListener('input', e => {
      foodState.q = e.target.value;
      renderFoods();
    });

    $('#catChips').addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      $$('#catChips .chip').forEach(c => c.classList.remove('is-on'));
      btn.classList.add('is-on');
      foodState.cat = btn.dataset.cat;
      renderFoods();
    });

    // 导航吸顶阴影
    const nav = $('#nav');
    const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // 滚动入场（加 ?noanim 可关闭动画，便于截图与无障碍调试）
    if (location.search.includes('noanim')) {
      document.documentElement.style.scrollBehavior = 'auto';
      const anchor = location.hash.slice(1);
      if (anchor) setTimeout(() => {
        const el = document.getElementById(anchor);
        if (el) el.scrollIntoView();
      }, 60);
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$('.card, .meal-grid, .week-table, .food-grid, .method-card').forEach(el => {
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    // 截图模式：只保留指定区块，便于生成报告插图
    const shot = new URLSearchParams(location.search).get('shot');
    if (shot) {
      $$('main > section').forEach(sec => { if (sec.id !== shot) sec.style.display = 'none'; });
      const foot = document.querySelector('.footer');
      if (foot) foot.style.display = 'none';
      window.scrollTo(0, 0);
    }
    loadProfile();
    fillForm();
    readForm();
    computeAll();
    renderFoods();
    bind();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
