// 临时校验脚本：抽取 HTML 内嵌 JS 的数据与函数，校验排期逻辑
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/长白山延吉4日时间线.html', 'utf8');
const m = html.match(/<script>([\s\S]*)<\/script>/);
if (!m) { console.log('未找到 script'); process.exit(1); }

// DOM 桩
const stubEl = () => ({
  style: { setProperty() {} },
  classList: { add() {} },
  set className(v) {}, get className() { return ''; },
  set innerHTML(v) {}, get innerHTML() { return ''; },
  set textContent(v) {},
  set title(v) {},
  querySelector: () => stubEl(),
  appendChild() {},
});
global.document = { getElementById: () => stubEl(), createElement: () => stubEl() };

// 在 eval 作用域内追加校验代码
const checks = `
;(function(){
  const toH2 = s => { const p = s.split(':').map(Number); return p[0] + p[1]/60; };
  let errs = [];
  DAYS.forEach(day => {
    let prevEnd = -1;
    day.items.forEach((it, i) => {
      const s = toH2(it.s), e = toH2(it.e);
      if (e <= s) errs.push('D' + day.n + ' 第' + (i+1) + '项 结束早于开始: ' + it.s + '-' + it.e + ' ' + it.t);
      if (s < prevEnd) errs.push('D' + day.n + ' 第' + (i+1) + '项 与上一项时间重叠: ' + it.t);
      if (!CATS[it.c]) errs.push('D' + day.n + ' 未知类别: ' + it.c);
      if (s < START || e > END) errs.push('D' + day.n + ' 超出时间轴范围: ' + it.t);
      prevEnd = e;
    });
    console.log('D' + day.n + ' [' + day.date + '] ' + day.items.length + '项, ' +
      day.items[0].s + ' → ' + day.items[day.items.length-1].e + ', 跨度 ' +
      (toH2(day.items[day.items.length-1].e) - toH2(day.items[0].s)).toFixed(2) + 'h');
  });
  if (errs.length) console.log('发现问题:');
  errs.forEach(x => console.log('  ' + x));
  if (!errs.length) console.log('✓ 无重叠、无倒挂、类别合法、均在时间轴范围内');
  const f = DAYS[3].items.find(x => x.t.includes('DEMO02'));
  const f1 = DAYS[0].items.find(x => x.t.includes('DEMO01'));
  console.log('DEMO01 时长=' + (toH2(f1.e)-toH2(f1.s)).toFixed(2) + 'h → ' + ((toH2(f1.e)-toH2(f1.s))*PXH) + 'px');
  console.log('DEMO02 时长=' + (toH2(f.e)-toH2(f.s)).toFixed(2) + 'h → ' + ((toH2(f.e)-toH2(f.s))*PXH) + 'px');
  const taxi = DAYS[0].items.find(x => x.c === 'taxi');
  console.log('对照: D1 打车 45min → ' + ((toH2(taxi.e)-toH2(taxi.s))*PXH) + 'px（等比成立）');
  console.log('跨日 fmtT: 24:45→' + fmtT('24:45') + '  25:00→' + fmtT('25:00'));
})();
`;
eval(m[1] + checks);
