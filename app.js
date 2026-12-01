/* =====================================================================
   PROTOTIPO ESTÁTICO — 5 REPORTES ID STOCK
   Solo pinta la estructura de cada reporte con datos de ejemplo.
   Interacción activa únicamente: pestañas de reportes y las 4 vistas de R1.
   Filtros, botones y selectores son solo visuales (sin funcionamiento).
   Estilo wireframe en escala de grises (colores representativos).
   ===================================================================== */

const STATE = {
  activeReport: 'r1',
  r1View: 'global'
};

// Rango que muestra R3 en este prototipo (periodo "Mensual")
const R3_RANGE = { from: '2026-11-01', to: '2026-11-30' };

// Rangos cerrados de antigüedad (en días). El último, "≤10", agrupa el producto reciente
// para que cada renglón cuadre contra la columna de Tráileres.
const AGING_BUCKETS = [
  { key: 'gt120', label: '>120', sub: '>120d',   min: 121, max: 9999, cls: 'th-group-danger' },
  { key: 'gt100', label: '>100', sub: '101–120', min: 101, max: 120,  cls: 'th-group-danger' },
  { key: 'gt80',  label: '>80',  sub: '81–100',  min: 81,  max: 100,  cls: 'th-group-warning' },
  { key: 'gt60',  label: '>60',  sub: '61–80',   min: 61,  max: 80,   cls: 'th-group-warning' },
  { key: 'gt40',  label: '>40',  sub: '41–60',   min: 41,  max: 60,   cls: 'th-group-primary' },
  { key: 'gt30',  label: '>30',  sub: '31–40',   min: 31,  max: 40,   cls: 'th-group-primary' },
  { key: 'gt20',  label: '>20',  sub: '21–30',   min: 21,  max: 30,   cls: 'th-group-primary' },
  { key: 'gt10',  label: '>10',  sub: '11–20',   min: 11,  max: 20,   cls: 'th-group-primary' },
  { key: 'le10',  label: '≤10',  sub: '0–10',    min: 0,   max: 10,   cls: 'th-group-fresh' }
];

const PRIMARY_COLOR = '#999999';

const fmtInt = (n) => Math.round(n).toLocaleString('es-MX');
const fmtDec = (n, d = 2) => Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtTrucks = (n) => n === 0 ? '—' : fmtDec(n, 2);
const muted = (txt, size = '0.7rem') => `<span class="muted" style="font-size:${size}">${txt}</span>`;
const unitSub = (txt) => `<span class="muted" style="font-size:0.8rem;font-weight:600">${txt}</span>`;

function toTrucks(lot) {
  return lot.packing === 'Caja'
    ? lot.units / DEMO_DATA.CONVERSION.CAJAS_POR_CAMION
    : lot.units / DEMO_DATA.CONVERSION.BULTOS_POR_CAMION;
}

// =====================================================================
// NAVEGACIÓN (única interacción, junto con las vistas de R1)
// =====================================================================
function switchReport(reportId) {
  STATE.activeReport = reportId;
  document.querySelectorAll('.report-section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-' + reportId).classList.add('active');
  document.querySelectorAll('.report-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.report === reportId);
  });
  window.scrollTo({ top: 0 });
}

// =====================================================================
// REPORTE 1 · INVENTARIO (4 VISTAS)
// =====================================================================
function setR1View(view) {
  STATE.r1View = view;
  document.querySelectorAll('#r1ViewSelector .seg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === view);
  });
  renderR1();
}

function renderR1() {
  const allLots = DEMO_DATA.inventoryLots;
  const sumT = (arr) => arr.reduce((a, b) => a + toTrucks(b), 0);
  document.getElementById('r1CntGlobal').textContent   = `${fmtDec(sumT(allLots), 1)} cam.`;
  document.getElementById('r1CntTransito').textContent = `${fmtDec(sumT(allLots.filter(x => x.stage === 'transito')), 1)} cam.`;
  document.getElementById('r1CntPatio').textContent    = `${fmtDec(sumT(allLots.filter(x => x.stage === 'patio')), 1)} cam.`;
  document.getElementById('r1CntPlanta').textContent   = `${fmtDec(sumT(allLots.filter(x => x.stage === 'planta')), 1)} cam.`;

  const lots = STATE.r1View === 'global' ? allLots : allLots.filter(l => l.stage === STATE.r1View);
  const viewNames = {
    global: 'Vista Global (Tránsito + Patio + Planta)',
    transito: 'En Tránsito (unidades por camión en camino)',
    patio: 'En Patio (unidades que ya arribaron)',
    planta: 'En Planta (tarimas de producto sucio + inventario lavado)'
  };
  document.getElementById('r1TableTitle').textContent = `Matriz de Inventario — ${viewNames[STATE.r1View]}`;

  const classOrder = ['Primeras', 'Terceritas', 'Cuartas', 'Tamal', 'Quintas'];
  const totalCamiones = sumT(lots);
  document.getElementById('r1HeaderTotal').textContent = fmtDec(totalCamiones, 2);

  const kpiCards = [
    `<div class="kpi-card kpi-dark">
      <span class="kpi-label">Total Camiones</span>
      <span class="kpi-value">${fmtDec(totalCamiones, 2)}</span>
      <span class="kpi-sub">${fmtInt(lots.filter(x => x.packing === 'Caja').reduce((a, b) => a + b.units, 0))} cajas · ${fmtInt(lots.filter(x => x.packing === 'Arpilla').reduce((a, b) => a + b.units, 0))} arpillas</span>
    </div>`
  ];
  const cardStyles = { Primeras: '', Terceritas: 'kpi-purple', Cuartas: 'kpi-warning', Tamal: 'kpi-success', Quintas: 'kpi-danger' };
  classOrder.forEach(c => {
    const sub = lots.filter(x => x.classification === c);
    const tr = sumT(sub);
    const fianaTr = sumT(sub.filter(x => x.variety === 'Fianna'));
    kpiCards.push(`
      <div class="kpi-card ${cardStyles[c]}">
        <span class="kpi-label">${c}</span>
        <span class="kpi-value">${fmtDec(tr, 2)} ${unitSub('cam.')}</span>
        <span class="kpi-sub">Vars: ${fmtDec(tr - fianaTr, 2)} · Fiannas: ${fmtDec(fianaTr, 2)}</span>
      </div>
    `);
  });
  document.getElementById('r1KpiGrid').innerHTML = kpiCards.join('');

  const emptyBuckets = () => {
    const o = {};
    AGING_BUCKETS.forEach(b => o[b.key] = { vars: 0, fiana: 0 });
    return o;
  };

  const grouped = {};
  lots.forEach(l => {
    if (!grouped[l.classification]) grouped[l.classification] = {};
    if (!grouped[l.classification][l.size]) {
      grouped[l.classification][l.size] = { cajas: 0, arpillas: 0, camiones: 0, buckets: emptyBuckets() };
    }
    const row = grouped[l.classification][l.size];
    const t = toTrucks(l);
    if (l.packing === 'Caja') row.cajas += l.units; else row.arpillas += l.units;
    row.camiones += t;

    const bucket = AGING_BUCKETS.find(b => l.days >= b.min && l.days <= b.max);
    if (bucket) {
      if (l.variety === 'Fianna') row.buckets[bucket.key].fiana += t;
      else row.buckets[bucket.key].vars += t;
    }
  });

  const totalCols = 4 + AGING_BUCKETS.length * 2;
  let html = `<thead>
    <tr>
      <th rowspan="2" class="sticky-col-1">Clasificación / Tamaño</th>
      <th rowspan="2" class="num">Cajas<br>${muted('(unids)', '11px')}</th>
      <th rowspan="2" class="num">Arpillas<br>${muted('(unids)', '11px')}</th>
      <th rowspan="2" class="num">Tráileres<br>${muted('(camiones)', '11px')}</th>
      ${AGING_BUCKETS.map(b => `<th colspan="2" class="${b.cls}" title="Rango cerrado: ${b.sub} días">${b.label} días</th>`).join('')}
    </tr>
    <tr>
      ${AGING_BUCKETS.map(() => `<th class="num th-sub-vars">Vars</th><th class="num th-sub-fiana">Fiannas</th>`).join('')}
    </tr>
  </thead><tbody>`;

  const grand = { cajas: 0, arpillas: 0, camiones: 0, buckets: emptyBuckets() };
  const bucketCells = (bk) => AGING_BUCKETS.map(b =>
    `<td class="num">${fmtTrucks(bk[b.key].vars)}</td><td class="num td-fiana">${fmtTrucks(bk[b.key].fiana)}</td>`).join('');

  classOrder.forEach(cls => {
    if (!grouped[cls]) return;
    const subTotal = { cajas: 0, arpillas: 0, camiones: 0, buckets: emptyBuckets() };

    html += `<tr class="row-group-header"><td class="sticky-col-1" colspan="${totalCols}">${cls}</td></tr>`;

    Object.keys(grouped[cls]).forEach(sz => {
      const r = grouped[cls][sz];
      subTotal.cajas += r.cajas; subTotal.arpillas += r.arpillas; subTotal.camiones += r.camiones;
      grand.cajas += r.cajas; grand.arpillas += r.arpillas; grand.camiones += r.camiones;
      AGING_BUCKETS.forEach(b => {
        subTotal.buckets[b.key].vars += r.buckets[b.key].vars; subTotal.buckets[b.key].fiana += r.buckets[b.key].fiana;
        grand.buckets[b.key].vars += r.buckets[b.key].vars;    grand.buckets[b.key].fiana += r.buckets[b.key].fiana;
      });

      html += `<tr>
        <td class="sticky-col-1" style="padding-left:20px">${cls} · <span class="badge-size">${sz}</span></td>
        <td class="num">${r.cajas ? fmtInt(r.cajas) : '—'}</td>
        <td class="num">${r.arpillas ? fmtInt(r.arpillas) : '—'}</td>
        <td class="num fw-bold">${fmtDec(r.camiones, 2)}</td>
        ${bucketCells(r.buckets)}
      </tr>`;
    });

    html += `<tr class="row-subtotal">
      <td class="sticky-col-1">Subtotal ${cls}</td>
      <td class="num">${fmtInt(subTotal.cajas)}</td>
      <td class="num">${fmtInt(subTotal.arpillas)}</td>
      <td class="num">${fmtDec(subTotal.camiones, 2)}</td>
      ${bucketCells(subTotal.buckets)}
    </tr>`;
  });

  html += `<tr class="row-totals">
    <td class="sticky-col-1">TOTAL GENERAL</td>
    <td class="num">${fmtInt(grand.cajas)}</td>
    <td class="num">${fmtInt(grand.arpillas)}</td>
    <td class="num">${fmtDec(grand.camiones, 2)}</td>
    ${bucketCells(grand.buckets)}
  </tr></tbody>`;
  document.getElementById('r1Table').innerHTML = html;
}

// =====================================================================
// REPORTE 2 · INVENTARIO FIFO
// =====================================================================
function renderR2() {
  const rows = DEMO_DATA.fifoRows.slice().sort((a, b) => b.days - a.days);

  document.getElementById('r2HeaderCount').textContent = rows.length;

  const critCnt = rows.filter(r => r.days > 30).length;
  const warnCnt = rows.filter(r => r.days >= 15 && r.days <= 30).length;
  const maxDays = rows.length ? rows[0].days : 0;
  const totalBoxes = rows.filter(r => r.packing === 'Cajas').reduce((a, b) => a + b.qty, 0);
  const totalBags  = rows.filter(r => r.packing === 'Bultos').reduce((a, b) => a + b.qty, 0);

  document.getElementById('r2KpiGrid').innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Partidas en Planta</span>
      <span class="kpi-value">${rows.length}</span>
      <span class="kpi-sub">Ordenadas de mayor a menor antigüedad</span>
    </div>
    <div class="kpi-card kpi-danger">
      <span class="kpi-label">Prioridad Alta (&gt; 30 días)</span>
      <span class="kpi-value">${critCnt}</span>
      <span class="kpi-sub">Máxima antigüedad: ${maxDays} días</span>
    </div>
    <div class="kpi-card kpi-warning">
      <span class="kpi-label">Seguimiento (15–30 días)</span>
      <span class="kpi-value">${warnCnt}</span>
      <span class="kpi-sub">Programar lavado próximo</span>
    </div>
    <div class="kpi-card kpi-dark">
      <span class="kpi-label">Volumen Visible</span>
      <span class="kpi-value">${fmtInt(totalBoxes)} ${unitSub('cajas')}</span>
      <span class="kpi-sub">+ ${fmtInt(totalBags)} bultos en cuartos fríos</span>
    </div>
  `;

  let html = `<thead>
    <tr>
      <th class="center">#</th>
      <th>Agricultor</th>
      <th>Remisión</th>
      <th>Clasificación</th>
      <th>Tamaño</th>
      <th>Variedad</th>
      <th class="num">% Primera</th>
      <th>Embalaje</th>
      <th class="num">Cantidad</th>
      <th>Cuarto Frío (CF)</th>
      <th class="center">Salida de Campo</th>
      <th class="center">Días Inventario</th>
    </tr>
  </thead><tbody>`;

  rows.forEach((r, idx) => {
    const rowCls = r.days > 30 ? 'row-danger' : r.days >= 15 ? 'row-warning' : 'row-ok';
    const badgeCls = r.days > 30 ? 'status-danger' : r.days >= 15 ? 'status-warning' : 'status-ok';
    const cfHtml = r.coldRooms.map(c => `<span class="trip-badge">${c}</span>`).join('');
    const varBadge = r.variety === 'Fianna'
      ? `<span class="badge-variety-fiana">Fianna</span>`
      : `<span class="badge-variety">${r.variety}</span>`;

    html += `<tr class="${rowCls}">
      <td class="center fw-bold">${idx + 1}</td>
      <td class="fw-bold">${r.farmer}</td>
      <td>
        <span class="remision-text">${r.remission}</span>
        ${r.split ? '<span class="remission-split-tag" title="Remisión separada en varios renglones por tamaño/clasificación">Desglosada</span>' : ''}
      </td>
      <td>${r.classification}</td>
      <td><span class="badge-size">${r.size}</span></td>
      <td>${varBadge}</td>
      <td class="num fw-bold">${r.pctFirst}%</td>
      <td>${r.packing}</td>
      <td class="num fw-bold">${fmtInt(r.qty)}</td>
      <td>${cfHtml}</td>
      <td class="center">${r.fieldExitDate}</td>
      <td class="center"><span class="status-badge ${badgeCls}">${r.days} días</span></td>
    </tr>`;
  });

  html += '</tbody>';
  document.getElementById('r2Table').innerHTML = html;
}

// =====================================================================
// REPORTE 3 · FILL RATE
// =====================================================================
function renderR3CustomerChips() {
  const customers = [...new Set(DEMO_DATA.fillRateOrders.map(o => o.customer))];
  document.getElementById('r3CustomerChips').innerHTML =
    `<span class="chip-btn active">Todos</span>` +
    customers.map(c => `<span class="chip-btn">${c}</span>`).join('');
}

function renderR3() {
  const orders = DEMO_DATA.fillRateOrders.filter(o => o.date >= R3_RANGE.from && o.date <= R3_RANGE.to);

  const kgReq = orders.reduce((a, b) => a + b.kgReq, 0);
  const kgDel = orders.reduce((a, b) => a + b.kgDel, 0);
  const kgMiss = kgReq - kgDel;
  const unReq = orders.reduce((a, b) => a + b.unitsReq, 0);
  const unDel = orders.reduce((a, b) => a + b.unitsDel, 0);
  const frPct = kgReq > 0 ? (kgDel / kgReq) * 100 : 0;
  const notSentCnt = orders.filter(o => o.status === 'No enviado').length;
  const partialCnt = orders.filter(o => o.status === 'Parcial').length;

  document.getElementById('r3KpiGrid').innerHTML = `
    <div class="kpi-card ${frPct >= 95 ? 'kpi-success' : frPct >= 85 ? 'kpi-warning' : 'kpi-danger'}">
      <span class="kpi-label">Fill Rate General (Kg)</span>
      <span class="kpi-value">${fmtDec(frPct, 1)}%</span>
      <span class="kpi-sub">Meta operativa: >= 95.0%</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Kg Surtidos / Solicitados</span>
      <span class="kpi-value">${fmtInt(kgDel)} ${unitSub('kg')}</span>
      <span class="kpi-sub">De ${fmtInt(kgReq)} kg (${fmtInt(unDel)} / ${fmtInt(unReq)} unids)</span>
    </div>
    <div class="kpi-card kpi-danger">
      <span class="kpi-label">Producto No Entregado</span>
      <span class="kpi-value">${fmtInt(kgMiss)} ${unitSub('kg')}</span>
      <span class="kpi-sub">${fmtInt(unReq - unDel)} unidades faltantes</span>
    </div>
    <div class="kpi-card kpi-warning">
      <span class="kpi-label">Pedidos con Incidencia</span>
      <span class="kpi-value">${partialCnt + notSentCnt} ${unitSub('de ' + orders.length)}</span>
      <span class="kpi-sub">${partialCnt} parciales · ${notSentCnt} no enviados</span>
    </div>
  `;

  // 1. Fill Rate por Cliente
  const byCust = {};
  orders.forEach(o => {
    if (!byCust[o.customer]) byCust[o.customer] = { req: 0, del: 0 };
    byCust[o.customer].req += o.kgReq;
    byCust[o.customer].del += o.kgDel;
  });
  const custArr = Object.entries(byCust)
    .map(([name, v]) => ({ name, pct: v.req ? (v.del / v.req) * 100 : 0 }))
    .sort((a, b) => a.pct - b.pct);

  document.getElementById('r3CustomerBars').innerHTML = custArr.map(c => {
    const col = c.pct >= 95 ? '#b5b5b5' : c.pct >= 85 ? '#6e6e6e' : '#222222';
    return `<div class="bar-row">
      <div class="bar-label">${c.name}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${c.pct.toFixed(1)}%;background:${col}"></div></div>
      <div class="bar-val">${fmtDec(c.pct, 1)}%</div>
    </div>`;
  }).join('');

  // 2. Donut de Faltante por Razón
  const byReason = {};
  orders.filter(o => o.kgReq > o.kgDel).forEach(o => {
    const rName = o.reason || 'Sin especificar';
    if (!byReason[rName]) byReason[rName] = { kg: 0, count: 0 };
    byReason[rName].kg += (o.kgReq - o.kgDel);
    byReason[rName].count += 1;
  });
  const reasonArr = Object.entries(byReason)
    .map(([name, v]) => {
      const cfg = DEMO_DATA.noDeliveryReasons.find(x => x.name === name);
      return { name, kg: v.kg, count: v.count, color: cfg ? cfg.color : '#9a9a9a' };
    })
    .sort((a, b) => b.kg - a.kg);

  const totalMiss = reasonArr.reduce((a, b) => a + b.kg, 0);
  const radius = 60;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const slices = reasonArr.map(r => {
    const len = (r.kg / totalMiss) * circ;
    const seg = `<circle cx="80" cy="80" r="${radius}" fill="none" stroke="${r.color}" stroke-width="22"
      stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"></circle>`;
    offset += len;
    return seg;
  }).join('');

  document.getElementById('r3ReasonDonut').innerHTML = `
    <div class="donut-wrap">
      <svg width="160" height="160" viewBox="0 0 160 160" style="flex-shrink:0">
        ${slices}
        <text x="80" y="76" text-anchor="middle" font-size="15" font-weight="700" fill="#1e293b">${fmtInt(totalMiss)}</text>
        <text x="80" y="93" text-anchor="middle" font-size="11" fill="#6c757d">kg faltantes</text>
      </svg>
      <div class="legend-list">
        ${reasonArr.map(r => `<div class="legend-item">
          <div class="legend-left">
            <span class="legend-dot" style="background:${r.color}"></span>
            <span><strong>${r.name}</strong> <span class="muted">(${r.count})</span></span>
          </div>
          <div class="fw-bold">${fmtDec((r.kg / totalMiss) * 100, 1)}% · ${fmtInt(r.kg)} kg</div>
        </div>`).join('')}
      </div>
    </div>`;

  // 3. Evolución de Causas en el Tiempo (por semana)
  const buckets = {};
  orders.forEach(o => {
    const k = o.week;
    if (!buckets[k]) buckets[k] = {};
    const miss = o.kgReq - o.kgDel;
    if (miss > 0) {
      const rn = o.reason || 'Sin especificar';
      buckets[k][rn] = (buckets[k][rn] || 0) + miss;
    }
  });
  const periodKeys = Object.keys(buckets);
  const maxPeriodKg = Math.max(1000, ...periodKeys.map(k => Object.values(buckets[k]).reduce((a, b) => a + b, 0)));
  const W = 520, H = 195, padL = 42, padB = 32, chartH = H - padB - 16;
  const slotW = (W - padL - 12) / periodKeys.length;
  const barW = Math.min(48, slotW * 0.52);

  let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
  [0, 0.5, 1].forEach(f => {
    const y = 16 + chartH * (1 - f);
    svg += `<line x1="${padL}" y1="${y}" x2="${W - 8}" y2="${y}" stroke="#e9ecef"/>
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6c757d">${fmtInt(maxPeriodKg * f / 1000)}t</text>`;
  });
  periodKeys.forEach((pk, idx) => {
    const x = padL + idx * slotW + (slotW - barW) / 2;
    let yCur = 16 + chartH;
    let tot = 0;
    Object.entries(buckets[pk]).forEach(([rn, kg]) => {
      const cfg = DEMO_DATA.noDeliveryReasons.find(r => r.name === rn);
      const h = (kg / maxPeriodKg) * chartH;
      yCur -= h;
      tot += kg;
      svg += `<rect x="${x}" y="${yCur}" width="${barW}" height="${h}" rx="2" fill="${cfg ? cfg.color : '#9a9a9a'}"></rect>`;
    });
    if (tot > 0) {
      svg += `<text x="${x + barW / 2}" y="${yCur - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">${fmtDec(tot / 1000, 1)}t</text>`;
    }
    svg += `<text x="${x + barW / 2}" y="${H - 11}" text-anchor="middle" font-size="10.5" fill="#495057">${pk}</text>`;
  });
  svg += `</svg>`;
  document.getElementById('r3EvolutionChart').innerHTML = svg;

  // 4. Tabla Causas por Cliente
  const activeReasons = reasonArr.map(r => r.name);
  let cHtml = `<thead><tr><th>Cliente</th>${activeReasons.map(r => `<th class="num" title="${r}">${r.split(' ').slice(0, 2).join(' ')}</th>`).join('')}<th class="num">Total Kg</th></tr></thead><tbody>`;
  const missCusts = [...new Set(orders.filter(o => o.kgReq > o.kgDel).map(o => o.customer))];
  missCusts.forEach(c => {
    let rowTot = 0;
    const cells = activeReasons.map(rn => {
      const kg = orders.filter(o => o.customer === c && o.reason === rn).reduce((a, b) => a + (b.kgReq - b.kgDel), 0);
      rowTot += kg;
      return `<td class="num">${kg ? fmtInt(kg) : '—'}</td>`;
    }).join('');
    cHtml += `<tr><td class="fw-bold">${c}</td>${cells}<td class="num fw-bold text-danger">${fmtInt(rowTot)}</td></tr>`;
  });
  cHtml += '</tbody>';
  document.getElementById('r3CauseByCustomerTable').innerHTML = cHtml;

  // 5. Detalle de Pedidos
  document.getElementById('r3DetailCount').textContent = `${orders.length} pedidos`;
  let dHtml = `<thead><tr>
    <th>Pedido</th><th>Fecha</th><th>Cliente / Destino</th><th>Producto</th>
    <th class="num">Kg Solic.</th><th class="num">Kg Surt.</th><th class="num">Faltante</th>
    <th class="center">Fill Rate</th><th class="center">Estatus</th><th>Razón de No Entrega</th><th>Comentarios</th>
  </tr></thead><tbody>`;
  orders.forEach(o => {
    const miss = o.kgReq - o.kgDel;
    const pct = o.kgReq ? (o.kgDel / o.kgReq) * 100 : 0;
    const stCls = o.status === 'Completo' ? 'status-ok' : o.status === 'Parcial' ? 'status-warning' : 'status-danger';
    const rowCls = o.status === 'Completo' ? 'row-ok' : o.status === 'Parcial' ? 'row-warning' : 'row-danger';
    dHtml += `<tr class="${rowCls}">
      <td class="remision-text">${o.order}</td>
      <td>${o.date}</td>
      <td><strong>${o.customer}</strong><br>${muted(o.destination, '0.72rem')}</td>
      <td>${o.product}</td>
      <td class="num">${fmtInt(o.kgReq)}<br>${muted(fmtInt(o.unitsReq) + ' u.', '0.72rem')}</td>
      <td class="num fw-bold">${fmtInt(o.kgDel)}<br>${muted(fmtInt(o.unitsDel) + ' u.', '0.72rem')}</td>
      <td class="num ${miss > 0 ? 'text-danger fw-bold' : 'muted'}">${miss > 0 ? fmtInt(miss) + ' kg' : '—'}</td>
      <td class="center fw-bold">${fmtDec(pct, 1)}%</td>
      <td class="center"><span class="status-badge ${stCls}">${o.status}</span></td>
      <td>${o.reason ? `<span class="trip-badge">${o.reason}</span>` : '<span class="muted">—</span>'}</td>
      <td style="white-space:normal;min-width:210px;font-size:0.77rem">${o.comments}</td>
    </tr>`;
  });
  dHtml += '</tbody>';
  document.getElementById('r3DetailTable').innerHTML = dHtml;
}

// =====================================================================
// REPORTE 4 · JUSTIFICACIÓN DE LAVADO
// =====================================================================
function computeWashMetrics(r) {
  const kgNetField = r.kgGrossField - r.kgSoil;
  const sumClass = Object.values(r.classes).reduce((a, b) => a + b, 0);
  const diffKg = sumClass - kgNetField;
  const diffPct = kgNetField > 0 ? (diffKg / kgNetField) * 100 : 0;
  const absPct = Math.abs(diffPct);
  const status = absPct <= 1.5 ? 'ok' : absPct <= 3.0 ? 'warn' : 'crit';
  return { kgNetField, sumClass, diffKg, diffPct, status };
}

function renderR4() {
  const rows = DEMO_DATA.washJustificationRows;

  let totNet = 0, totClass = 0, okCnt = 0, alertCnt = 0;
  rows.forEach(r => {
    const m = computeWashMetrics(r);
    totNet += m.kgNetField;
    totClass += m.sumClass;
    if (m.status === 'ok') okCnt++; else alertCnt++;
  });
  const totDiff = totClass - totNet;
  const totDiffPct = totNet > 0 ? (totDiff / totNet) * 100 : 0;

  document.getElementById('r4KpiGrid').innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Kilos Netos de Campo</span>
      <span class="kpi-value">${fmtInt(totNet)} ${unitSub('kg')}</span>
      <span class="kpi-sub">Kilos enviados menos tierra descontada</span>
    </div>
    <div class="kpi-card kpi-success">
      <span class="kpi-label">Suma Clasificaciones</span>
      <span class="kpi-value">${fmtInt(totClass)} ${unitSub('kg')}</span>
      <span class="kpi-sub">Total papa lavada clasificada (sin importes)</span>
    </div>
    <div class="kpi-card ${Math.abs(totDiffPct) <= 1.5 ? 'kpi-success' : Math.abs(totDiffPct) <= 3 ? 'kpi-warning' : 'kpi-danger'}">
      <span class="kpi-label">Diferencia Total (Cuadre)</span>
      <span class="kpi-value">${totDiff >= 0 ? '+' : ''}${fmtInt(totDiff)} kg</span>
      <span class="kpi-sub">${totDiffPct >= 0 ? '+' : ''}${fmtDec(totDiffPct, 2)}% contra kilos netos</span>
    </div>
    <div class="kpi-card kpi-dark">
      <span class="kpi-label">Estado de Remisiones</span>
      <span class="kpi-value">${okCnt} OK / ${alertCnt} Revisión</span>
      <span class="kpi-sub">Tolerancia visual: &lt;= 1.5% cuadra · &lt;= 3% revisar</span>
    </div>
  `;

  // Orden: datos de la remisión → bloque de cuadre (Kg netos · Suma · Diferencia · Cuadre) → clasificaciones
  const cols = DEMO_DATA.washClassKeys;
  let html = `<thead><tr>
    <th class="sticky-col-1">Día Lavado / Remisión</th>
    <th>Agricultor</th>
    <th>Tamaño / Var.</th>
    <th>Lavado</th>
    <th class="num">Kg Campo<br>${muted('(- Tierra)', '0.7rem')}</th>
    <th class="num td-neto-recv">Kg Netos<br>Campo</th>
    <th class="num td-wash-sum">Suma<br>Clasif.</th>
    <th class="num">Diferencia<br>(Kg / %)</th>
    <th class="center">Cuadre</th>
    ${cols.map((c, i) => `<th class="num${i === 0 ? ' col-class-start' : ''}">${c.label}</th>`).join('')}
  </tr></thead><tbody>`;

  rows.forEach(r => {
    const m = computeWashMetrics(r);
    const rowCls = m.status === 'ok' ? 'row-ok' : m.status === 'warn' ? 'row-warning' : 'row-danger';
    const badge = m.status === 'ok'
      ? '<span class="status-badge status-ok">Cuadra</span>'
      : m.status === 'warn'
        ? '<span class="status-badge status-warning">Revisar</span>'
        : '<span class="status-badge status-danger">Descuadre</span>';

    const classCells = cols.map((c, i) => {
      const kg = r.classes[c.key] || 0;
      const pct = m.kgNetField ? (kg / m.kgNetField) * 100 : 0;
      return `<td class="num${i === 0 ? ' col-class-start' : ''}">${fmtInt(kg)}<br>${muted(fmtDec(pct, 1) + '%')}</td>`;
    }).join('');

    html += `<tr class="${rowCls}">
      <td class="sticky-col-1">
        <span class="remision-text">${r.remission}</span><br>
        ${muted('Turno del ' + r.washDay + ' · ' + r.shiftStart, '0.72rem')}
      </td>
      <td class="fw-bold">${r.farmer}</td>
      <td><span class="badge-size">${r.size}</span> <span class="${r.variety === 'Fianna' ? 'badge-variety-fiana' : 'badge-variety'}">${r.variety}</span></td>
      <td>${r.containersWashed}</td>
      <td class="num td-recv">${fmtInt(r.kgGrossField)}<br>${muted('-' + fmtInt(r.kgSoil) + ' kg tierra (' + fmtDec(r.soilPct, 1) + '%)')}</td>
      <td class="num td-neto-recv">${fmtInt(m.kgNetField)}</td>
      <td class="num td-wash-sum">${fmtInt(m.sumClass)}<br>${muted(fmtDec((m.sumClass / m.kgNetField) * 100, 1) + '%')}</td>
      <td class="num fw-bold ${m.status === 'ok' ? 'text-success' : m.status === 'warn' ? 'text-warning' : 'text-danger'}">
        ${m.diffKg >= 0 ? '+' : ''}${fmtInt(m.diffKg)} kg<br>
        <span style="font-size:0.72rem">${m.diffPct >= 0 ? '+' : ''}${fmtDec(m.diffPct, 2)}%</span>
      </td>
      <td class="center">${badge}</td>
      ${classCells}
    </tr>`;
  });

  html += '</tbody>';
  document.getElementById('r4Table').innerHTML = html;
}

// =====================================================================
// REPORTE 5 · RENDIMIENTO POR HORA DE LAVADO
// =====================================================================
function renderR5() {
  const rows = DEMO_DATA.performanceRows;

  const totTons = rows.reduce((a, b) => a + b.kgWashed / 1000, 0);
  const totHrs  = rows.reduce((a, b) => a + b.totalHrs, 0);
  const effHrs  = rows.reduce((a, b) => a + b.effHrs, 0);
  const avgTh   = effHrs > 0 ? totTons / effHrs : 0;
  const utilPct = totHrs > 0 ? (effHrs / totHrs) * 100 : 0;

  document.getElementById('r5KpiGrid').innerHTML = `
    <div class="kpi-card ${avgTh >= 12 ? 'kpi-success' : 'kpi-warning'}">
      <span class="kpi-label">Rendimiento Promedio</span>
      <span class="kpi-value">${fmtDec(avgTh, 2)} <span style="font-size:0.85rem;font-weight:700;color:var(--text-muted)">t/h</span></span>
      <span class="kpi-sub">Toneladas lavadas / horas efectivas (Meta 12.0 t/h)</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Toneladas Lavadas</span>
      <span class="kpi-value">${fmtDec(totTons, 1)} ${unitSub('t')}</span>
      <span class="kpi-sub">${fmtInt(totTons * 1000)} kg procesados en ${rows.length} remisiones</span>
    </div>
    <div class="kpi-card kpi-purple">
      <span class="kpi-label">Horas Efectivas / Totales</span>
      <span class="kpi-value">${fmtDec(effHrs, 1)} <span style="font-size:0.85rem;font-weight:600;color:var(--text-muted)">/ ${fmtDec(totHrs, 1)} h</span></span>
      <span class="kpi-sub">Aprovechamiento de línea: ${fmtDec(utilPct, 1)}%</span>
    </div>
    <div class="kpi-card kpi-dark">
      <span class="kpi-label">Turnos Activos Config.</span>
      <span class="kpi-value">${DEMO_DATA.shiftConfigs.filter(s => s.active).length}</span>
      <span class="kpi-sub">Cálculo automático desde configuración Web</span>
    </div>
  `;

  // Gráfica de tendencia por día
  const byDay = {};
  rows.forEach(r => {
    if (!byDay[r.date]) byDay[r.date] = { tons: 0, eff: 0 };
    byDay[r.date].tons += r.kgWashed / 1000;
    byDay[r.date].eff += r.effHrs;
  });
  const series = Object.entries(byDay).sort().map(([d, v]) => ({
    label: d.slice(5),
    curr: v.eff ? v.tons / v.eff : 0,
    prev: v.eff ? (v.tons / v.eff) * 0.94 : 0
  }));

  const W = 520, H = 210, padL = 38, padB = 34, chartH = H - padB - 20;
  const maxVal = 15;
  const slotW = (W - padL - 12) / series.length;
  const bw = Math.min(24, slotW * 0.34);
  const targetY = 20 + chartH * (1 - 12 / maxVal);

  let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
  [0, 5, 10, 15].forEach(v => {
    const y = 20 + chartH * (1 - v / maxVal);
    svg += `<line x1="${padL}" y1="${y}" x2="${W - 8}" y2="${y}" stroke="#e9ecef"/>
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#6c757d">${v}</text>`;
  });
  svg += `<line x1="${padL}" y1="${targetY}" x2="${W - 8}" y2="${targetY}" stroke="#222" stroke-width="1.5" stroke-dasharray="5 4"/>`;

  series.forEach((p, idx) => {
    const cx = padL + idx * slotW + slotW / 2;
    const hPrev = (p.prev / maxVal) * chartH;
    const hCurr = (p.curr / maxVal) * chartH;
    const colCurr = p.curr >= 12 ? '#333333' : PRIMARY_COLOR;
    svg += `
      <rect x="${cx - bw - 2}" y="${20 + chartH - hPrev}" width="${bw}" height="${hPrev}" rx="2" fill="#dddddd" stroke="#bbb"></rect>
      <rect x="${cx + 2}" y="${20 + chartH - hCurr}" width="${bw}" height="${hCurr}" rx="2" fill="${colCurr}"></rect>
      <text x="${cx + 2 + bw / 2}" y="${20 + chartH - hCurr - 5}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">${fmtDec(p.curr, 1)}</text>
      <text x="${cx}" y="${H - 11}" text-anchor="middle" font-size="10.5" fill="#495057">${p.label}</text>
    `;
  });
  svg += `</svg>
    <div style="display:flex;gap:16px;justify-content:center;font-size:0.78rem;margin-top:4px;color:var(--text-muted)">
      <span><span class="legend-dot" style="display:inline-block;background:${PRIMARY_COLOR};margin-right:5px"></span>Periodo actual (oscuro si &gt;= 12 t/h)</span>
      <span><span class="legend-dot" style="display:inline-block;background:#dddddd;border:1px solid #bbb;margin-right:5px"></span>Periodo anterior</span>
      <span><span style="display:inline-block;width:16px;border-top:2px dashed #222;vertical-align:middle;margin-right:5px"></span>Meta 12.0 t/h</span>
    </div>`;
  document.getElementById('r5TrendChart').innerHTML = svg;

  // Comparativo por responsable
  const byResp = {};
  rows.forEach(r => {
    const k = r.responsible;
    if (!byResp[k]) byResp[k] = { tons: 0, eff: 0, tot: 0, cnt: 0 };
    byResp[k].tons += r.kgWashed / 1000;
    byResp[k].eff += r.effHrs;
    byResp[k].tot += r.totalHrs;
    byResp[k].cnt += 1;
  });
  document.getElementById('r5ShiftComparison').innerHTML = Object.entries(byResp).map(([k, v]) => {
    const th = v.eff ? v.tons / v.eff : 0;
    const pct = Math.min(100, (th / 15) * 100);
    const col = th >= 12 ? '#333333' : PRIMARY_COLOR;
    return `<div style="padding:11px 13px;border:1px solid var(--border-color);border-radius:8px;margin-bottom:10px;background:var(--bg-light)">
      <div class="flex-between mb-2">
        <div>
          <div class="fw-bold">${k}</div>
          <div class="muted" style="font-size:0.77rem">${fmtDec(v.tons, 1)} t lavadas · ${fmtDec(v.eff, 1)} hrs efectivas / ${fmtDec(v.tot, 1)} hrs totales (${v.cnt} remisiones)</div>
        </div>
        <span class="status-badge ${th >= 12 ? 'status-ok' : 'status-warning'}" style="font-size:0.82rem">${fmtDec(th, 2)} t/h</span>
      </div>
      <div class="bar-track" style="height:8px"><div class="bar-fill" style="width:${pct}%;background:${col}"></div></div>
    </div>`;
  }).join('');

  // Tabla detalle: turno configurado (Turno 1 / Turno 2) + folio del turno abierto en la app
  let html = `<thead><tr>
    <th>Fecha</th><th>Turno</th><th>Responsable</th><th>Remisión</th><th>Agricultor</th>
    <th>Variedad / Tamaño</th><th class="center">Inicio – Fin</th>
    <th class="num">Hrs Totales</th><th class="num">Hrs Efectivas</th>
    <th class="num">Lavado (t / kg)</th><th class="num">Rendimiento (t/h)</th>
  </tr></thead><tbody>`;
  rows.forEach(r => {
    const tons = r.kgWashed / 1000;
    const th = r.effHrs ? tons / r.effHrs : 0;
    const badgeCls = th >= 12 ? 'status-ok' : th >= 10.5 ? 'status-warning' : 'status-danger';
    const rowCls = th >= 12 ? 'row-ok' : th >= 10.5 ? 'row-warning' : 'row-danger';
    html += `<tr class="${rowCls}">
      <td class="fw-bold">${r.date}</td>
      <td><strong>${r.shift}</strong><br>${muted('Folio #' + r.shiftId, '0.72rem')}</td>
      <td>${r.responsible}</td>
      <td class="remision-text">${r.remission}</td>
      <td>${r.farmer}</td>
      <td><span class="${r.variety === 'Fianna' ? 'badge-variety-fiana' : 'badge-variety'}">${r.variety}</span> <span class="badge-size">${r.size}</span></td>
      <td class="center">${r.start} – ${r.end}</td>
      <td class="num">${fmtDec(r.totalHrs, 2)} h</td>
      <td class="num fw-bold">${fmtDec(r.effHrs, 2)} h</td>
      <td class="num"><strong>${fmtDec(tons, 2)} t</strong><br>${muted(fmtInt(r.kgWashed) + ' kg', '0.72rem')}</td>
      <td class="num"><span class="status-badge ${badgeCls}">${fmtDec(th, 2)} t/h</span></td>
    </tr>`;
  });
  html += '</tbody>';
  document.getElementById('r5Table').innerHTML = html;
}

// =====================================================================
// INICIALIZACIÓN (solo llena las opciones visibles de los filtros)
// =====================================================================
function populateFilterSelects() {
  const farmers = [...new Set([
    ...DEMO_DATA.inventoryLots.map(l => l.farmer),
    ...DEMO_DATA.fifoRows.map(r => r.farmer),
    ...DEMO_DATA.washJustificationRows.map(r => r.farmer)
  ])].sort();
  ['r1Farmer', 'r2Farmer', 'r4Farmer'].forEach(id => {
    document.getElementById(id).innerHTML =
      `<option value="">Todos</option>` + farmers.map(f => `<option value="${f}">${f}</option>`).join('');
  });

  document.getElementById('r3Reason').innerHTML = `<option value="">Todas</option>` +
    DEMO_DATA.noDeliveryReasons.map(r => `<option value="${r.name}">${r.name}</option>`).join('');

  // Turnos configurados en Web (no los folios de cada turno abierto)
  document.getElementById('r5Shift').innerHTML = `<option value="">Todos</option>` +
    DEMO_DATA.shiftConfigs.map(s => `<option value="${s.name}">${s.name} (${s.start}–${s.end})</option>`).join('');

  const resps = [...new Set(DEMO_DATA.performanceRows.map(r => r.responsible))].sort();
  document.getElementById('r5Responsible').innerHTML = `<option value="">Todos</option>` +
    resps.map(r => `<option value="${r}">${r}</option>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  populateFilterSelects();
  renderR3CustomerChips();
  renderR1();
  renderR2();
  renderR3();
  renderR4();
  renderR5();
});
