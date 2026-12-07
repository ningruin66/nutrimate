/**
 * engine.js —— 营养计算与食谱生成引擎
 * 纯前端运行，不依赖任何后端接口，所有计算在浏览器本地完成。
 */

/* ---------- 随机数：让「换一换」可复现 ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Engine = (() => {

  const ACTIVITY = {
    sedentary: { k: 1.2,   label: '久坐（办公室/学生，几乎不运动）' },
    light:     { k: 1.375, label: '轻度活动（每周 1–3 次运动）' },
    moderate:  { k: 1.55,  label: '中度活动（每周 3–5 次运动）' },
    active:    { k: 1.725, label: '高强度（每周 6–7 次训练）' }
  };

  const GOAL = {
    cut:      { k: -0.15, label: '减脂', proteinRatio: 0.30, fatRatio: 0.25 },
    maintain: { k: 0,     label: '维持', proteinRatio: 0.22, fatRatio: 0.30 },
    gain:     { k: 0.10,  label: '增肌', proteinRatio: 0.25, fatRatio: 0.25 }
  };

  /* ---------- 1. 身体指标计算 ---------- */
  function calcMetrics(p) {
    const h = p.height / 100;
    const bmi = p.weight / (h * h);

    let bmiCat, bmiLevel;
    if (bmi < 18.5)      { bmiCat = '偏瘦';   bmiLevel = 'low'; }
    else if (bmi < 24)   { bmiCat = '正常';   bmiLevel = 'ok'; }
    else if (bmi < 28)   { bmiCat = '超重';   bmiLevel = 'warn'; }
    else                 { bmiCat = '肥胖';   bmiLevel = 'bad'; }

    // Mifflin-St Jeor 公式
    const base = 10 * p.weight + 6.25 * p.height - 5 * p.age;
    const bmr = p.sex === 'male' ? base + 5 : base - 161;
    const tdee = bmr * ACTIVITY[p.activity].k;

    const goal = GOAL[p.goal];
    const targetKcal = Math.round(tdee * (1 + goal.k) / 10) * 10;

    // 三大营养素：先按供能比分配，再对蛋白质做体重上限约束
    let pGram = targetKcal * goal.proteinRatio / 4;
    const pMax = p.weight * 2.0;
    if (pGram > pMax) pGram = pMax;
    const fGram = targetKcal * goal.fatRatio / 9;
    const cGram = Math.max(0, (targetKcal - pGram * 4 - fGram * 9) / 4);

    const idealMin = (18.5 * h * h), idealMax = (23.9 * h * h);

    return {
      bmi, bmiCat, bmiLevel, bmr, tdee, targetKcal,
      protein: pGram, fat: fGram, carb: cGram,
      water: Math.round(p.weight * 35 / 50) * 50,
      idealMin, idealMax,
      proteinPerKg: pGram / p.weight
    };
  }

  /* ---------- 2. 饮食偏好过滤 ---------- */
  function filterPool(p) {
    const prefs = p.prefs || [];
    const vegetarian = prefs.includes('vegetarian') || prefs.includes('vegan');
    const vegan = prefs.includes('vegan');

    return window.FOODS.filter(f => {
      if (vegan && !f.tags.includes('vegan')) return false;
      if (vegetarian && !f.tags.includes('veg')) return false;
      for (const a of f.aller) {
        if (prefs.includes('no_' + a)) return false;
      }
      return true;
    });
  }

  /* ---------- 3. 单餐生成 ---------- */
  const TEMPLATE = {
    breakfast: [
      { cat: 'staple',  share: 0.40 },
      { cat: 'protein', share: 0.32 },
      { cat: 'fruit',   share: 0.18 },
      { cat: 'fat',     share: 0.10 }
    ],
    lunch: [
      { cat: 'staple',  share: 0.34 },
      { cat: 'protein', share: 0.30 },
      { cat: 'veg',     share: 0.16 },
      { cat: 'veg',     share: 0.12 },
      { cat: 'fat',     share: 0.08 }
    ],
    dinner: [
      { cat: 'staple',  share: 0.30 },
      { cat: 'protein', share: 0.32 },
      { cat: 'veg',     share: 0.18 },
      { cat: 'veg',     share: 0.12 },
      { cat: 'fat',     share: 0.08 }
    ]
  };

  const CLAMP_BASE = {
    staple:  [30, 280, 5],
    protein: [40, 220, 5],
    veg:     [60, 260, 10],
    fruit:   [60, 260, 10],
    fat:     [5, 40, 1]
  };

  // 份量上限随该餐热量放大：高强度人群一天 3000 kcal 时，不该被「280 g 主食」卡死
  function clampFor(cat, mealTarget) {
    const k = Math.min(1.75, Math.max(0.85, mealTarget / 700));
    const [lo, hi, step] = CLAMP_BASE[cat];
    return [lo, Math.round(hi * k / step) * step, step];
  }

  // 早餐更适合的组合：蛋奶豆与易消化的主食
  const BREAKFAST_PROTEIN = ['egg', 'yogurt', 'milk', 'soymilk', 'cheese', 'tofu', 'edamame'];
  const BREAKFAST_STAPLE = ['oats', 'wholewheat', 'millet', 'sweetpotato', 'corn', 'rice', 'quinoa'];

  function roundTo(x, step) { return Math.max(step, Math.round(x / step) * step); }

  function buildMeal(type, targetKcal, pool, rng, proteinTarget) {
    const used = new Set();
    const picked = [];

    const narrow = (slot) => {
      let cands = pool.filter(f => f.cat === slot.cat && !used.has(f.id));
      // 早餐做一次偏好收窄，避免出现「早餐吃红烧肉」这类组合；无可用项时回退全量
      if (type === 'breakfast' && slot.cat === 'staple') {
        const pref = cands.filter(f => BREAKFAST_STAPLE.includes(f.id));
        if (pref.length) cands = pref;
      }
      if (type !== 'breakfast' && slot.cat === 'staple') {
        const rest = cands.filter(f => f.id !== 'millet');
        if (rest.length) cands = rest;
      }
      return cands;
    };

    // ① 先落位主食 / 蔬果 / 油脂（按热量占比反推克数）
    for (const slot of TEMPLATE[type]) {
      if (slot.cat === 'protein') continue;
      const cands = narrow(slot);
      if (!cands.length) continue;
      const food = cands[Math.floor(rng() * cands.length)];
      used.add(food.id);
      const [lo, hi, step] = clampFor(slot.cat, targetKcal);
      const gram = Math.min(hi, Math.max(lo, (slot.share * targetKcal) / (food.kcal / 100)));
      picked.push({ food, gram: roundTo(gram, step) });
    }

    // ② 再按「本餐蛋白质缺口」挑选蛋白类食材并反推克数：
    //    在候选里挑所需克数最贴近合法区间的那一个，避免选中牛奶这类蛋白密度过低、撑不满需求的食物
    if (TEMPLATE[type].some(s => s.cat === 'protein')) {
      let cands = pool.filter(f => f.cat === 'protein' && !used.has(f.id));
      if (type === 'breakfast') {
        const pref = cands.filter(f => BREAKFAST_PROTEIN.includes(f.id));
        if (pref.length) cands = pref;
      }
      if (cands.length) {
        const [lo, hi, step] = clampFor('protein', targetKcal);
        const fromOthers = picked.reduce((s, x) => s + x.food.p * x.gram / 100, 0);
        const need = proteinTarget ? Math.max(0, proteinTarget - fromOthers) : targetKcal * 0.3 / 4;

        let best = cands[0], bestScore = Infinity;
        for (const f of cands) {
          const g = need / (f.p / 100);
          const clamped = Math.min(hi, Math.max(lo, g));
          const score = Math.abs(g - clamped) / hi + rng() * 0.06;   // 加入抖动保留随机性
          if (score < bestScore) { bestScore = score; best = f; }
        }
        const g = need / (best.p / 100);
        picked.push({ food: best, gram: roundTo(Math.min(hi, Math.max(lo, g)), step) });
      }
    }

    // —— 归一化 ①：整体等比缩放两轮，尽量保持三大营养素的比例不变
    const kcalOf = () => picked.reduce((s, x) => s + x.food.kcal * x.gram / 100, 0);
    for (let pass = 0; pass < 2; pass++) {
      const total = kcalOf();
      if (Math.abs(targetKcal - total) < 10) break;
      const ratio = Math.min(1.6, Math.max(0.62, targetKcal / total));
      for (const it of picked) {
        if (it.food.cat === 'protein') continue;   // 蛋白质份量已按目标锁定，不参与等比缩放
        const [lo, hi, step] = clampFor(it.food.cat, targetKcal);
        it.gram = roundTo(Math.min(hi, Math.max(lo, it.gram * ratio)), step);
      }
    }

    // —— 归一化 ②：仍有残余缺口时，按「主食 → 蛋白 → 油脂 → 水果 → 蔬菜」顺序逐项吸收
    for (const cat of ['staple', 'fat', 'fruit', 'veg', 'protein']) {
      const diff = targetKcal - kcalOf();
      if (Math.abs(diff) < 10) break;
      const group = picked.filter(x => x.food.cat === cat);
      if (!group.length) continue;
      const [lo, hi, step] = clampFor(cat, targetKcal);
      for (const it of group) {
        const share = diff / group.length;
        const next = it.gram + share / (it.food.kcal / 100);
        it.gram = roundTo(Math.min(hi, Math.max(lo, next)), step);
      }
    }

    return picked.map(it => {
      const f = it.food, g = it.gram / 100;
      return {
        id: f.id,
        name: f.name,
        gram: it.gram,
        part: f.part,
        kcal: Math.round(f.kcal * g),
        p: +(f.p * g).toFixed(1),
        f: +(f.f * g).toFixed(1),
        c: +(f.c * g).toFixed(1)
      };
    });
  }

  /* ---------- 4. 一日食谱 ---------- */
  function generateDay(profile, metrics, seed) {
    const pool = filterPool(profile);
    const rng = mulberry32(seed);

    // 早餐 30% / 午餐 40% / 晚餐 30%
    const split = { breakfast: 0.30, lunch: 0.40, dinner: 0.30 };
    const meals = {};
    for (const type of ['breakfast', 'lunch', 'dinner']) {
      meals[type] = buildMeal(type, metrics.targetKcal * split[type], pool, rng, metrics.protein * split[type]);
    }
    return meals;
  }

  /* ---------- 5. 一周食谱 ---------- */
  function generateWeek(profile, metrics, baseSeed) {
    const week = [];
    const names = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    for (let d = 0; d < 7; d++) {
      const meals = generateDay(profile, metrics, baseSeed + d * 977);
      week.push({ day: names[d], meals, totals: sumMeals(meals) });
    }
    return week;
  }

  /* ---------- 6. 汇总 ---------- */
  function sumMeals(meals) {
    const t = { kcal: 0, p: 0, f: 0, c: 0, fiber: 0, ca: 0, fe: 0, vc: 0, na: 0 };
    for (const type of Object.keys(meals)) {
      for (const it of meals[type]) {
        const food = window.FOODS.find(x => x.id === it.id);
        if (!food) continue;
        const g = it.gram / 100;
        t.kcal += food.kcal * g;
        t.p += food.p * g;  t.f += food.f * g;  t.c += food.c * g;
        t.fiber += food.fiber * g;
        t.ca += food.ca * g;  t.fe += food.fe * g;
        t.vc += food.vc * g;  t.na += food.na * g;
      }
    }
    for (const k of Object.keys(t)) t[k] = Math.round(t[k] * 10) / 10;
    return t;
  }

  /* ---------- 7. 营养达标率（雷达图数据） ---------- */
  function nutritionRadar(profile, metrics, totals) {
    const ref = window.NUTRITION_REF;
    const feRef = profile.sex === 'female' ? 20 : 12;
    const raw = [
      { name: '蛋白质',   value: totals.p / metrics.protein * 100 },
      { name: '膳食纤维', value: totals.fiber / ref.fiber.value * 100 },
      { name: '钙',       value: totals.ca / ref.ca.value * 100 },
      { name: '铁',       value: totals.fe / feRef * 100 },
      { name: '维生素C',  value: totals.vc / ref.vc.value * 100 },
      { name: '钠控制',   value: totals.na <= ref.na.value ? 100 : (ref.na.value / Math.max(totals.na, 1)) * 100 }
    ];
    // 达标率映射到 0–100 的展示值，>100% 视为满分封顶（钠控制反向，越低越高分）
    return raw.map(x => ({
      name: x.name,
      value: Math.round(x.value),
      score: Math.round(Math.min(100, x.value))
    }));
  }

  /* ---------- 8. AI 营养建议（规则 + 自然语言模板） ---------- */
  function buildAdvice(profile, metrics, totals) {
    const out = [];
    const r = nutritionRadar(profile, metrics, totals);
    const kcalGap = Math.round(totals.kcal - metrics.targetKcal);
    const pct = Math.abs(kcalGap) / metrics.targetKcal * 100;

    // 热量
    if (pct <= 5) {
      out.push({ tag: 'good', title: '热量控制达标',
        text: `今日方案共 ${Math.round(totals.kcal)} kcal，与你的目标 ${metrics.targetKcal} kcal 相差 ${Math.abs(kcalGap)} kcal（${pct.toFixed(1)}%），落在 ±5% 的理想区间，说明配餐份量把握得比较准。` });
    } else if (kcalGap > 0) {
      out.push({ tag: 'warn', title: '热量略超目标',
        text: `今日方案 ${Math.round(totals.kcal)} kcal，比目标高出 ${kcalGap} kcal。建议优先缩减主食 20–30 g，而不是砍掉蛋白质——蛋白质摄入不足会先于热量影响你的瘦体重。` });
    } else {
      out.push({ tag: 'warn', title: '热量低于目标',
        text: `今日方案 ${Math.round(totals.kcal)} kcal，比目标低 ${Math.abs(kcalGap)} kcal。长期缺口过大会降低基础代谢，可加一份水果或 100 g 酸奶补足。` });
    }

    // 蛋白质
    if (r[0].value < 85) {
      out.push({ tag: 'warn', title: '蛋白质不足',
        text: `蛋白质 ${totals.p.toFixed(1)} g，仅达到目标 ${metrics.protein.toFixed(1)} g 的 ${r[0].value}%。每餐补 1 个鸡蛋或 100 g 鸡胸肉，即可补回约 20 g。` });
    } else {
      out.push({ tag: 'good', title: '蛋白质充足',
        text: `蛋白质 ${totals.p.toFixed(1)} g，约 ${metrics.proteinPerKg.toFixed(1)} g/kg 体重，达到目标 ${metrics.protein.toFixed(1)} g 的 ${r[0].value}%，有利于${profile.goal === 'gain' ? '肌肉合成' : '减脂期保住瘦体重'}。` });
    }

    // 膳食纤维
    if (r[1].value < 80) {
      out.push({ tag: 'info', title: '膳食纤维偏低',
        text: `膳食纤维 ${totals.fiber.toFixed(1)} g，只有推荐量的 ${r[1].value}%。把一半白米饭换成糙米或藜麦，再加一份深色蔬菜（如西兰花 150 g），可补 8 g 以上。` });
    } else {
      out.push({ tag: 'good', title: '膳食纤维达标',
        text: `膳食纤维 ${totals.fiber.toFixed(1)} g，达到推荐量的 ${r[1].value}%，对餐后血糖和肠道菌群都友好。` });
    }

    // 钙
    if (r[2].value < 80) {
      out.push({ tag: 'info', title: '钙摄入不足',
        text: `钙 ${Math.round(totals.ca)} mg，仅达推荐 800 mg 的 ${r[2].value}%。加一杯牛奶（约 260 mg）或用北豆腐替换部分肉类，是成本最低的补法。` });
    }

    // 维生素 C / 铁
    if (r[4].value >= 100) {
      out.push({ tag: 'good', title: '维生素 C 充足',
        text: `维生素 C ${Math.round(totals.vc)} mg，已超过 100 mg 的推荐量。维 C 能促进非血红素铁的吸收，和菠菜、木耳这类植物性铁源同餐吃正好互补。` });
    }
    if (r[3].value < 70) {
      out.push({ tag: 'info', title: '铁摄入偏低',
        text: `铁 ${totals.fe.toFixed(1)} mg，达推荐量的 ${r[3].value}%。${profile.sex === 'female' ? '女性经期前后需求更高（20 mg），' : ''}可增加牛里脊、木耳，并搭配富含维 C 的蔬果提升吸收率。` });
    }

    // 钠
    if (totals.na > 2000) {
      out.push({ tag: 'warn', title: '钠摄入偏高',
        text: `钠 ${Math.round(totals.na)} mg，超过 2000 mg 的建议上限。注意酱油、腌制品和加工肉里的“隐形盐”，烹调时用柠檬汁、香草替代部分咸味。` });
    } else {
      out.push({ tag: 'good', title: '钠控制良好',
        text: `钠 ${Math.round(totals.na)} mg，在 2000 mg 建议上限之内。` });
    }

    // 偏好相关提示
    const prefs = profile.prefs || [];
    if (prefs.includes('vegan')) {
      out.push({ tag: 'info', title: '纯素饮食提醒',
        text: '纯素方案中维生素 B12 几乎无法从植物性食物获得，建议通过强化食品或补剂摄入，并定期检测血清铁蛋白与 B12 水平。' });
    }
    if (prefs.includes('no_dairy')) {
      out.push({ tag: 'info', title: '无乳制品替代',
        text: '已为你避开乳制品，钙的来源改为北豆腐、毛豆、芝麻酱与深绿色蔬菜；必要时可选钙强化豆奶。' });
    }

    return out;
  }

  return { calcMetrics, generateDay, generateWeek, sumMeals, nutritionRadar, buildAdvice, filterPool, buildMeal, ACTIVITY, GOAL };
})();
