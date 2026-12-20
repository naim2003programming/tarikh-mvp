/* =========================================================
   TARIKH (তারিখ) — FRONTEND APPLICATION ENGINE
   Multi-Calendar Sync + Live Studio + Full-Stack REST API
   ========================================================= */

const state = {
  token: localStorage.getItem('tarikh_token') || null,
  user: JSON.parse(localStorage.getItem('tarikh_user') || 'null'),
  photos: [],
  meta: null,
  selectedPhoto: null,
  customImageDataUrl: null,
  language: 'Hybrid',
  activeCategory: 'All',
  year: 2026
};

// =========================================================
// DETERMINISTIC MULTI-CALENDAR ENGINE (Gregorian / Bangla / Hijri)
// =========================================================
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

const EN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const BN_MONTHS = [
  'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন',
  'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'
];

const AR_MONTHS = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
];

const WEEKDAYS = {
  English: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  Bangla: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
  Arabic: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  Hybrid: ['SUN / রবি', 'MON / সোম', 'TUE / মঙ্গল', 'WED / বুধ', 'THU / বৃহঃ', 'FRI / শুক্র', 'SAT / শনি']
};

function toBnDigits(n) {
  return String(n).replace(/\d/g, d => BN_DIGITS[Number(d)]);
}

function toArDigits(n) {
  return String(n).replace(/\d/g, d => AR_DIGITS[Number(d)]);
}

// Revised Bangladesh Bangla Calendar (Bangla Academy standard: Pohela Boishakh = April 14)
function getBanglaDate(date) {
  const y = date.getFullYear();
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  // Month starts in Gregorian (month 0-indexed, day 1-indexed)
  const starts = [
    { m: 3, d: 14, idx: 0 },  // Boishakh (Apr 14)
    { m: 4, d: 15, idx: 1 },  // Joishtho (May 15)
    { m: 5, d: 15, idx: 2 },  // Asharh (Jun 15)
    { m: 6, d: 16, idx: 3 },  // Shrabon (Jul 16)
    { m: 7, d: 16, idx: 4 },  // Bhadro (Aug 16)
    { m: 8, d: 16, idx: 5 },  // Ashwin (Sep 16)
    { m: 9, d: 17, idx: 6 },  // Kartik (Oct 17)
    { m: 10, d: 16, idx: 7 }, // Agrohayon (Nov 16)
    { m: 11, d: 16, idx: 8 }, // Poush (Dec 16)
    { m: 0, d: 15, idx: 9 },  // Magh (Jan 15)
    { m: 1, d: 14, idx: 10 }, // Falgun (Feb 14)
    { m: 2, d: isLeap ? 15 : 15, idx: 11 } // Choitro (Mar 15)
  ];

  const m = date.getMonth();
  const d = date.getDate();

  // Compute Bengali year (Apr 14, 2026 starts 1433 BS)
  const bnYear = (m > 3 || (m === 3 && d >= 14)) ? y - 593 : y - 594;

  // Find current Bangla month start date
  const ordered = [
    new Date(y - 1, 11, 16), // Poush prev year
    new Date(y, 0, 15),      // Magh
    new Date(y, 1, 14),      // Falgun
    new Date(y, 2, 15),      // Choitro
    new Date(y, 3, 14),      // Boishakh
    new Date(y, 4, 15),      // Joishtho
    new Date(y, 5, 15),      // Asharh
    new Date(y, 6, 16),      // Shrabon
    new Date(y, 7, 16),      // Bhadro
    new Date(y, 8, 16),      // Ashwin
    new Date(y, 9, 17),      // Kartik
    new Date(y, 10, 16),     // Agrohayon
    new Date(y, 11, 16)      // Poush
  ];
  const monthIdxMap = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8];

  let chosenIdx = 0;
  for (let i = ordered.length - 1; i >= 0; i--) {
    if (date >= ordered[i]) {
      chosenIdx = i;
      break;
    }
  }
  const diffDays = Math.floor((date - ordered[chosenIdx]) / 86400000) + 1;
  const bnMonthIdx = monthIdxMap[chosenIdx];
  return {
    day: diffDays,
    dayBn: toBnDigits(diffDays),
    monthName: BN_MONTHS[bnMonthIdx],
    year: bnYear,
    yearBn: toBnDigits(bnYear)
  };
}

// Deterministic Civil/Tabular Hijri Converter (zero external dependencies)
function getHijriDate(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    }).formatToParts(date);

    const day = Number(parts.find(p => p.type === 'day')?.value || 1);
    const month = Number(parts.find(p => p.type === 'month')?.value || 1);
    const year = Number(parts.find(p => p.type === 'year')?.value || 1448);

    return {
      day,
      dayAr: toArDigits(day),
      monthName: AR_MONTHS[(month - 1 + 12) % 12],
      year,
      yearAr: toArDigits(year)
    };
  } catch {
    // Kuwaiti algorithm fallback
    const jd = Math.floor((date.getTime() / 86400000) + 2440587.5);
    const l = jd - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    const l2 = l - 10631 * n + 354;
    const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
              Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
    const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
               Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const month = Math.floor((24 * l3) / 709);
    const day = l3 - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    return {
      day,
      dayAr: toArDigits(day),
      monthName: AR_MONTHS[(month - 1 + 12) % 12],
      year,
      yearAr: toArDigits(year)
    };
  }
}

// =========================================================
// HELPERS & API CLIENT
// =========================================================
const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
}

async function api(url, options = {}) {
  const headers = options.headers || {};
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

function saveSession(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('tarikh_token', token);
  localStorage.setItem('tarikh_user', JSON.stringify(user));
  updateAuthUI();
}

function clearSession() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('tarikh_token');
  localStorage.removeItem('tarikh_user');
  updateAuthUI();
  showToast('Logged out successfully.');
}

function updateAuthUI() {
  const pill = $('user-pill');
  const btnOpen = $('btn-open-auth');
  const btnLogout = $('btn-logout');

  if (state.user) {
    const roleTag = state.user.role.toUpperCase();
    pill.textContent = `${state.user.name} (${roleTag})`;
    pill.classList.remove('hidden');
    btnOpen.classList.add('hidden');
    btnLogout.classList.remove('hidden');
  } else {
    pill.classList.add('hidden');
    btnOpen.classList.remove('hidden');
    btnLogout.classList.add('hidden');
  }
}

// =========================================================
// NAVIGATION & VIEW ROUTING
// =========================================================
function switchView(viewName) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === viewName));

  const target = $(`view-${viewName}`);
  if (target) target.classList.add('active');
  $('nav-links').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (viewName === 'marketplace') loadMarketplace(state.activeCategory);
  if (viewName === 'tracker') loadMyOrders();
  if (viewName === 'artist') loadArtistDashboard();
  if (viewName === 'admin') loadAdminDashboard();
  if (viewName === 'benchmarks') loadBenchmarks();
}

// =========================================================
// CANVAS STUDIO RENDERER & PRESETS
// =========================================================
function applyPillarPreset(pillar) {
  $('st-pillar').value = pillar;

  if (pillar === 'Corporate & Healthcare') {
    $('st-layout').value = '12-Monthly';
    $('st-org').value = 'Chattogram Care Hospital & EBL';
    $('st-slogan').value = '365 Days of Trusted Care & Local Heritage';
    $('st-dept').value = 'Cardiology & Heart Care';
    $('st-hotline').value = '10678 (24/7 Emergency)';
    $('st-qr-url').value = 'https://tarikh.app/appointments/cardiology';
    $('st-academic').value = 'none';
    $('st-qty').value = 1000;
  } else if (pillar === 'Academic & Institutional') {
    $('st-layout').value = '12-Monthly';
    $('st-org').value = 'East Delta University — CSE Dept';
    $('st-slogan').value = 'Fall 2026 Academic & Research Calendar';
    $('st-dept').value = '';
    $('st-hotline').value = '';
    $('st-qr-url').value = 'https://tarikh.app/campus/routine';
    $('st-academic').value = 'university';
    $('st-qty').value = 500;
  } else if (pillar === 'Multi-Faith') {
    $('st-layout').value = '12-Monthly';
    $('st-org').value = 'Tarikh Heritage & Harmony Edition';
    $('st-slogan').value = 'Gregorian • Bangla 1433 BS • Hijri 1448 AH';
    $('st-dept').value = '';
    $('st-hotline').value = '';
    $('st-qr-url').value = '';
    $('st-academic').value = 'none';
    $('st-faith').checked = true;
    $('st-holidays').checked = true;
    setLanguageMode('Hybrid');
    $('st-qty').value = 10;
  } else {
    $('st-layout').value = '7-Weekly';
    $('st-org').value = 'My Personal Heritage Planner';
    $('st-slogan').value = 'Every calendar page holds a story';
    $('st-dept').value = '';
    $('st-hotline').value = '';
    $('st-qr-url').value = '';
    $('st-academic').value = 'none';
    $('st-reminder').value = 'Family Anniversary';
    $('st-qty').value = 1;
  }

  updatePricing();
  renderCalendarPreview();
}

function setLanguageMode(lang) {
  state.language = lang;
  document.querySelectorAll('#lang-switcher .seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  renderCalendarPreview();
}

function calculateUnitPrice(qty) {
  if (qty >= 10000) return 155;
  if (qty >= 1000) return 185;
  if (qty >= 100) return 290;
  return 550;
}

function updatePricing() {
  const qty = Math.max(1, Number($('st-qty').value) || 1);
  const unit = calculateUnitPrice(qty);
  const total = qty * unit;
  const baseRoyalty = state.selectedPhoto?.royaltyPerUnit || 45;
  const effectiveRate = qty >= 1000 ? 2.5 : qty >= 100 ? 12 : baseRoyalty;
  const royalty = Math.round(qty * effectiveRate);

  $('calc-unit').textContent = `৳${unit.toLocaleString()}`;
  $('calc-total').textContent = `৳${total.toLocaleString()}`;
  $('calc-royalty').textContent = `৳${royalty.toLocaleString()}`;

  const badge = $('tier-badge');
  if (qty >= 10000) badge.textContent = 'Enterprise 10K+ Tier';
  else if (qty >= 1000) badge.textContent = 'B2B Corporate Tier';
  else if (qty >= 100) badge.textContent = 'Institutional Bulk';
  else badge.textContent = 'B2C Personal Tier';
}

function renderCalendarPreview() {
  const monthIdx = Number($('st-month').value);
  const year = state.year;
  const layout = $('st-layout').value;
  const lang = state.language;
  const org = $('st-org').value.trim() || 'Tarikh Heritage Studio';
  const slogan = $('st-slogan').value.trim() || 'Where every calendar page holds a story';
  const dept = $('st-dept').value;
  const hotline = $('st-hotline').value.trim();
  const qrUrl = $('st-qr-url').value.trim();
  const acadType = $('st-academic').value;
  const reminder = $('st-reminder').value.trim();
  const showFaith = $('st-faith').checked;
  const showHolidays = $('st-holidays').checked;

  // Header & Artwork
  $('pv-org').textContent = org;
  $('pv-slogan').textContent = slogan;
  $('pv-layout-badge').textContent = layout;
  $('pv-lang-badge').textContent = lang;

  const photo = state.selectedPhoto;
  $('pv-image').src = state.customImageDataUrl || photo?.imageUrl || 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80';
  $('pv-art-title').textContent = state.customImageDataUrl ? 'Personal Uploaded Artwork' : (photo?.title || 'Misty Morning at Kaptai Lake');
  const artistName = photo?.photographerId?.name || 'Tanvir Ahmed';
  const prov = photo?.mediaMetrics?.provenanceHash ? ` • Hash #${photo.mediaMetrics.provenanceHash.slice(0, 8)}` : '';
  $('pv-art-credit').textContent = state.customImageDataUrl
    ? 'Personal Studio Upload • Private Print License'
    : `Verified Artist: ${artistName}${prov}`;

  const deptTag = $('pv-dept-tag');
  if (dept) {
    deptTag.textContent = `Dept: ${dept}`;
    deptTag.classList.remove('hidden');
  } else {
    deptTag.classList.add('hidden');
  }

  // Layout mode indicator strip
  const strip = $('pv-layout-strip');
  if (layout === '1-Wall') {
    strip.textContent = 'Wall Poster (1-Image Edition): Full-year hero layout featuring 1 signature Bangladeshi photograph above compact date grid.';
    strip.classList.remove('hidden');
  } else if (layout === '7-Weekly') {
    strip.textContent = 'Weekly Planner (7-Image Edition): Showing Week 1–2 focus view with dedicated daily photo slots and personal habit tracking.';
    strip.classList.remove('hidden');
  } else if (layout === '30-Daily') {
    strip.textContent = 'Daily Memory (30-Image Edition): Every single day card maps to an individual story tile & date reflection.';
    strip.classList.remove('hidden');
  } else {
    strip.classList.add('hidden');
  }

  // Month Headings in Selected Script
  const firstDay = new Date(year, monthIdx, 1);
  const lastDay = new Date(year, monthIdx + 1, 0);
  const bnStart = getBanglaDate(firstDay);
  const bnEnd = getBanglaDate(lastDay);
  const arStart = getHijriDate(firstDay);
  const arEnd = getHijriDate(lastDay);

  const bnSpan = bnStart.monthName === bnEnd.monthName
    ? `${bnStart.monthName} ${bnStart.yearBn} বঙ্গাব্দ`
    : `${bnStart.monthName} – ${bnEnd.monthName} ${bnEnd.yearBn} বঙ্গাব্দ`;
  const arSpan = arStart.monthName === arEnd.monthName
    ? `${arStart.monthName} ${arStart.yearAr} هـ`
    : `${arStart.monthName} – ${arEnd.monthName} ${arEnd.yearAr} هـ`;

  if (lang === 'Bangla') {
    $('pv-primary-month').textContent = bnSpan;
    $('pv-secondary-months').textContent = `${EN_MONTHS[monthIdx]} ${year}`;
  } else if (lang === 'Arabic') {
    $('pv-primary-month').textContent = arSpan;
    $('pv-secondary-months').textContent = `${EN_MONTHS[monthIdx]} ${year}`;
  } else if (lang === 'English') {
    $('pv-primary-month').textContent = `${EN_MONTHS[monthIdx]} ${year}`;
    $('pv-secondary-months').textContent = 'Pure Gregorian Corporate Layout';
  } else {
    $('pv-primary-month').textContent = `${EN_MONTHS[monthIdx]} ${year}`;
    $('pv-secondary-months').textContent = `${bnSpan}  •  ${arSpan}`;
  }

  // Holidays for this month
  const holidays = (state.meta?.holidays || []).filter(h => h.month === monthIdx + 1);
  const hPill = $('pv-holiday-pill');
  if (showHolidays && holidays.length) {
    hPill.textContent = holidays.map(h => `${h.day} ${EN_MONTHS[monthIdx].slice(0, 3)}: ${h.title}`).join(' | ');
    hPill.classList.remove('hidden');
  } else {
    hPill.classList.add('hidden');
  }

  // Weekdays Header
  $('pv-weekdays').innerHTML = WEEKDAYS[lang].map(w => `<div>${w}</div>`).join('');

  // Date Cells
  const startDow = firstDay.getDay();
  const totalDays = lastDay.getDate();
  const maxVisibleDays = layout === '7-Weekly' ? 14 : totalDays;
  const grid = $('pv-grid');
  let html = '';

  for (let i = 0; i < startDow; i++) {
    html += `<div class="day-cell empty"></div>`;
  }

  for (let d = 1; d <= maxVisibleDays; d++) {
    const dt = new Date(year, monthIdx, d);
    const dow = dt.getDay();
    const bn = getBanglaDate(dt);
    const ar = getHijriDate(dt);

    const holidayHit = showHolidays ? holidays.find(h => h.day === d) : null;
    const isAcademicDay = acadType !== 'none' && ((acadType === 'school' && (d === 10 || d === 18)) || (acadType === 'university' && (d === 8 || d === 15 || d === 28)));
    const isReminderDay = reminder && d === 17;

    let classes = 'day-cell';
    if (dow === 5) classes += ' friday';
    if (holidayHit) classes += ' holiday';
    if (isAcademicDay) classes += ' academic';

    let primaryLabel = d;
    let subsHtml = '';
    if (lang === 'Hybrid') {
      primaryLabel = d;
      subsHtml = `<span class="bn">${bn.dayBn}</span><span class="ar">${ar.dayAr}</span>`;
    } else if (lang === 'Bangla') {
      primaryLabel = bn.dayBn;
      subsHtml = `<span>${d}</span>`;
    } else if (lang === 'Arabic') {
      primaryLabel = ar.dayAr;
      subsHtml = `<span>${d}</span>`;
    } else {
      primaryLabel = d;
      subsHtml = `<span>${EN_MONTHS[monthIdx].slice(0, 3)}</span>`;
    }

    let badgeHtml = '';
    if (holidayHit) badgeHtml = `<span class="day-tag" title="${holidayHit.title}">${holidayHit.title}</span>`;
    else if (isReminderDay) badgeHtml = `<span class="day-tag rem">${reminder}</span>`;
    else if (isAcademicDay) badgeHtml = `<span class="day-tag acad">${acadType === 'school' ? 'Exam' : 'Deadline'}</span>`;

    html += `
      <div class="${classes}">
        <div class="day-main">${primaryLabel}</div>
        ${badgeHtml}
        <div class="day-subs">${subsHtml}</div>
      </div>
    `;
  }
  grid.innerHTML = html;

  // Footer Module 1: Faith Timings
  const faithBox = $('pv-faith-box');
  if (showFaith && state.meta?.faithTimings) {
    const f = state.meta.faithTimings;
    $('pv-faith-content').innerHTML = `
      <strong>Salat (${f.city}):</strong> Fajr ${f.salat.Fajr} • Dhuhr ${f.salat.Dhuhr} • Asr ${f.salat.Asr} • Maghrib ${f.salat.Maghrib} • Isha ${f.salat.Isha}<br/>
      <strong>Suhoor / Iftar:</strong> ${f.ramadanSample.SuhoorEnds} / ${f.ramadanSample.Iftar} &bull; <strong>Festivals:</strong> ${f.pujaHighlights.join(', ')}
    `;
    faithBox.classList.remove('hidden');
  } else {
    faithBox.classList.add('hidden');
  }

  // Footer Module 2: Academic Routine
  const acadBox = $('pv-academic-box');
  if (acadType !== 'none' && state.meta?.academicTemplates) {
    const items = state.meta.academicTemplates[acadType] || [];
    $('pv-academic-content').innerHTML = items.map(i => `&bull; ${i}`).join('<br/>');
    acadBox.classList.remove('hidden');
  } else {
    acadBox.classList.add('hidden');
  }

  // Footer Module 3: Healthcare / Brand QR Code
  const qrBox = $('pv-qr-box');
  if (qrUrl || hotline) {
    const targetUrl = qrUrl || `tel:${hotline}`;
    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&color=1B4D3E&bgcolor=FFFFFF&data=${encodeURIComponent(targetUrl)}`;
    $('pv-qr-img').src = qrSrc;
    $('pv-hotline-text').innerHTML = `
      ${hotline ? `<strong>Hotline:</strong> ${hotline}<br/>` : ''}
      ${qrUrl ? `<span>${qrUrl.replace(/^https?:\/\//, '')}</span>` : 'Instant emergency contact'}
    `;
    qrBox.classList.remove('hidden');
  } else {
    qrBox.classList.add('hidden');
  }
}

// Export Live Preview as High-Res PNG using HTML5 Canvas
async function exportStudioPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');

  // Paper Background
  ctx.fillStyle = '#FBF8F3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top Forest Banner
  ctx.fillStyle = '#1B4D3E';
  ctx.fillRect(0, 0, canvas.width, 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText($('pv-org').textContent, 40, 56);
  ctx.fillStyle = '#E5DDD0';
  ctx.font = '18px sans-serif';
  ctx.fillText($('pv-slogan').textContent, 40, 88);

  // Draw Artwork
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = $('pv-image').src;
    });
    ctx.drawImage(img, 40, 135, 920, 420);
  } catch {
    ctx.fillStyle = '#244A3D';
    ctx.fillRect(40, 135, 920, 420);
  }

  // Artwork caption bar
  ctx.fillStyle = 'rgba(18,54,43,0.82)';
  ctx.fillRect(40, 495, 920, 60);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText($('pv-art-title').textContent, 60, 524);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#F2C9A0';
  ctx.fillText($('pv-art-credit').textContent, 60, 545);

  // Month Heading
  ctx.fillStyle = '#12362B';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText($('pv-primary-month').textContent, 40, 615);
  ctx.fillStyle = '#C26D47';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText($('pv-secondary-months').textContent, 40, 648);

  // Draw Simple Grid
  const monthIdx = Number($('st-month').value);
  const firstDay = new Date(state.year, monthIdx, 1);
  const totalDays = new Date(state.year, monthIdx + 1, 0).getDate();
  const startDow = firstDay.getDay();
  const colW = 128;
  const rowH = 74;
  const startX = 48;
  const startY = 700;

  ctx.fillStyle = '#5F6862';
  ctx.font = 'bold 14px sans-serif';
  WEEKDAYS.English.forEach((w, i) => ctx.fillText(w, startX + i * colW + 40, startY - 14));

  for (let d = 1; d <= totalDays; d++) {
    const slot = startDow + d - 1;
    const c = slot % 7;
    const r = Math.floor(slot / 7);
    const x = startX + c * colW;
    const y = startY + r * rowH;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E5DDD0';
    ctx.fillRect(x, y, colW - 8, rowH - 8);
    ctx.strokeRect(x, y, colW - 8, rowH - 8);

    const bn = getBanglaDate(new Date(state.year, monthIdx, d));
    ctx.fillStyle = '#12362B';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(String(d), x + 12, y + 30);
    ctx.fillStyle = '#C26D47';
    ctx.font = '14px sans-serif';
    ctx.fillText(bn.dayBn, x + 12, y + 54);
  }

  // Footer watermark
  ctx.fillStyle = '#5F6862';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Generated by Tarikh (তারিখ) Studio • Mode: ${state.language} • Format: ${$('st-layout').value}`, 40, 1205);

  const link = document.createElement('a');
  link.download = `tarikh-calendar-${EN_MONTHS[monthIdx].toLowerCase()}-2026.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Calendar preview exported as PNG!');
}

function openInvoicePreview() {
  const qty = Math.max(1, Number($('st-qty').value) || 1);
  const unit = calculateUnitPrice(qty);
  const total = qty * unit;
  const baseRoyalty = state.selectedPhoto?.royaltyPerUnit || 45;
  const royalty = Math.round(qty * (qty >= 1000 ? 2.5 : qty >= 100 ? 12 : baseRoyalty));
  const invNo = `INV-TRK-${Math.floor(10000 + Math.random() * 90000)}`;

  $('invoice-body').innerHTML = `
    <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1B4D3E;padding-bottom:12px;margin-bottom:16px;">
      <div>
        <h2 style="margin:0;">TARIKH (তারিখ)</h2>
        <small>Digital Heritage &amp; Custom Calendar Platform • Chattogram, Bangladesh</small>
      </div>
      <div style="text-align:right;">
        <strong>PROFORMA INVOICE</strong><br/>
        <small>${invNo} | Date: ${new Date().toLocaleDateString()}</small>
      </div>
    </div>
    <p><strong>Billed To:</strong> ${$('st-org').value || 'Valued Client'}</p>
    <p><strong>Selected Artwork:</strong> ${$('pv-art-title').textContent} (${$('pv-art-credit').textContent})</p>
    <table style="margin:16px 0;">
      <thead><tr><th>Specification</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
      <tbody>
        <tr>
          <td>${$('st-pillar').value} — ${$('st-layout').value} (${state.language} Script)</td>
          <td>${qty.toLocaleString()}</td>
          <td>৳${unit.toLocaleString()}</td>
          <td><strong>৳${total.toLocaleString()}</strong></td>
        </tr>
      </tbody>
    </table>
    <div style="background:#F4EDE2;padding:12px;border-radius:10px;font-size:0.88rem;">
      <strong>Automated Local Artist Royalty Allocation:</strong> ৳${royalty.toLocaleString()} (paid directly to verified artist via bKash/Bank upon approval)
    </div>
  `;
  $('invoice-modal').classList.remove('hidden');
}

// =========================================================
// MARKETPLACE & STUDIO PHOTO LOADING
// =========================================================
async function loadMarketplace(category = 'All') {
  try {
    state.activeCategory = category;
    const url = category === 'All' ? '/api/photos' : `/api/photos?category=${encodeURIComponent(category)}`;
    const data = await api(url);

    $('mp-latency-pill').textContent = `MongoDB Indexed Query: ${data.queryLatencyMs} ms`;
    if (category === 'All') {
      state.photos = data.photos;
      populateStudioPhotoDropdown(data.photos);
    }

    const grid = $('mp-grid');
    if (!data.photos.length) {
      grid.innerHTML = `<p class="muted-text">No approved artwork found in "${category}" yet.</p>`;
      return;
    }

    grid.innerHTML = data.photos.map(p => `
      <article class="photo-card">
        <img src="${p.thumbnailUrl || p.imageUrl}" alt="${p.title}" />
        <div class="photo-card-body">
          <div class="photo-meta-row">
            <span class="badge-green">${p.category}</span>
            <span class="badge-terracotta">${p.salesCount} prints sold</span>
          </div>
          <h3>${p.title}</h3>
          <p class="muted-text">${p.story}</p>
          <div class="photo-meta-row">
            <span>By <strong>${p.photographerId?.name || 'Local Artist'}</strong></span>
            <span>৳${p.price} / license</span>
          </div>
          <div class="photo-meta-row">
            <span class="hash-pill">WebP -${p.mediaMetrics?.savedPercent || 85}%</span>
            <span class="hash-pill">SHA: ${(p.mediaMetrics?.provenanceHash || 'verified').slice(0, 10)}</span>
          </div>
          <button class="btn btn-primary btn-sm btn-full use-in-studio-btn" data-id="${p._id}">
            Customize Calendar with This Art
          </button>
        </div>
      </article>
    `).join('');

    document.querySelectorAll('.use-in-studio-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = data.photos.find(x => x._id === btn.dataset.id);
        if (chosen) {
          state.selectedPhoto = chosen;
          state.customImageDataUrl = null;
          $('st-photo-select').value = chosen._id;
          updatePricing();
          renderCalendarPreview();
          switchView('studio');
          showToast(`Loaded "${chosen.title}" into Live Canvas Studio!`);
        }
      });
    });
  } catch (err) {
    showToast(`Error loading marketplace: ${err.message}`);
  }
}

function populateStudioPhotoDropdown(photos) {
  const sel = $('st-photo-select');
  sel.innerHTML = photos.map(p => `
    <option value="${p._id}">${p.title} — by ${p.photographerId?.name || 'Artist'} (${p.category})</option>
  `).join('');

  if (!state.selectedPhoto && photos.length) {
    state.selectedPhoto = photos[0];
  }
  if (state.selectedPhoto) {
    sel.value = state.selectedPhoto._id;
  }
  updatePricing();
  renderCalendarPreview();
}

// =========================================================
// ORDERS & REAL-TIME TRACKING
// =========================================================
async function placeOrder() {
  if (!state.token) {
    openAuthModal('login');
    showToast('Please sign in (or click Demo Buyer) to save your order to MongoDB.');
    return;
  }

  try {
    const payload = {
      photoId: state.customImageDataUrl ? null : state.selectedPhoto?._id,
      photoTitle: state.customImageDataUrl ? 'Personal Uploaded Artwork' : state.selectedPhoto?.title,
      pillar: $('st-pillar').value,
      layoutMode: $('st-layout').value,
      calendarLanguage: state.language,
      includeFaithModule: $('st-faith').checked,
      includeHolidays: $('st-holidays').checked,
      quantity: Number($('st-qty').value) || 1,
      branding: {
        orgName: $('st-org').value.trim(),
        slogan: $('st-slogan').value.trim(),
        department: $('st-dept').value,
        emergencyHotline: $('st-hotline').value.trim(),
        doctorQrUrl: $('st-qr-url').value.trim(),
        academicNote: $('st-academic').value,
        personalReminder: $('st-reminder').value.trim()
      }
    };

    const res = await api('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
    showToast(`Order ${res.order.orderCode} saved to MongoDB!`);
    $('track-code-input').value = res.order.orderCode;
    switchView('tracker');
    trackOrderByCode(res.order.orderCode);
  } catch (err) {
    showToast(`Order failed: ${err.message}`);
  }
}

async function trackOrderByCode(code) {
  if (!code) return;
  try {
    const { order } = await api(`/api/orders/track/${encodeURIComponent(code)}`);
    const stages = ['Pending Approval', 'In Printing', 'Out for Delivery', 'Delivered'];
    const currentIdx = stages.indexOf(order.status);

    const el = $('track-result');
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div>
          <span class="eyebrow">LIVE ORDER RECORD</span>
          <h3>Order #${order.orderCode}</h3>
          <p class="muted-text">${order.branding?.orgName || order.buyerId?.name || 'Customer'} &bull; ${order.photoTitle}</p>
        </div>
        <div style="text-align:right;">
          <strong style="font-size:1.3rem;color:var(--forest-dark);">৳${order.totalAmount.toLocaleString()}</strong>
          <div class="muted-text">${order.quantity.toLocaleString()} units &bull; Royalty Paid: ৳${(order.artistRoyaltyPaid || 0).toLocaleString()}</div>
        </div>
      </div>

      <div class="stepper">
        ${stages.map((st, idx) => {
          const cls = idx < currentIdx ? 'step-node done' : idx === currentIdx ? 'step-node current' : 'step-node';
          return `<div class="${cls}">${idx + 1}. ${st}</div>`;
        }).join('')}
      </div>

      <div class="muted-text">
        <strong>Specs:</strong> ${order.pillar} | ${order.layoutMode} | ${order.calendarLanguage} Script
        ${order.branding?.department ? ` | Hospital Dept: ${order.branding.department}` : ''}
      </div>
    `;
    el.classList.remove('hidden');
  } catch (err) {
    $('track-result').classList.add('hidden');
    showToast(err.message);
  }
}

async function loadMyOrders() {
  const list = $('my-orders-list');
  if (!state.token) {
    list.innerHTML = `<p class="muted-text">Sign in to view your saved orders from MongoDB.</p>`;
    return;
  }

  try {
    const { orders } = await api('/api/orders');
    if (!orders.length) {
      list.innerHTML = `<p class="muted-text">No orders placed yet. Design a calendar in Canvas Studio to place your first order.</p>`;
      return;
    }

    list.innerHTML = orders.map(o => `
      <div class="order-row-card">
        <div>
          <strong>${o.orderCode}</strong> &mdash; ${o.photoTitle}
          <div class="muted-text">${o.quantity.toLocaleString()} units • ${o.layoutMode} • ${o.calendarLanguage} • ৳${o.totalAmount.toLocaleString()}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="badge-green">${o.status}</span>
          <button class="btn btn-outline btn-sm track-quick-btn" data-code="${o.orderCode}">Track</button>
          ${o.status === 'Pending Approval' || state.user?.role === 'admin'
            ? `<button class="btn btn-danger btn-sm cancel-order-btn" data-id="${o._id}">Cancel</button>`
            : ''}
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.track-quick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $('track-code-input').value = btn.dataset.code;
        trackOrderByCode(btn.dataset.code);
      });
    });

    document.querySelectorAll('.cancel-order-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/orders/${btn.dataset.id}`, { method: 'DELETE' });
          showToast('Order cancelled & deleted from MongoDB.');
          loadMyOrders();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    showToast(err.message);
  }
}

// =========================================================
// TWO-TIER ARTIST PORTAL
// =========================================================
async function loadArtistDashboard() {
  const gate = $('artist-auth-gate');
  const dash = $('artist-dashboard');

  if (!state.user || state.user.role !== 'photographer') {
    gate.classList.remove('hidden');
    dash.classList.add('hidden');
    return;
  }

  gate.classList.add('hidden');
  dash.classList.remove('hidden');

  try {
    const { photographer, photos } = await api('/api/photos/my');
    const details = photographer.photographerDetails || {};

    $('art-kpi-tier').textContent = `${details.tier || 'Basic'} (${photographer.isApproved ? 'Verified' : 'Locked'})`;
    $('art-kpi-prints').textContent = (details.totalPrintsSold || 0).toLocaleString();
    $('art-kpi-earnings').textContent = `৳${(details.totalEarnings || 0).toLocaleString()}`;
    $('art-kpi-slug').textContent = `tarikh.com/artist/${details.portfolioSlug || 'creator'}`;

    const lockBanner = $('artist-lock-banner');
    const uploadBtn = $('photo-upload-form').querySelector('button[type="submit"]');
    if (!photographer.isApproved) {
      lockBanner.textContent = 'Account Locked: Awaiting Admin phone verification call to confirm identity, resolution & copyright. (Tip: Login as Admin to approve this artist!)';
      lockBanner.classList.remove('hidden');
      uploadBtn.disabled = true;
      uploadBtn.style.opacity = '0.5';
    } else {
      lockBanner.classList.add('hidden');
      uploadBtn.disabled = false;
      uploadBtn.style.opacity = '1';
    }

    const list = $('artist-photos-list');
    if (!photos.length) {
      list.innerHTML = `<p class="muted-text">No photographs uploaded yet.</p>`;
      return;
    }

    list.innerHTML = photos.map(p => `
      <div class="mini-photo-item">
        <img src="${p.thumbnailUrl || p.imageUrl}" alt="${p.title}" />
        <div class="mini-photo-info">
          <strong>${p.title}</strong> <span class="badge-green">${p.approvalStatus}</span>
          <div class="muted-text">${p.category} • Sold: ${p.salesCount} • WebP saved ${p.mediaMetrics?.savedPercent || 85}%</div>
        </div>
        <button class="btn btn-outline btn-sm del-photo-btn" data-id="${p._id}">Delete</button>
      </div>
    `).join('');

    document.querySelectorAll('.del-photo-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/photos/${btn.dataset.id}`, { method: 'DELETE' });
          showToast('Artwork removed from portfolio.');
          loadArtistDashboard();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    showToast(err.message);
  }
}

// =========================================================
// ADMIN GOVERNANCE PANEL
// =========================================================
async function loadAdminDashboard() {
  const gate = $('admin-auth-gate');
  const dash = $('admin-dashboard');

  if (!state.user || state.user.role !== 'admin') {
    gate.classList.remove('hidden');
    dash.classList.add('hidden');
    return;
  }

  gate.classList.add('hidden');
  dash.classList.remove('hidden');

  try {
    const data = await api('/api/admin/overview');
    $('adm-users').textContent = data.stats.totalUsers;
    $('adm-pending').textContent = data.stats.pendingPhotos;
    $('adm-orders').textContent = data.stats.totalOrders;
    $('adm-rev').textContent = `৳${data.stats.totalRevenue.toLocaleString()}`;

    // 1. Photographers Table
    $('adm-photographers-body').innerHTML = data.photographers.map(u => `
      <tr>
        <td><strong>${u.name}</strong><br/><small class="muted-text">${u.email}</small></td>
        <td>${u.phone}</td>
        <td><span class="${u.isApproved ? 'badge-green' : 'badge-terracotta'}">${u.isApproved ? 'Verified' : 'Locked'}</span></td>
        <td>${u.photographerDetails?.tier || 'Basic'}</td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm verify-artist-btn" data-id="${u._id}" data-tier="Pro" data-approve="true">Approve Pro</button>
          <button class="btn btn-outline btn-sm verify-artist-btn" data-id="${u._id}" data-tier="Basic" data-approve="true">Approve Basic</button>
        </td>
      </tr>
    `).join('');

    // 2. Photos Moderation Table
    $('adm-photos-body').innerHTML = data.photos.map(p => `
      <tr>
        <td><strong>${p.title}</strong><br/><small class="muted-text">${p.category}</small></td>
        <td>${p.photographerId?.name || 'Artist'}</td>
        <td><span class="hash-pill">-${p.mediaMetrics?.savedPercent || 85}%</span><br/><span class="hash-pill">${(p.mediaMetrics?.provenanceHash || 'hash').slice(0, 10)}</span></td>
        <td><span class="${p.approvalStatus === 'Approved' ? 'badge-green' : 'badge-terracotta'}">${p.approvalStatus}</span></td>
        <td style="display:flex;gap:6px;">
          <button class="btn btn-primary btn-sm mod-photo-btn" data-id="${p._id}" data-status="Approved">Approve</button>
          <button class="btn btn-danger btn-sm mod-photo-btn" data-id="${p._id}" data-status="Rejected">Reject</button>
        </td>
      </tr>
    `).join('');

    // 3. Orders Pipeline Table
    const stages = ['Pending Approval', 'In Printing', 'Out for Delivery', 'Delivered'];
    $('adm-orders-body').innerHTML = data.orders.map(o => `
      <tr>
        <td><strong>${o.orderCode}</strong></td>
        <td>${o.branding?.orgName || o.buyerId?.name || 'Buyer'}</td>
        <td>${o.quantity.toLocaleString()}x ${o.layoutMode} (${o.calendarLanguage})</td>
        <td>৳${o.totalAmount.toLocaleString()}</td>
        <td>
          <select class="order-stage-select" data-id="${o._id}">
            ${stages.map(s => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
      </tr>
    `).join('');

    // Bind Admin Actions
    document.querySelectorAll('.verify-artist-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api(`/api/admin/photographers/${btn.dataset.id}/verify`, {
            method: 'PATCH',
            body: JSON.stringify({ isApproved: btn.dataset.approve === 'true', tier: btn.dataset.tier })
          });
          showToast(res.message);
          loadAdminDashboard();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    document.querySelectorAll('.mod-photo-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const res = await api(`/api/admin/photos/${btn.dataset.id}/moderate`, {
            method: 'PATCH',
            body: JSON.stringify({ approvalStatus: btn.dataset.status })
          });
          showToast(res.message);
          loadAdminDashboard();
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    document.querySelectorAll('.order-stage-select').forEach(sel => {
      sel.addEventListener('change', async () => {
        try {
          const res = await api(`/api/admin/orders/${sel.dataset.id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: sel.value })
          });
          showToast(res.message);
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } catch (err) {
    showToast(err.message);
  }
}

// =========================================================
// LIVE BENCHMARKS (SYSTEMS EVALUATION)
// =========================================================
async function loadBenchmarks() {
  try {
    const data = await api('/api/benchmarks');
    const m = data.metrics;
    $('bm-db').textContent = `${m.indexedMongoQueryMs} ms`;
    $('bm-cache').textContent = `${m.inMemoryCacheReadMs} ms`;
    $('bm-webp').textContent = `${m.avgWebpCompressionPercent}%`;
    $('bm-counts').textContent = `${m.approvedArtworkCount} Art / ${m.totalOrders} Orders`;
  } catch (err) {
    showToast(err.message);
  }
}

// =========================================================
// AUTH MODAL LOGIC
// =========================================================
function openAuthModal(tab = 'login') {
  $('auth-modal').classList.remove('hidden');
  $('auth-error').classList.add('hidden');
  switchAuthTab(tab);
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('login-form').classList.toggle('hidden', tab !== 'login');
  $('register-form').classList.toggle('hidden', tab !== 'register');
}

async function performLogin(email, password) {
  try {
    const res = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    saveSession(res.token, res.user);
    $('auth-modal').classList.add('hidden');
    showToast(`Welcome back, ${res.user.name}!`);

    // Refresh active role dashboard if open
    if (res.user.role === 'admin' && $('view-admin').classList.contains('active')) loadAdminDashboard();
    if (res.user.role === 'photographer' && $('view-artist').classList.contains('active')) loadArtistDashboard();
    if ($('view-tracker').classList.contains('active')) loadMyOrders();
  } catch (err) {
    const errEl = $('auth-error');
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
    showToast(err.message);
  }
}

// =========================================================
// INITIALIZE APP & EVENT LISTENERS
// =========================================================
async function init() {
  updateAuthUI();

  // Navigation buttons
  document.querySelectorAll('.nav-btn, .brand').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(el.dataset.view);
    });
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.goto));
  });

  document.querySelectorAll('.pillar-card').forEach(card => {
    card.addEventListener('click', () => {
      applyPillarPreset(card.dataset.preset);
      switchView('studio');
    });
  });

  $('btn-mobile-menu').addEventListener('click', () => $('nav-links').classList.toggle('open'));

  // Auth modal listeners
  $('btn-open-auth').addEventListener('click', () => openAuthModal('login'));
  $('btn-close-auth').addEventListener('click', () => $('auth-modal').classList.add('hidden'));
  $('btn-logout').addEventListener('click', clearSession);
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab));
  });

  $('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    performLogin($('login-email').value, $('login-password').value);
  });

  $('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: $('reg-name').value,
        email: $('reg-email').value,
        phone: $('reg-phone').value,
        password: $('reg-password').value,
        role: $('reg-role').value
      };
      const res = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
      saveSession(res.token, res.user);
      $('auth-modal').classList.add('hidden');
      showToast(res.message);
    } catch (err) {
      $('auth-error').textContent = err.message;
      $('auth-error').classList.remove('hidden');
    }
  });

  document.querySelectorAll('.demo-login-btn').forEach(btn => {
    btn.addEventListener('click', () => performLogin(btn.dataset.email, '123456'));
  });

  // Studio controls
  ['st-layout', 'st-month', 'st-faith', 'st-holidays', 'st-org', 'st-slogan', 'st-dept', 'st-hotline', 'st-qr-url', 'st-academic', 'st-reminder']
    .forEach(id => {
      $(id).addEventListener('input', renderCalendarPreview);
      $(id).addEventListener('change', renderCalendarPreview);
    });

  $('st-pillar').addEventListener('change', (e) => applyPillarPreset(e.target.value));

  document.querySelectorAll('#lang-switcher .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => setLanguageMode(btn.dataset.lang));
  });

  $('st-photo-select').addEventListener('change', (e) => {
    const found = state.photos.find(p => p._id === e.target.value);
    if (found) {
      state.selectedPhoto = found;
      state.customImageDataUrl = null;
      updatePricing();
      renderCalendarPreview();
    }
  });

  $('st-custom-upload').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.customImageDataUrl = reader.result;
      renderCalendarPreview();
      showToast('Personal photo loaded onto live canvas!');
    };
    reader.readAsDataURL(file);
  });

  document.querySelectorAll('.qty-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      $('st-qty').value = btn.dataset.qty;
      updatePricing();
    });
  });
  $('st-qty').addEventListener('input', updatePricing);

  $('btn-place-order').addEventListener('click', placeOrder);
  $('btn-export-png').addEventListener('click', exportStudioPng);
  $('btn-preview-invoice').addEventListener('click', openInvoicePreview);
  $('btn-close-invoice').addEventListener('click', () => $('invoice-modal').classList.add('hidden'));
  $('btn-close-invoice-2').addEventListener('click', () => $('invoice-modal').classList.add('hidden'));

  // Marketplace category filter
  document.querySelectorAll('#mp-filters .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#mp-filters .filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadMarketplace(btn.dataset.cat);
    });
  });

  // Order Tracker lookup
  $('btn-track-order').addEventListener('click', () => trackOrderByCode($('track-code-input').value));

  // Artist photo upload (Sharp WebP + Watermark)
  $('photo-upload-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('title', $('up-title').value);
      fd.append('category', $('up-category').value);
      fd.append('price', $('up-price').value);
      fd.append('location', $('up-location').value);
      fd.append('story', $('up-story').value);
      fd.append('image', $('up-file').files[0]);

      const res = await api('/api/photos', { method: 'POST', body: fd });
      const m = res.photo.mediaMetrics;
      const box = $('upload-metrics-result');
      box.innerHTML = `
        <strong>Sharp Media Pipeline Complete:</strong><br/>
        Original: ${m.originalKB} KB &rarr; WebP: ${m.webpKB} KB (<strong>${m.savedPercent}% saved</strong>) &bull; Watermarked &bull; SHA-256: <code>${m.provenanceHash}</code>
      `;
      box.classList.remove('hidden');
      $('photo-upload-form').reset();
      showToast(res.message);
      loadArtistDashboard();
    } catch (err) {
      showToast(err.message);
    }
  });

  // Benchmarks button
  $('btn-run-bench').addEventListener('click', () => {
    loadBenchmarks();
    showToast('Re-ran live MongoDB & Cache benchmarks!');
  });

  // Initial Data Load (Cached Calendar Meta + Marketplace Artworks)
  try {
    const metaRes = await api('/api/meta/calendar-data');
    state.meta = metaRes.data;

    // Populate 12 hospital departments
    const deptSel = $('st-dept');
    (state.meta.hospitalDepartments || []).forEach(d => {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = d;
      deptSel.appendChild(opt);
    });
  } catch (err) {
    console.error('Meta load error:', err);
  }

  await loadMarketplace('All');
  renderCalendarPreview();
  trackOrderByCode('TRK-2026-0842');
}

document.addEventListener('DOMContentLoaded', init);