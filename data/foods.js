/**
 * foods.js —— 食物营养数据库
 * 所有数值均为「每 100g 可食部」含量，参考《中国食物成分表（第6版）》
 * 与 USDA FoodData Central 的公开数据整理，用于教学演示。
 *
 * 字段说明：
 *  kcal   能量(kcal)      p 蛋白质(g)   f 脂肪(g)    c 碳水(g)
 *  fiber  膳食纤维(g)     ca 钙(mg)     fe 铁(mg)    vc 维生素C(mg)
 *  na     钠(mg)
 *  tags   膳食标签：veg(素食可用) / vegan(纯素) / lowGI(低升糖) / highProtein(高蛋白)
 *  aller  过敏原：dairy(乳) / egg(蛋) / seafood(水产) / nuts(坚果) / gluten(麸质) / soy(大豆) / sesame(芝麻)
 *  part   常见份量描述，用于食谱文案
 */

window.FOODS = [
  /* ============ 主食 ============ */
  { id: 'rice',      name: '米饭',        cat: 'staple', kcal: 116, p: 2.6,  f: 0.3,  c: 25.9, fiber: 0.3,  ca: 7,   fe: 1.3, vc: 0,   na: 2,   tags: ['veg','vegan'], aller: [], part: '一小碗' },
  { id: 'brownrice', name: '糙米饭',      cat: 'staple', kcal: 112, p: 2.6,  f: 0.9,  c: 23.0, fiber: 1.8,  ca: 10,  fe: 1.0, vc: 0,   na: 3,   tags: ['veg','vegan','lowGI'], aller: [], part: '一小碗' },
  { id: 'oats',      name: '燕麦片',      cat: 'staple', kcal: 377, p: 15.0, f: 6.7,  c: 61.0, fiber: 10.6, ca: 186, fe: 7.0, vc: 0,   na: 2,   tags: ['veg','vegan','lowGI'], aller: ['gluten'], part: '一份' },
  { id: 'wholewheat',name: '全麦面包',    cat: 'staple', kcal: 246, p: 9.0,  f: 3.3,  c: 46.0, fiber: 6.0,  ca: 60,  fe: 2.5, vc: 0,   na: 450, tags: ['veg','vegan'], aller: ['gluten'], part: '两片' },
  { id: 'sweetpotato',name:'蒸红薯',      cat: 'staple', kcal: 86,  p: 1.1,  f: 0.2,  c: 20.1, fiber: 1.6,  ca: 23,  fe: 0.5, vc: 26,  na: 28,  tags: ['veg','vegan','lowGI'], aller: [], part: '一个' },
  { id: 'corn',      name: '甜玉米',      cat: 'staple', kcal: 112, p: 4.0,  f: 1.2,  c: 22.8, fiber: 2.9,  ca: 2,   fe: 1.1, vc: 16,  na: 1,   tags: ['veg','vegan','lowGI'], aller: [], part: '一根' },
  { id: 'quinoa',    name: '藜麦饭',      cat: 'staple', kcal: 120, p: 4.4,  f: 1.9,  c: 21.3, fiber: 2.8,  ca: 17,  fe: 1.5, vc: 0,   na: 7,   tags: ['veg','vegan','lowGI'], aller: [], part: '一小碗' },
  { id: 'millet',    name: '小米粥',      cat: 'staple', kcal: 46,  p: 1.4,  f: 0.7,  c: 8.4,  fiber: 0.3,  ca: 10,  fe: 0.5, vc: 0,   na: 2,   tags: ['veg','vegan'], aller: [], part: '一碗' },
  { id: 'sobanoodle',name: '荞麦面',      cat: 'staple', kcal: 118, p: 5.0,  f: 0.6,  c: 24.0, fiber: 2.0,  ca: 13,  fe: 1.5, vc: 0,   na: 120, tags: ['veg','vegan','lowGI'], aller: ['gluten'], part: '一份' },
  { id: 'pasta',     name: '意面',        cat: 'staple', kcal: 158, p: 5.8,  f: 0.9,  c: 30.9, fiber: 1.8,  ca: 7,   fe: 1.3, vc: 0,   na: 1,   tags: ['veg','vegan'], aller: ['gluten'], part: '一份' },

  /* ============ 优质蛋白 ============ */
  { id: 'chicken',   name: '鸡胸肉',      cat: 'protein', kcal: 133, p: 19.4, f: 5.0,  c: 2.5, fiber: 0,    ca: 3,   fe: 0.6, vc: 0,   na: 34,  tags: ['highProtein'], aller: [], part: '一掌大小' },
  { id: 'chickenleg',name: '去皮鸡腿肉',  cat: 'protein', kcal: 181, p: 16.0, f: 11.0, c: 0,   fiber: 0,    ca: 9,   fe: 1.5, vc: 0,   na: 96,  tags: ['highProtein'], aller: [], part: '一只' },
  { id: 'beef',      name: '牛里脊',      cat: 'protein', kcal: 107, p: 22.2, f: 0.9,  c: 2.4, fiber: 0,    ca: 3,   fe: 4.4, vc: 0,   na: 54,  tags: ['highProtein'], aller: [], part: '一掌大小' },
  { id: 'egg',       name: '水煮蛋',      cat: 'protein', kcal: 144, p: 13.3, f: 8.8,  c: 2.8, fiber: 0,    ca: 56,  fe: 2.0, vc: 0,   na: 131, tags: ['veg','highProtein'], aller: ['egg'], part: '两枚' },
  { id: 'salmon',    name: '三文鱼',      cat: 'protein', kcal: 139, p: 17.2, f: 7.8,  c: 0,   fiber: 0,    ca: 13,  fe: 0.3, vc: 0,   na: 63,  tags: ['highProtein'], aller: ['seafood'], part: '一块' },
  { id: 'shrimp',    name: '虾仁',        cat: 'protein', kcal: 93,  p: 18.6, f: 0.8,  c: 2.8, fiber: 0,    ca: 62,  fe: 1.5, vc: 0,   na: 165, tags: ['highProtein'], aller: ['seafood'], part: '一小份' },
  { id: 'tofu',      name: '北豆腐',      cat: 'protein', kcal: 116, p: 12.2, f: 4.8,  c: 3.0, fiber: 0.5,  ca: 138, fe: 1.9, vc: 0,   na: 7,   tags: ['veg','vegan','highProtein'], aller: ['soy'], part: '半块' },
  { id: 'edamame',   name: '毛豆',        cat: 'protein', kcal: 131, p: 13.1, f: 5.0,  c: 10.5, fiber: 4.0, ca: 135, fe: 3.5, vc: 27,  na: 4,   tags: ['veg','vegan','highProtein'], aller: ['soy'], part: '一小碟' },
  { id: 'chickpea',  name: '鹰嘴豆',      cat: 'protein', kcal: 164, p: 8.9,  f: 2.6,  c: 27.4, fiber: 7.6, ca: 49,  fe: 2.9, vc: 1.3, na: 7,   tags: ['veg','vegan','lowGI'], aller: [], part: '一小碗' },
  { id: 'yogurt',    name: '无糖希腊酸奶',cat: 'protein', kcal: 59,  p: 10.0, f: 0.4,  c: 3.6, fiber: 0,    ca: 110, fe: 0.1, vc: 0,   na: 36,  tags: ['veg','highProtein'], aller: ['dairy'], part: '一杯' },
  { id: 'milk',      name: '牛奶',        cat: 'protein', kcal: 54,  p: 3.0,  f: 3.2,  c: 3.4, fiber: 0,    ca: 104, fe: 0.3, vc: 1,   na: 37,  tags: ['veg'], aller: ['dairy'], part: '一杯' },
  { id: 'soymilk',   name: '无糖豆浆',    cat: 'protein', kcal: 31,  p: 3.0,  f: 1.6,  c: 1.2, fiber: 0.2,  ca: 10,  fe: 0.5, vc: 0,   na: 3,   tags: ['veg','vegan'], aller: ['soy'], part: '一杯' },
  { id: 'cheese',    name: '切达芝士',    cat: 'protein', kcal: 403, p: 25.0, f: 33.0, c: 1.3, fiber: 0,    ca: 721, fe: 0.7, vc: 0,   na: 621, tags: ['veg'], aller: ['dairy'], part: '一片' },

  /* ============ 蔬菜 ============ */
  { id: 'broccoli',  name: '西兰花',      cat: 'veg', kcal: 36,  p: 4.1, f: 0.6, c: 4.3, fiber: 1.6, ca: 67,  fe: 1.0, vc: 51,  na: 19, tags: ['veg','vegan','lowGI'], aller: [], part: '一小份' },
  { id: 'spinach',   name: '菠菜',        cat: 'veg', kcal: 28,  p: 2.6, f: 0.3, c: 4.5, fiber: 1.7, ca: 66,  fe: 2.9, vc: 32,  na: 85, tags: ['veg','vegan','lowGI'], aller: [], part: '一把' },
  { id: 'tomato',    name: '番茄',        cat: 'veg', kcal: 20,  p: 0.9, f: 0.2, c: 4.0, fiber: 0.5, ca: 10,  fe: 0.4, vc: 19,  na: 5,  tags: ['veg','vegan','lowGI'], aller: [], part: '一个' },
  { id: 'carrot',    name: '胡萝卜',      cat: 'veg', kcal: 39,  p: 1.0, f: 0.2, c: 8.8, fiber: 1.1, ca: 32,  fe: 1.0, vc: 13,  na: 71, tags: ['veg','vegan','lowGI'], aller: [], part: '半根' },
  { id: 'lettuce',   name: '生菜',        cat: 'veg', kcal: 15,  p: 1.3, f: 0.3, c: 2.0, fiber: 0.7, ca: 34,  fe: 0.9, vc: 13,  na: 32, tags: ['veg','vegan','lowGI'], aller: [], part: '一份' },
  { id: 'mushroom',  name: '香菇',        cat: 'veg', kcal: 26,  p: 2.2, f: 0.3, c: 5.2, fiber: 3.3, ca: 2,   fe: 0.3, vc: 1,   na: 1,  tags: ['veg','vegan','lowGI'], aller: [], part: '五朵' },
  { id: 'pepper',    name: '彩椒',        cat: 'veg', kcal: 26,  p: 1.0, f: 0.3, c: 6.0, fiber: 1.4, ca: 14,  fe: 0.8, vc: 104, na: 5,  tags: ['veg','vegan','lowGI'], aller: [], part: '半个' },
  { id: 'asparagus', name: '芦笋',        cat: 'veg', kcal: 22,  p: 1.4, f: 0.1, c: 4.9, fiber: 1.9, ca: 10,  fe: 1.4, vc: 45,  na: 3,  tags: ['veg','vegan','lowGI'], aller: [], part: '一小把' },
  { id: 'cabbage',   name: '紫甘蓝',      cat: 'veg', kcal: 25,  p: 1.2, f: 0.2, c: 6.2, fiber: 3.0, ca: 31,  fe: 0.6, vc: 57,  na: 27, tags: ['veg','vegan','lowGI'], aller: [], part: '一份' },
  { id: 'pumpkin',   name: '南瓜',        cat: 'veg', kcal: 23,  p: 0.7, f: 0.1, c: 5.3, fiber: 0.8, ca: 16,  fe: 0.4, vc: 8,   na: 1,  tags: ['veg','vegan','lowGI'], aller: [], part: '一块' },
  { id: 'fungus',    name: '黑木耳',      cat: 'veg', kcal: 27,  p: 1.5, f: 0.2, c: 6.0, fiber: 2.6, ca: 34,  fe: 5.5, vc: 1,   na: 8,  tags: ['veg','vegan','lowGI'], aller: [], part: '一小碟' },

  /* ============ 水果 ============ */
  { id: 'blueberry', name: '蓝莓',        cat: 'fruit', kcal: 57,  p: 0.7, f: 0.3, c: 14.5, fiber: 2.4, ca: 6,   fe: 0.3, vc: 10,  na: 1, tags: ['veg','vegan','lowGI'], aller: [], part: '一小盒' },
  { id: 'banana',    name: '香蕉',        cat: 'fruit', kcal: 93,  p: 1.4, f: 0.2, c: 22.0, fiber: 1.2, ca: 7,   fe: 0.4, vc: 8,   na: 1, tags: ['veg','vegan'], aller: [], part: '一根' },
  { id: 'apple',     name: '苹果',        cat: 'fruit', kcal: 53,  p: 0.2, f: 0.2, c: 13.5, fiber: 1.7, ca: 4,   fe: 0.3, vc: 3,   na: 2, tags: ['veg','vegan','lowGI'], aller: [], part: '一个' },
  { id: 'orange',    name: '橙子',        cat: 'fruit', kcal: 48,  p: 0.8, f: 0.2, c: 11.1, fiber: 0.6, ca: 20,  fe: 0.4, vc: 33,  na: 1, tags: ['veg','vegan','lowGI'], aller: [], part: '一个' },
  { id: 'kiwi',      name: '猕猴桃',      cat: 'fruit', kcal: 61,  p: 1.1, f: 0.5, c: 14.5, fiber: 2.6, ca: 27,  fe: 1.2, vc: 62,  na: 3, tags: ['veg','vegan','lowGI'], aller: [], part: '一个' },
  { id: 'avocado',   name: '牛油果',      cat: 'fruit', kcal: 160, p: 2.0, f: 14.7, c: 8.5, fiber: 6.7, ca: 12,  fe: 0.6, vc: 10,  na: 7, tags: ['veg','vegan','lowGI'], aller: [], part: '半个' },

  /* ============ 坚果与油脂 ============ */
  { id: 'almond',    name: '巴旦木',      cat: 'fat', kcal: 578, p: 21.0, f: 50.0, c: 20.0, fiber: 12.5, ca: 264, fe: 3.7, vc: 0, na: 1,   tags: ['veg','vegan'], aller: ['nuts'], part: '一小把' },
  { id: 'walnut',    name: '核桃仁',      cat: 'fat', kcal: 646, p: 14.9, f: 58.8, c: 19.1, fiber: 9.5,  ca: 56,  fe: 2.7, vc: 1, na: 6,   tags: ['veg','vegan'], aller: ['nuts'], part: '两枚' },
  { id: 'chias',     name: '奇亚籽',      cat: 'fat', kcal: 486, p: 16.5, f: 30.7, c: 42.1, fiber: 34.4, ca: 631, fe: 7.7, vc: 1.6, na: 16, tags: ['veg','vegan'], aller: [], part: '一勺' },
  { id: 'oliveoil',  name: '橄榄油',      cat: 'fat', kcal: 899, p: 0,    f: 99.9, c: 0,   fiber: 0,    ca: 1,   fe: 0.4, vc: 0,   na: 2,  tags: ['veg','vegan'], aller: [], part: '一勺' },
  { id: 'sesame',    name: '芝麻酱',      cat: 'fat', kcal: 618, p: 17.0, f: 52.0, c: 16.0, fiber: 6.0,  ca: 1170, fe: 10.0, vc: 0, na: 30,  tags: ['veg','vegan'], aller: ['sesame'], part: '一小勺' }
];

/* 每日推荐摄入量（成人参考值，用于营养达标率计算）
   蛋白质按体重(g/kg)动态计算，故此处只放固定值项 */
window.NUTRITION_REF = {
  fiber: { value: 25,  unit: 'g',  name: '膳食纤维', ref: '中国居民膳食指南 ≥25g' },
  ca:    { value: 800, unit: 'mg', name: '钙',       ref: '成人 RNI 800mg' },
  fe:    { value: 15,  unit: 'mg', name: '铁',       ref: '女性 RNI 20mg / 男性 12mg' },
  vc:    { value: 100, unit: 'mg', name: '维生素C',  ref: '成人 RNI 100mg' },
  na:    { value: 2000, unit: 'mg', name: '钠',      ref: '建议 <2000mg' }
};

window.ALLERGEN_LABEL = {
  dairy: '乳制品', egg: '蛋类', seafood: '水产', nuts: '坚果', gluten: '麸质', soy: '大豆', sesame: '芝麻'
};
