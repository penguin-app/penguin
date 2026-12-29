/* ==========================================================================
   Penguin EIS — Executive Command Center Controller
   - Neutral Dark Mode & Light Mode with Clear Liquid-Glass Refraction
   - Penguin Purple (#7C3AED) used selectively as brand accent
   - Auto-expanding liquid-glass drawer + real-time cursor-proximity refractive
     icon dock magnification (`initLiquidGlassPhysics`)
   - All 7 modules, RPCs, live backend probes, ⌘K search, and modals verified
   ========================================================================== */

(() => {
  'use strict';

  const SUPABASE_URL = 'https://yeydspjcnjvpxivgodmy.supabase.co';
  const SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlleWRzcGpjbmp2cHhpdmdvZG15Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwMDUzOTUsImV4cCI6MjA4MjU4MTM5NX0.jCgC7HKOLWRO9QypMqaLVn73QQ5Dd_9bSVk4MOo9MNE';

  const IS_DEMO_PREVIEW = new URLSearchParams(window.location.search).get('demo') === '1';

  /* Balanced Executive Chart Palette (Penguin Purple lead accent + Slate-Blue, Emerald, Amber & Slate) */
  const GENDER_COLORS = {
    Female: '#8b5cf6',
    Male: '#3b82f6',
    'Non-binary': '#10b981',
    Other: '#f59e0b',
    Unspecified: '#64748b',
  };

  const CATEGORY_BAR_PALETTE = [
    '#7c3aed',
    '#3b82f6',
    '#10b981',
    '#f59e0b',
    '#64748b',
    '#0ea5e9',
    '#8b5cf6',
  ];

  const DOW_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DOW_FULL = ['', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];

  const TAB_TITLES = {
    overview: 'Executive Overview',
    users: 'Users & Cohort Directory',
    bugs: 'Bug Reports & Alpha Releases',
    reports: 'Moderation & Trust Queue',
    deletions: 'Retention & Churn Analytics',
    safety: 'Safety & Live Match Queue',
    broadcast: 'Global Official Broadcast',
  };

  let sb = null;
  const state = {
    isDemo: IS_DEMO_PREVIEW,
    theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
    tab: 'overview',
    engagementMode: 'modes',
    data: null,
    insights: null,
    insightsDegraded: false,
    broadcastInfo: { total_users: 0, push_users: 0, broadcasts: [], direct_messages: [] },
    serverClockOffsetMs: 0,
    countdownTimer: null,
    dispatchingIds: new Set(),
    activeDrawerUserId: null,
    selectedBroadcastDelay: 3,
    selectedDirectDelay: 3,
    selectedModAction: 'warn',
    user: null,
    refreshTimer: null,
    loading: false,
    filters: {
      usersSearch: '',
      usersGender: 'all',
      usersStatus: 'all',
      usersSort: 'newest',
      bugsSearch: '',
      bugsCategory: 'all',
      bugsStatus: 'all',
      reportsSearch: '',
      reportsStatus: 'all',
      deletionsSearch: '',
      deletionsGender: 'all',
      directSearch: '',
      directFilter: 'all',
    },
  };

  const charts = {
    gender: null,
    growth: null,
    age: null,
    engagement: null,
    devices: null,
    delGender: null,
  };

  const $ = (id) => document.getElementById(id);
  const asArray = (v) => (Array.isArray(v) ? v : []);

  /* ------------------------------------------------------------------------
     Fluid Liquid-Glass Refraction & Proximity Zoom Icon Physics
     ------------------------------------------------------------------------ */
  function initLiquidGlassPhysics() {
    const sidebar = $('sidebar');
    if (sidebar) {
      const dockLenses = Array.from(sidebar.querySelectorAll('[data-dock-lens]'));

      sidebar.addEventListener('pointermove', (e) => {
        const cy = e.clientY;
        const cx = e.clientX;

        for (const lens of dockLenses) {
          const rect = lens.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;

          // Local cursor refraction angle inside the glass lens
          const relX = Math.max(8, Math.min(92, ((cx - rect.left) / rect.width) * 100));
          const relY = Math.max(8, Math.min(92, ((cy - rect.top) / rect.height) * 100));
          lens.style.setProperty('--ix', `${relX.toFixed(1)}%`);
          lens.style.setProperty('--iy', `${relY.toFixed(1)}%`);

          // Smooth Gaussian proximity zoom (macOS / liquid-glass dock magnification)
          const centerY = rect.top + rect.height / 2;
          const distY = Math.abs(cy - centerY);
          const radius = 92;
          let scale = 1;
          if (distY < radius) {
            const falloff = Math.cos((distY / radius) * (Math.PI / 2));
            scale = 1 + 0.28 * (falloff * falloff);
          }
          lens.style.setProperty('--iscale', scale.toFixed(3));
        }
      });

      sidebar.addEventListener('pointerleave', () => {
        for (const lens of dockLenses) {
          lens.style.setProperty('--iscale', '1');
          lens.style.setProperty('--ix', '30%');
          lens.style.setProperty('--iy', '25%');
        }
        // Release clicked-button focus so leaving the drawer always collapses it automatically
        if (document.activeElement && sidebar.contains(document.activeElement)) {
          document.activeElement.blur();
        }
      });

      // Prevent pointer clicks inside the drawer from pinning focus open
      sidebar.addEventListener('click', (e) => {
        if (e.detail > 0) {
          const ctrl = e.target.closest('button, a');
          if (ctrl && typeof ctrl.blur === 'function') {
            ctrl.blur();
          }
        }
      });
    }

    // Specular cursor refraction across KPI cards & standalone glass icon lenses
    document.querySelectorAll('.kpi-card').forEach((card) => {
      const lens = card.querySelector('.glass-icon-lens');
      if (!lens) return;
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const relX = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
        const relY = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
        lens.style.setProperty('--ix', `${relX.toFixed(1)}%`);
        lens.style.setProperty('--iy', `${relY.toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        lens.style.setProperty('--ix', '30%');
        lens.style.setProperty('--iy', '25%');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Formatting, Escaping & Visual Micro-Components
     ------------------------------------------------------------------------ */
  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImageUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : '';
  }

  function fmtNumber(n) {
    const num = Number(n ?? 0);
    return Number.isFinite(num) ? Math.round(num).toLocaleString() : '0';
  }

  function fmtDecimal(n, digits = 1) {
    const num = Number(n ?? 0);
    return Number.isFinite(num) ? num.toFixed(digits) : (0).toFixed(digits);
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function fmtDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function fmtRelative(iso) {
    if (!iso) return 'Never';
    const diffMs = Date.now() - new Date(iso).getTime();
    if (!Number.isFinite(diffMs)) return '—';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return fmtDate(iso);
  }

  function fmtHourEat(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:00 ${period}`;
  }

  function animateValue(el, target, { suffix = '', decimals = 0, duration = 450 } = {}) {
    if (!el) return;
    const end = Number(target ?? 0);
    if (!Number.isFinite(end)) {
      el.textContent = `0${suffix}`;
      return;
    }
    const prev = Number(el.dataset.numVal);
    if (Number.isFinite(prev) && Math.abs(prev - end) < 0.001) {
      el.textContent =
        (decimals > 0 ? end.toFixed(decimals) : Math.round(end).toLocaleString()) + suffix;
      return;
    }
    const start = Number.isFinite(prev) ? prev : 0;
    el.dataset.numVal = String(end);
    const t0 = performance.now();

    function frame(now) {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = start + (end - start) * eased;
      el.textContent =
        (decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString()) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function renderSparklineSvg(values, stroke, gradId) {
    const pts = asArray(values).map((v) => Math.max(0, Number(v || 0)));
    const safePts = pts.length >= 2 ? pts : [0, 0, 0, 0];
    const w = 96;
    const h = 38;
    const pad = 4;
    const max = Math.max(1, ...safePts);
    const stepX = (w - pad * 2) / (safePts.length - 1);

    const coords = safePts.map((v, i) => {
      const x = +(pad + i * stepX).toFixed(1);
      const y = +(h - pad - (v / max) * (h - pad * 2)).toFixed(1);
      return [x, y];
    });

    const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const last = coords[coords.length - 1];
    const areaD = `${lineD} L${last[0]},${h - 1} L${coords[0][0]},${h - 1} Z`;

    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${stroke}" stop-opacity="0.36"/>
            <stop offset="100%" stop-color="${stroke}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${areaD}" fill="url(#${gradId})"/>
        <path d="${lineD}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${last[0]}" cy="${last[1]}" r="2.8" fill="${stroke}"/>
      </svg>`;
  }

  function renderProgressRingSvg(pct, stroke) {
    const clamped = Math.max(0, Math.min(100, Number(pct || 0)));
    const r = 19;
    const c = 2 * Math.PI * r;
    const offset = (c - (clamped / 100) * c).toFixed(2);
    const trackColor =
      state.theme === 'light' ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.09)';

    return `
      <svg viewBox="0 0 48 48" width="48" height="48">
        <circle cx="24" cy="24" r="${r}" fill="none" stroke="${trackColor}" stroke-width="4.5"/>
        <circle
          cx="24" cy="24" r="${r}"
          fill="none"
          stroke="${stroke}"
          stroke-width="4.5"
          stroke-linecap="round"
          stroke-dasharray="${c.toFixed(2)}"
          stroke-dashoffset="${offset}"
          transform="rotate(-90 24 24)"
        />
        <text x="24" y="27.5" text-anchor="middle" font-size="10" font-weight="800" fill="currentColor">${Math.round(clamped)}%</text>
      </svg>`;
  }

  function genderColor(label) {
    return GENDER_COLORS[label] || '#64748b';
  }

  function rankedBarColors(values) {
    const nums = asArray(values).map((v) => Number(v || 0));
    const maxVal = Math.max(0, ...nums);
    const isLight = state.theme === 'light';
    const leadColor = isLight ? '#7c3aed' : '#8b5cf6';
    const secondaryColor = isLight ? 'rgba(37, 99, 235, 0.68)' : 'rgba(96, 165, 250, 0.64)';
    const baseSlate = isLight ? 'rgba(100, 116, 139, 0.34)' : 'rgba(148, 163, 184, 0.32)';

    const sortedUnique = [...new Set(nums.filter((n) => n > 0))].sort((a, b) => b - a);
    const secondVal = sortedUnique.length > 1 ? sortedUnique[1] : -1;

    return nums.map((n) => {
      if (maxVal > 0 && n === maxVal) return leadColor;
      if (secondVal > 0 && n === secondVal) return secondaryColor;
      return baseSlate;
    });
  }

  function genderBadgeHtml(gender) {
    const g = gender || 'Unspecified';
    const cls =
      g === 'Female' ? 'gender-female' : g === 'Male' ? 'gender-male' : 'gender-other';
    return `<span class="gender-badge ${cls}">${escapeHtml(g)}</span>`;
  }

  function avatarVariantClass(seed) {
    const s = String(seed || '');
    const code = s.charCodeAt(0) || 0;
    const variants = ['', 'av-pink', 'av-emerald', 'av-amber'];
    return variants[code % variants.length];
  }

  function reportStatusChip(status) {
    switch (status) {
      case 'open':
        return '<span class="chip chip-amber">Open Review</span>';
      case 'reviewed':
        return '<span class="chip chip-violet">Reviewed</span>';
      case 'action_taken':
        return '<span class="chip chip-rose">Action Taken</span>';
      case 'dismissed':
        return '<span class="chip">Dismissed</span>';
      default:
        return `<span class="chip">${escapeHtml(status || 'unknown')}</span>`;
    }
  }

  function bugCategoryBadge(category) {
    const cat = String(category || 'bug').toLowerCase();
    switch (cat) {
      case 'crash':
        return '<span class="cat-badge cat-crash">Crash</span>';
      case 'idea':
        return '<span class="cat-badge cat-idea">Idea</span>';
      case 'feedback':
        return '<span class="cat-badge cat-feedback">Feedback</span>';
      default:
        return '<span class="cat-badge cat-bug">Bug</span>';
    }
  }

  function bugStatusChip(status) {
    switch (status) {
      case 'new':
        return '<span class="chip chip-rose">New</span>';
      case 'triaged':
        return '<span class="chip chip-amber">Triaged</span>';
      case 'fixed':
        return '<span class="chip chip-emerald">Fixed</span>';
      case 'wont_fix':
        return '<span class="chip">Won\'t Fix</span>';
      default:
        return `<span class="chip">${escapeHtml(status || 'new')}</span>`;
    }
  }

  function showToast(message, isError = false) {
    const root = $('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${isError ? 'toast-error' : ''}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function showAuthAlert(msg, isSuccess = false) {
    const box = $('auth-alert');
    if (!box) return;
    if (!msg) {
      box.classList.add('hidden');
      box.classList.remove('alert-ok');
      box.textContent = '';
      return;
    }
    box.classList.toggle('alert-ok', Boolean(isSuccess));
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  /* ------------------------------------------------------------------------
     Theme Management (Dark Mode <-> Light Mode)
     ------------------------------------------------------------------------ */
  function syncThemeLabel() {
    const lbl = $('theme-toggle-label');
    if (lbl) {
      lbl.textContent = state.theme === 'dark' ? 'Light Mode' : 'Dark Mode';
    }
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem('penguin_eis_theme_mode', state.theme);
    } catch (_) {}
    syncThemeLabel();
    if (state.data) {
      renderAll();
    }
  }

  /* ------------------------------------------------------------------------
     Data Normalization & Fallback Degradation
     ------------------------------------------------------------------------ */
  function normalizeOverview(raw) {
    const r = raw || {};
    return {
      generated_at: r.generated_at || new Date().toISOString(),
      kpis: r.kpis || {},
      gender_breakdown: asArray(r.gender_breakdown),
      deletion_gender_breakdown: asArray(r.deletion_gender_breakdown),
      age_brackets: asArray(r.age_brackets),
      daily_series: asArray(r.daily_series),
      message_types: asArray(r.message_types),
      chat_modes: asArray(r.chat_modes),
      report_reasons: asArray(r.report_reasons),
      users: asArray(r.users),
      reports: asArray(r.reports),
      deletions: asArray(r.deletions),
      blocks: asArray(r.blocks),
      moderation_actions: asArray(r.moderation_actions),
    };
  }

  function serverNowMs() {
    return Date.now() + (state.serverClockOffsetMs || 0);
  }

  function effectiveModerationStatus(u) {
    if (!u) return 'active';
    const raw = String(u.moderation_status || u.reported_moderation_status || 'active').toLowerCase();
    const until = u.banned_until || u.reported_banned_until || null;
    if (raw === 'banned') return 'banned';
    if (raw === 'suspended') {
      if (!until) return 'suspended';
      return new Date(until).getTime() > serverNowMs() ? 'suspended' : 'active';
    }
    if (raw === 'warned') return 'warned';
    return 'active';
  }

  function moderationBadgeHtml(u, includeActive = false) {
    if (!u) return '';
    const st = effectiveModerationStatus(u);
    const src = String(u.ban_source || u.reported_ban_source || '').toLowerCase();
    const warnCnt = Number(u.warning_count ?? u.reported_warning_count ?? 0);
    const appealSt = String(u.appeal_status || u.reported_appeal_status || '').toLowerCase();
    const parts = [];

    if (st === 'banned') {
      parts.push(
        src === 'anti_mod'
          ? '<span class="chip chip-rose">Modded APK Ban</span>'
          : '<span class="chip chip-rose">Permanently Banned</span>'
      );
    } else if (st === 'suspended') {
      parts.push('<span class="chip chip-amber">Suspended</span>');
    } else if (st === 'warned' || warnCnt > 0) {
      parts.push(`<span class="chip chip-amber">Warned (${fmtNumber(Math.max(1, warnCnt))})</span>`);
    } else if (includeActive) {
      parts.push('<span class="chip chip-emerald">Good Standing</span>');
    }

    if (appealSt === 'pending') {
      parts.push('<span class="chip chip-violet">Appeal Pending</span>');
    }
    return parts.join(' ');
  }

  function formatCountdownMs(ms) {
    const clamped = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatModActionLabel(action) {
    const a = String(action || '').toLowerCase();
    if (a === 'warn') return 'Official Warning';
    if (a === 'suspend_24h') return 'Suspended 24h';
    if (a === 'suspend_3d') return 'Suspended 3d';
    if (a === 'suspend_7d') return 'Suspended 7d';
    if (a === 'suspend_30d') return 'Suspended 30d';
    if (a === 'ban') return 'Permanent Ban';
    if (a === 'unban') return 'Access Restored';
    if (a === 'reject_appeal') return 'Appeal Upheld';
    return action || 'Moderation';
  }

  function deriveFunnelFromOverview(ov) {
    const users = asArray(ov?.users);
    const total = Number(ov?.kpis?.total_users ?? users.length);
    const withPhoto = users.filter((u) => Boolean(safeImageUrl(u.image_url))).length;
    const chatted = Math.min(total, Number(ov?.kpis?.total_chats || 0) > 0 ? Math.max(1, withPhoto) : 0);
    const madeFriend = Math.min(total, Number(ov?.kpis?.friend_chats || 0));
    return [
      { stage: 'Signed up', count: total },
      { stage: 'Added a photo', count: withPhoto },
      { stage: 'Had a conversation', count: chatted },
      { stage: 'Made a friend', count: madeFriend },
    ];
  }

  function buildFallbackInsightsFromOverview(ov) {
    const users = asArray(ov?.users);
    const now = Date.now();
    const dayMs = 86400000;
    const dau = users.filter(
      (u) => u.is_online || (u.last_seen && now - new Date(u.last_seen).getTime() <= dayMs)
    ).length;
    const wau = users.filter(
      (u) => u.is_online || (u.last_seen && now - new Date(u.last_seen).getTime() <= 7 * dayMs)
    ).length;
    const mau = users.filter(
      (u) => u.is_online || (u.last_seen && now - new Date(u.last_seen).getTime() <= 30 * dayMs)
    ).length;
    const total = Number(ov?.kpis?.total_users ?? users.length);
    const stickiness_pct = mau > 0 ? +((dau / mau) * 100).toFixed(1) : 0;

    return {
      active: { dau, wau, mau, total, stickiness_pct },
      app_versions: [],
      devices: [],
      bug_counts: {
        total: 0,
        new_count: 0,
        triaged: 0,
        fixed: 0,
        wont_fix: 0,
        crashes: 0,
        last_7d: 0,
      },
      bug_reports: [],
      activity_heatmap: [],
      funnel: deriveFunnelFromOverview(ov),
    };
  }

  function normalizeInsights(raw, ov) {
    if (!raw || typeof raw !== 'object') {
      return buildFallbackInsightsFromOverview(ov);
    }
    const fallback = buildFallbackInsightsFromOverview(ov);
    const funnel = asArray(raw.funnel);
    return {
      active: raw.active || fallback.active,
      app_versions: asArray(raw.app_versions),
      devices: asArray(raw.devices),
      bug_counts: raw.bug_counts || fallback.bug_counts,
      bug_reports: asArray(raw.bug_reports),
      activity_heatmap: asArray(raw.activity_heatmap),
      funnel: funnel.length > 0 ? funnel : fallback.funnel,
    };
  }

  /* ------------------------------------------------------------------------
     Demo Preview Dataset (Strictly used ONLY when `?demo=1`)
     ------------------------------------------------------------------------ */
  function createDemoDataset() {
    const now = Date.now();
    const hrs = (h) => new Date(now - h * 3600 * 1000).toISOString();
    const days = (d) => new Date(now - d * 86400 * 1000).toISOString();

    const daily_series = [];
    for (let i = 29; i >= 0; i--) {
      const dt = new Date(now - i * 86400 * 1000);
      const dayStr = dt.toISOString().slice(0, 10);
      const wave = Math.max(0, Math.round(Math.sin((30 - i) * 0.35) * 2 + (i < 10 ? 3 : 1)));
      const signups = i % 5 === 0 ? wave + 2 : wave;
      const deletions = i === 12 || i === 4 ? 1 : 0;
      const messages = Math.max(14, Math.round((32 - i) * 4.6 + (i % 3) * 22));
      daily_series.push({ day: dayStr, signups, deletions, messages });
    }

    const users = [
      {
        id: 'a91f4c10-81bc-4e82-9a14-01f98a220101',
        display_name: 'Nadia Namukasa',
        email: 'nadia.namukasa@mak.ac.ug',
        gender: 'Female',
        age: 22,
        image_url: '',
        is_online: true,
        last_seen: hrs(0.05),
        created_at: days(18),
        reports_received: 0,
        reports_filed: 1,
      },
      {
        id: 'b82e1d20-44c1-4b91-83d1-02f98a220102',
        display_name: 'Trevor Mugisha',
        email: 'trevor.mugisha@gmail.com',
        gender: 'Male',
        age: 24,
        image_url: '',
        is_online: true,
        last_seen: hrs(0.1),
        created_at: days(21),
        reports_received: 0,
        reports_filed: 0,
      },
      {
        id: 'c73d9e30-22a4-4f10-91a2-03f98a220103',
        display_name: 'Amina Nakato',
        email: 'amina.nakato@ucu.ac.ug',
        gender: 'Female',
        age: 21,
        image_url: '',
        is_online: true,
        last_seen: hrs(0.2),
        created_at: days(14),
        reports_received: 0,
        reports_filed: 1,
      },
      {
        id: 'd64c8f40-19b8-4c44-80e5-04f98a220104',
        display_name: 'Kelvin Ochieng',
        email: 'kelvin.ochieng@outlook.com',
        gender: 'Male',
        age: 26,
        image_url: '',
        is_online: false,
        last_seen: hrs(3.5),
        created_at: days(16),
        reports_received: 2,
        reports_filed: 0,
        moderation_status: 'suspended',
        banned_until: new Date(now + 22 * 3600 * 1000).toISOString(),
        ban_reason: 'Spam or off-platform solicitation — pasting external link repeatedly.',
        ban_source: 'admin',
        banned_at: hrs(2),
        warning_count: 1,
        tamper_strikes: 0,
        appeal_status: 'pending',
        appeal_message:
          'Hi Penguin team, I shared our university study group link once and did not realize external links were restricted. I will keep chats strictly on Penguin — please review.',
        appeal_submitted_at: hrs(0.6),
      },
      {
        id: 'e55b7a50-67f2-4d39-99b4-05f98a220105',
        display_name: 'Chloe Atim',
        email: 'chloe.atim@gmail.com',
        gender: 'Female',
        age: 23,
        image_url: '',
        is_online: true,
        last_seen: hrs(0.08),
        created_at: days(9),
        reports_received: 0,
        reports_filed: 1,
        moderation_status: 'active',
        warning_count: 0,
      },
      {
        id: 'f44a6b60-12e3-4c88-90c1-06f98a220106',
        display_name: 'Brian Kasozi',
        email: 'brian.kasozi@gmail.com',
        gender: 'Male',
        age: 25,
        image_url: '',
        is_online: false,
        last_seen: hrs(1.2),
        created_at: days(7),
        reports_received: 1,
        reports_filed: 0,
        moderation_status: 'banned',
        banned_until: null,
        ban_reason:
          'Unofficial or modified Penguin app / suspicious activity detected. Download the official app from penguin-app.github.io.',
        ban_source: 'anti_mod',
        banned_at: hrs(1.1),
        warning_count: 0,
        tamper_strikes: 1,
        appeal_status: null,
      },
    ];

    const overview = normalizeOverview({
      generated_at: new Date().toISOString(),
      kpis: {
        total_users: 48,
        online_now: 9,
        new_7d: 14,
        new_30d: 48,
        restricted_users: 2,
        tamper_bans: 1,
        pending_appeals: 1,
        deleted_total: 2,
        deleted_30d: 2,
        avg_days_before_leaving: 4.5,
        retention_pct: 96.0,
        open_reports: 3,
        total_reports: 4,
        unique_reported_users: 2,
        unique_reporters: 3,
        total_blocks: 3,
        total_chats: 84,
        anon_chats: 69,
        friend_chats: 15,
        voice_chats: 22,
        reveal_rate_pct: 17.9,
        total_messages: 2460,
        messages_24h: 318,
        total_calls: 37,
        total_voice_minutes: 146.5,
        active_queue: 4,
      },
      gender_breakdown: [
        { gender: 'Male', count: 25, pct: 52.1, online_count: 4 },
        { gender: 'Female', count: 20, pct: 41.7, online_count: 4 },
        { gender: 'Unspecified', count: 3, pct: 6.2, online_count: 1 },
      ],
      deletion_gender_breakdown: [
        { gender: 'Male', count: 1, pct: 50.0 },
        { gender: 'Female', count: 1, pct: 50.0 },
      ],
      age_brackets: [
        { bracket: '18–20', count: 11 },
        { bracket: '21–24', count: 23 },
        { bracket: '25–29', count: 10 },
        { bracket: '30–34', count: 3 },
        { bracket: '35+', count: 1 },
      ],
      daily_series,
      message_types: [
        { type: 'Text', count: 1980 },
        { type: 'Audio Note', count: 245 },
        { type: 'Image', count: 148 },
        { type: 'Voice Call', count: 87 },
      ],
      chat_modes: [
        { category: 'Anonymous Chat', count: 69 },
        { category: 'Voice Match', count: 22 },
        { category: 'Revealed Friends', count: 15 },
      ],
      report_reasons: [
        { reason: 'Spam or off-platform solicitation', count: 2 },
        { reason: 'Unofficial / Modded APK Detected', count: 1 },
        { reason: 'Rude language during anonymous chat', count: 1 },
      ],
      users,
      reports: [
        {
          id: 'rep-demo-0',
          status: 'open',
          reason: 'Unofficial / Modded APK Detected',
          admin_notes: 'Auto-Ban Shield: modified_signature (pkg=com.example.penguin_app)',
          created_at: hrs(1.1),
          reviewed_at: null,
          reporter_id: users[5].id,
          reporter_name: 'Brian Kasozi',
          reporter_email: 'brian.kasozi@gmail.com',
          reported_user_id: users[5].id,
          reported_name: 'Brian Kasozi',
          reported_email: 'brian.kasozi@gmail.com',
          reported_gender: 'Male',
          reported_is_active: true,
          reported_total_reports: 1,
          reported_moderation_status: 'banned',
          reported_ban_source: 'anti_mod',
        },
        {
          id: 'rep-demo-1',
          status: 'open',
          reason: 'Spam or off-platform solicitation — pasting external link repeatedly.',
          admin_notes: '',
          created_at: hrs(2.4),
          reviewed_at: null,
          reporter_id: users[0].id,
          reporter_name: 'Nadia Namukasa',
          reporter_email: 'nadia.namukasa@mak.ac.ug',
          reported_user_id: users[3].id,
          reported_name: 'Kelvin Ochieng',
          reported_email: 'kelvin.ochieng@outlook.com',
          reported_gender: 'Male',
          reported_is_active: true,
          reported_total_reports: 2,
          reported_moderation_status: 'suspended',
          reported_banned_until: users[3].banned_until,
          reported_warning_count: 1,
          reported_appeal_status: 'pending',
          reported_appeal_message: users[3].appeal_message,
        },
        {
          id: 'rep-demo-2',
          status: 'open',
          reason: 'Rude language during anonymous chat.',
          admin_notes: '',
          created_at: hrs(9.5),
          reviewed_at: null,
          reporter_id: users[2].id,
          reporter_name: 'Amina Nakato',
          reporter_email: 'amina.nakato@ucu.ac.ug',
          reported_user_id: users[3].id,
          reported_name: 'Kelvin Ochieng',
          reported_email: 'kelvin.ochieng@outlook.com',
          reported_gender: 'Male',
          reported_is_active: true,
          reported_total_reports: 2,
          reported_moderation_status: 'suspended',
          reported_banned_until: users[3].banned_until,
          reported_warning_count: 1,
          reported_appeal_status: 'pending',
          reported_appeal_message: users[3].appeal_message,
        },
      ],
      moderation_actions: [
        {
          id: 'ma-demo-1',
          target_uid: users[5].id,
          target_name: 'Brian Kasozi',
          target_email: 'brian.kasozi@gmail.com',
          admin_email: 'Anti-Mod Shield (Automated)',
          action: 'ban',
          reason: 'Auto-Ban Shield: modified_signature (pkg=com.example.penguin_app)',
          duration_hours: null,
          banned_until: null,
          created_at: hrs(1.1),
        },
        {
          id: 'ma-demo-2',
          target_uid: users[3].id,
          target_name: 'Kelvin Ochieng',
          target_email: 'kelvin.ochieng@outlook.com',
          admin_email: 'sergiobrey7@gmail.com',
          action: 'suspend_24h',
          reason: 'Spam or off-platform solicitation — pasting external link repeatedly.',
          duration_hours: 24,
          banned_until: users[3].banned_until,
          created_at: hrs(2.0),
        },
      ],
      deletions: [
        {
          id: 'del-demo-1',
          deleted_user_id: '991a0011-aaaa-4111-8111-000000000001',
          display_name: 'Sharon Nabirye',
          email: 'sharon.nabirye@gmail.com',
          gender: 'Female',
          age_at_deletion: 22,
          joined_at: days(10),
          deleted_at: days(4),
          days_active: 6,
          reports_received: 0,
          reason: 'Re-registering with university email',
        },
      ],
      blocks: [],
    });

    const activity_heatmap = [];
    for (let dow = 1; dow <= 7; dow++) {
      for (let hour = 0; hour < 24; hour++) {
        let base = 0;
        if (hour >= 19 && hour <= 22) base = 14 + ((dow * 3 + hour) % 15);
        else if (hour >= 12 && hour <= 15) base = 5 + ((dow + hour) % 7);
        else if (hour === 23 || hour === 0) base = 6 + (dow % 5);
        if (dow === 5 && hour === 21) base = 38;
        if (base > 0) activity_heatmap.push({ dow, hour, count: base });
      }
    }

    const insights = normalizeInsights(
      {
        active: { dau: 21, wau: 36, mau: 45, total: 48, stickiness_pct: 46.7 },
        app_versions: [
          { version: '1.0.6', build: 2007, users: 36, last_seen: hrs(0.05) },
          { version: '1.0.5', build: 2005, users: 9, last_seen: hrs(2.1) },
          { version: 'Unknown (pre-updater)', build: null, users: 3, last_seen: null },
        ],
        devices: [
          { device: 'Samsung Galaxy A54', users: 14 },
          { device: 'Tecno Camon 20 Pro', users: 11 },
          { device: 'Infinix Note 30', users: 9 },
          { device: 'Google Pixel 7a', users: 8 },
          { device: 'Redmi Note 12', users: 6 },
        ],
        bug_counts: {
          total: 3,
          new_count: 1,
          triaged: 1,
          fixed: 1,
          wont_fix: 0,
          crashes: 0,
          last_7d: 3,
        },
        bug_reports: [
          {
            id: 'bug-demo-1',
            category: 'idea',
            message: 'Subtle faint purple ring around friend avatars looks super clean in v1.0.6!',
            status: 'new',
            admin_notes: '',
            created_at: hrs(2.2),
            resolved_at: null,
            app_version: '1.0.6',
            app_build: '2007',
            device_model: 'Samsung Galaxy A54',
            os_version: '14',
            user_id: users[0].id,
            reporter_name: 'Nadia Namukasa',
            reporter_email: 'nadia.namukasa@mak.ac.ug',
          },
        ],
        activity_heatmap,
        funnel: [
          { stage: 'Signed up', count: 48 },
          { stage: 'Added a photo', count: 44 },
          { stage: 'Had a conversation', count: 38 },
          { stage: 'Made a friend', count: 15 },
        ],
      },
      overview
    );

    return { overview, insights };
  }

  /* ------------------------------------------------------------------------
     Authentication & Session Lifecycle
     ------------------------------------------------------------------------ */
  function isAdminUser(user) {
    return Boolean(user && user.app_metadata && user.app_metadata.role === 'admin');
  }

  function showAuthScreen() {
    stopAutoRefresh();
    $('app-view').classList.add('hidden');
    $('auth-view').classList.remove('hidden');
  }

  function showAppScreen(user) {
    state.user = user;
    const email = user?.email || 'sergiobrey7@gmail.com';
    $('admin-email').textContent = email;
    $('admin-avatar').textContent = email.slice(0, 1).toUpperCase();
    $('admin-role-label').textContent = state.isDemo ? 'Demo Preview' : 'Super Admin';
    $('demo-banner').classList.toggle('hidden', !state.isDemo);
    $('demo-pill-inline').classList.toggle('hidden', !state.isDemo);
    $('auth-view').classList.add('hidden');
    $('app-view').classList.remove('hidden');
  }

  function enterDemoMode() {
    const { overview, insights } = createDemoDataset();
    state.data = overview;
    state.insights = insights;
    state.insightsDegraded = false;
    state.broadcastInfo = {
      total_users: Number(overview?.kpis?.total_users || 48),
      push_users: 39,
      broadcasts: [
        {
          id: 'bcast-demo-1',
          admin_email: 'sergiobrey7@gmail.com',
          title: 'Penguin Alpha v1.0.8 Live',
          body: 'Zero-trust anti-mod shield, smoother 120Hz chat physics, and automatic frosted in-app updates are live.',
          status: 'sent',
          delay_minutes: 3,
          send_push: true,
          recipients_count: 48,
          push_tokens_count: 39,
          push_sent_count: 39,
          sent_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
          created_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        },
      ],
      direct_messages: [
        {
          id: 'dm-demo-1',
          target_uid: overview.users[3].id,
          target_name: 'Kelvin Ochieng',
          target_email: 'kelvin.ochieng@outlook.com',
          direction: 'inbound',
          kind: 'appeal',
          admin_email: 'Member Appeal',
          title: 'Account Review / Unban Request',
          body: overview.users[3].appeal_message,
          status: 'sent',
          send_push: false,
          push_delivered: false,
          sent_at: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 36 * 60 * 1000).toISOString(),
        },
        {
          id: 'dm-demo-2',
          target_uid: overview.users[3].id,
          target_name: 'Kelvin Ochieng',
          target_email: 'kelvin.ochieng@outlook.com',
          direction: 'outbound',
          kind: 'suspension',
          admin_email: 'sergiobrey7@gmail.com',
          title: 'Account Temporarily Suspended',
          body: 'Your Penguin account has been suspended for 24 hours. Reason: Spam or off-platform solicitation — pasting external link repeatedly.',
          status: 'sent',
          send_push: true,
          push_delivered: true,
          sent_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
          created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        },
        {
          id: 'dm-demo-3',
          target_uid: overview.users[5].id,
          target_name: 'Brian Kasozi',
          target_email: 'brian.kasozi@gmail.com',
          direction: 'outbound',
          kind: 'ban',
          admin_email: 'Anti-Mod Shield',
          title: 'Account Restricted — Unofficial App Detected',
          body: 'Unofficial or modified Penguin app / suspicious activity detected. Download the official app from penguin-app.github.io.',
          status: 'sent',
          send_push: false,
          push_delivered: false,
          sent_at: new Date(Date.now() - 66 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 66 * 60 * 1000).toISOString(),
        },
        {
          id: 'dm-demo-4',
          target_uid: overview.users[0].id,
          target_name: 'Nadia Namukasa',
          target_email: 'nadia.namukasa@mak.ac.ug',
          direction: 'outbound',
          kind: 'direct',
          admin_email: 'sergiobrey7@gmail.com',
          title: 'Thank You for Your Safety Report',
          body: 'Thanks Nadia! Penguin Trust & Safety reviewed your report and took enforcement action.',
          status: 'sent',
          send_push: true,
          push_delivered: true,
          sent_at: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
        },
      ],
    };
    showAppScreen({ email: 'sergiobrey7@gmail.com', demo: true });
    $('sync-status').textContent = 'Demo Preview Mode · Sample Alpha Telemetry';
    renderAll();
    probeBackendHealth(true);
  }

  async function initSession() {
    const { data, error } = await sb.auth.getSession();
    if (error || !data?.session?.user) {
      showAuthScreen();
      return;
    }
    const user = data.session.user;
    if (!isAdminUser(user)) {
      await sb.auth.signOut();
      showAuthAlert('Access denied: this account does not have Penguin EIS admin privileges.');
      showAuthScreen();
      return;
    }
    showAppScreen(user);
    await loadDashboard(false);
    probeBackendHealth(true);
    startAutoRefresh();
  }

  async function handleLogin(ev) {
    ev.preventDefault();
    showAuthAlert('');

    const email = $('login-email').value.trim();
    const password = $('login-password').value;
    const btn = $('login-submit');
    const lbl = btn.querySelector('.btn-label');
    const spn = btn.querySelector('.btn-spinner');

    btn.disabled = true;
    lbl.textContent = 'Verifying credentials…';
    spn.classList.remove('hidden');

    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const user = data?.user;
      if (!isAdminUser(user)) {
        await sb.auth.signOut();
        showAuthAlert('Signed in, but your account is not authorized as a Penguin EIS admin.');
        return;
      }

      $('login-password').value = '';
      showAppScreen(user);
      await loadDashboard(false);
      probeBackendHealth(true);
      startAutoRefresh();
      showToast('Signed in to Penguin EIS Command Center');
    } catch (err) {
      const rawMsg = err?.message || 'Unable to sign in. Please check your credentials.';
      if (/invalid login credentials/i.test(rawMsg)) {
        showAuthAlert(
          `Incorrect password for ${email}. Enter your Penguin admin password or click "Send recovery email to this address" below.`
        );
      } else {
        showAuthAlert(rawMsg);
      }
    } finally {
      btn.disabled = false;
      lbl.textContent = 'Launch EIS Command Center';
      spn.classList.add('hidden');
    }
  }

  async function handleInlinePasswordReset() {
    if (!sb) return;
    const email = ($('login-email')?.value || '').trim();
    if (!email || !email.includes('@')) {
      showAuthAlert('Enter your administrator email address above first.');
      return;
    }
    const btn = $('btn-inline-reset');
    if (btn) btn.disabled = true;
    showAuthAlert('');
    try {
      const resetUrl = new URL('../reset-password/', window.location.href).href.split('?')[0];
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: resetUrl });
      if (error) throw error;
      showAuthAlert(
        `Recovery email requested for ${email}! Check your inbox & spam folder, then click "Have a reset code? →" below.`,
        true
      );
    } catch (err) {
      showAuthAlert(err?.message || 'Could not send recovery email right now.');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleLogout() {
    stopAutoRefresh();
    if (state.isDemo) {
      window.location.href = './';
      return;
    }
    if (sb) {
      await sb.auth.signOut();
    }
    state.data = null;
    state.insights = null;
    state.user = null;
    showAuthScreen();
    showToast('Signed out');
  }

  /* ------------------------------------------------------------------------
     Parallel RPC Fetching (`eis_get_overview`, `eis_get_insights`, `eis_get_broadcast_history`)
     ------------------------------------------------------------------------ */
  async function loadDashboard(silent = false) {
    if (state.isDemo) {
      renderAll();
      return;
    }
    if (state.loading) return;
    state.loading = true;
    const icon = $('refresh-icon');
    if (icon) icon.classList.add('spinning');

    try {
      const [ovRes, inRes, bcRes] = await Promise.allSettled([
        sb.rpc('eis_get_overview'),
        sb.rpc('eis_get_insights'),
        sb.rpc('eis_get_broadcast_history'),
      ]);

      if (ovRes.status === 'rejected') throw ovRes.reason;
      if (ovRes.value.error) throw ovRes.value.error;

      const overview = normalizeOverview(ovRes.value.data);
      state.data = overview;

      if (inRes.status === 'fulfilled' && !inRes.value.error && inRes.value.data) {
        state.insights = normalizeInsights(inRes.value.data, overview);
        state.insightsDegraded = false;
      } else {
        state.insights = buildFallbackInsightsFromOverview(overview);
        state.insightsDegraded = true;
      }

      if (bcRes.status === 'fulfilled' && !bcRes.value.error && bcRes.value.data) {
        const bcPayload = bcRes.value.data;
        if (bcPayload.server_now) {
          const srvMs = new Date(bcPayload.server_now).getTime();
          if (Number.isFinite(srvMs)) {
            state.serverClockOffsetMs = srvMs - Date.now();
          }
        }
        state.broadcastInfo = {
          total_users: Number(bcPayload.total_users ?? overview.kpis?.total_users ?? 0),
          push_users: Number(bcPayload.push_users ?? 0),
          broadcasts: asArray(bcPayload.broadcasts),
          direct_messages: asArray(bcPayload.direct_messages),
        };
      } else {
        state.broadcastInfo = {
          total_users: Number(overview.kpis?.total_users ?? 0),
          push_users: 0,
          broadcasts: asArray(state.broadcastInfo?.broadcasts),
          direct_messages: asArray(state.broadcastInfo?.direct_messages),
        };
      }

      renderAll();

      const syncedAt = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      $('sync-status').textContent = state.insightsDegraded
        ? `Synced live (overview mode) · ${syncedAt}`
        : `Synced live · ${syncedAt}`;
    } catch (err) {
      console.error('EIS load error:', err);
      $('sync-status').textContent = 'Sync failed — check admin session';
      if (!silent) {
        showToast(err?.message || 'Failed to load EIS telemetry', true);
      }
      if (String(err?.code) === '42501') {
        await handleLogout();
        showAuthAlert('Session no longer has admin access.');
      }
    } finally {
      state.loading = false;
      if (icon) icon.classList.remove('spinning');
    }
  }

  function startAutoRefresh() {
    stopAutoRefresh();
    if (state.isDemo) return;
    const toggle = $('auto-refresh-toggle');
    if (!toggle || !toggle.checked) return;
    state.refreshTimer = setInterval(() => {
      if (!document.hidden && state.user) {
        loadDashboard(true);
      }
    }, 30000);
  }

  function stopAutoRefresh() {
    if (state.refreshTimer) {
      clearInterval(state.refreshTimer);
      state.refreshTimer = null;
    }
  }

  /* ------------------------------------------------------------------------
     Live Backend & APK Gateway Infrastructure Probe (Tab 6)
     ------------------------------------------------------------------------ */
  async function probeBackendHealth(silent = false) {
    const dbStatusEl = $('probe-db-status');
    const dbMetaEl = $('probe-db-meta');
    const apkStatusEl = $('probe-apk-status');
    const apkMetaEl = $('probe-apk-meta');
    const btn = $('btn-probe-health');
    if (btn) btn.disabled = true;

    try {
      const t0 = performance.now();
      const [hRes, aRes] = await Promise.allSettled([
        fetch(`${SUPABASE_URL}/functions/v1/health`, { cache: 'no-store' }),
        fetch(`${SUPABASE_URL}/functions/v1/download-apk?meta=1`, { cache: 'no-store' }),
      ]);
      const elapsed = Math.round(performance.now() - t0);

      if (hRes.status === 'fulfilled' && hRes.value.ok) {
        const body = await hRes.value.json().catch(() => ({}));
        if (dbStatusEl) {
          dbStatusEl.className = 'chip chip-emerald';
          dbStatusEl.textContent = `Healthy · ${elapsed}ms`;
        }
        if (dbMetaEl) {
          dbMetaEl.textContent = `Postgres SELECT verified · latest_version ${body.latest_version || 'ok'}`;
        }
      } else {
        if (dbStatusEl) {
          dbStatusEl.className = 'chip chip-rose';
          dbStatusEl.textContent = 'Check Failed';
        }
        if (dbMetaEl) dbMetaEl.textContent = 'Could not reach /functions/v1/health';
      }

      if (aRes.status === 'fulfilled' && aRes.value.ok) {
        const meta = await aRes.value.json().catch(() => ({}));
        const mb = meta.size ? `${(Number(meta.size) / (1024 * 1024)).toFixed(1)} MB` : 'Direct stream';
        if (apkStatusEl) {
          apkStatusEl.className = 'chip chip-violet';
          apkStatusEl.textContent = meta.tag_name || 'Online';
        }
        if (apkMetaEl) {
          apkMetaEl.textContent = `${meta.name || 'penguin.apk'} (${mb}) · Direct binary redirect ready`;
        }
      } else {
        if (apkStatusEl) {
          apkStatusEl.className = 'chip chip-amber';
          apkStatusEl.textContent = 'Unavailable';
        }
        if (apkMetaEl) apkMetaEl.textContent = 'Could not read APK release metadata';
      }

      if (!silent) showToast('Live backend & APK gateway verified');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Master Render Orchestrator
     ------------------------------------------------------------------------ */
  function renderAll() {
    if (!state.data) return;
    const d = state.data;
    const ins = state.insights || buildFallbackInsightsFromOverview(d);

    $('nav-badge-users').textContent = fmtNumber(d.kpis.total_users);
    $('nav-badge-deletions').textContent = fmtNumber(d.kpis.deleted_total);
    $('nav-badge-blocks').textContent = fmtNumber(d.kpis.total_blocks);

    const newBugs = Number(ins.bug_counts?.new_count || 0);
    const totalBugs = Number(ins.bug_counts?.total || 0);
    const bugBadge = $('nav-badge-bugs');
    bugBadge.textContent = fmtNumber(newBugs > 0 ? newBugs : totalBugs);
    bugBadge.classList.toggle('pill-alert', newBugs > 0);

    const openRep = Number(d.kpis.open_reports || 0);
    const pendingApp = Number(d.kpis.pending_appeals || 0);
    const modAlertTotal = openRep + pendingApp;
    const repBadge = $('nav-badge-reports');
    repBadge.textContent = fmtNumber(modAlertTotal);
    repBadge.classList.toggle('hidden', modAlertTotal === 0);

    renderExecutiveSignals(d, ins);
    renderOverview(d, ins);
    renderUsersSection(d);
    renderBugsSection(d, ins);
    renderReportsSection(d);
    renderDeletionsSection(d);
    renderSafetySection(d);
    renderBroadcastSection(d);
    syncCountdownLoop();

    if (state.activeDrawerUserId && !$('user-drawer')?.classList.contains('hidden')) {
      openUserDrawer(state.activeDrawerUserId);
    }
  }

  /* ------------------------------------------------------------------------
     EXECUTIVE LAUNCH SIGNALS ENGINE (Original 5 Signals)
     ------------------------------------------------------------------------ */
  function isKnownApkVersion(v) {
    if (!v || !v.version) return false;
    return !String(v.version).toLowerCase().includes('unknown');
  }

  function formatVersionLabel(v) {
    if (!v || !v.version) return 'Pre-updater';
    if (!isKnownApkVersion(v)) return String(v.version);
    const hasBuild = v.build !== null && v.build !== undefined && String(v.build) !== '';
    return hasBuild ? `v${v.version}+${v.build}` : `v${v.version}`;
  }

  function formatBugApkTag(b) {
    if (!b || !b.app_version) return 'APK N/A';
    const hasBuild =
      b.app_build !== null && b.app_build !== undefined && String(b.app_build) !== '';
    return hasBuild ? `v${b.app_version}+${b.app_build}` : `v${b.app_version}`;
  }

  function formatDeviceOsTag(b) {
    const dev = b?.device_model ? String(b.device_model).trim() : '';
    const os = b?.os_version ? String(b.os_version).trim() : '';
    const osPretty = os ? (/android|ios/i.test(os) ? os : `Android ${os}`) : '';
    if (dev && osPretty) return `${dev} · ${osPretty}`;
    return dev || osPretty || 'Device N/A';
  }

  function sortVersionsDesc(versions) {
    return [...asArray(versions)].sort((a, b) => {
      const aKnown = isKnownApkVersion(a) ? 1 : 0;
      const bKnown = isKnownApkVersion(b) ? 1 : 0;
      if (bKnown !== aKnown) return bKnown - aKnown;
      const bBuild = Number(b.build ?? -1);
      const aBuild = Number(a.build ?? -1);
      if (bBuild !== aBuild) return bBuild - aBuild;
      return String(b.version || '').localeCompare(String(a.version || ''), undefined, {
        numeric: true,
      });
    });
  }

  function computePeakHeatmapWindow(heatmap) {
    const cells = asArray(heatmap);
    if (cells.length === 0) return null;
    let best = null;
    let totalEvents = 0;
    for (const c of cells) {
      const cnt = Number(c.count || 0);
      totalEvents += cnt;
      if (!best || cnt > Number(best.count || 0)) best = c;
    }
    if (!best || Number(best.count || 0) === 0) return null;
    const rawDow = Number(best.dow || 1);
    const dow = rawDow === 0 ? 7 : Math.min(7, Math.max(1, rawDow));
    const hr = Number(best.hour || 0);
    return {
      dow,
      dayShort: DOW_NAMES[dow],
      dayFull: DOW_FULL[dow],
      hour: hr,
      windowLabel: `${fmtHourEat(hr)} – ${fmtHourEat((hr + 2) % 24)}`,
      hourLabel: fmtHourEat(hr),
      count: Number(best.count || 0),
      totalEvents,
    };
  }

  function renderExecutiveSignals(d, ins) {
    const k = d.kpis || {};
    const bc = ins.bug_counts || {};
    const act = ins.active || {};
    const totalUsers = Number(k.total_users || 0);
    const onlineNow = Number(k.online_now || 0);
    const activeQueue = Number(k.active_queue || 0);
    const openReports = Number(k.open_reports || 0);
    const newBugs = Number(bc.new_count || 0);
    const crashes = Number(bc.crashes || 0);

    const signals = [];

    // 1. Triage
    if (crashes > 0 || newBugs > 0) {
      signals.push({
        badgeCls: 'badge-rose',
        badge: 'Action Needed',
        title: `${fmtNumber(newBugs)} Untriaged Tester ${newBugs === 1 ? 'Log' : 'Logs'}${
          crashes > 0 ? ` (${fmtNumber(crashes)} Crash)` : ''
        }`,
        body:
          crashes > 0
            ? `Tester crash telemetry needs review before expanding Beta invites.${
                openReports > 0 ? ` Plus ${openReports} open user report(s).` : ''
              }`
            : 'Review new Alpha tester bug & idea submissions to keep release velocity high.',
        cta: 'Triage Bug Queue →',
        jump: 'bugs',
      });
    } else if (openReports > 0) {
      signals.push({
        badgeCls: 'badge-rose',
        badge: 'Action Needed',
        title: `${fmtNumber(openReports)} Open User ${openReports === 1 ? 'Report' : 'Reports'} Pending`,
        body: `${fmtNumber(k.unique_reported_users)} distinct flagged account(s) waiting for admin moderation review.`,
        cta: 'Open Moderation →',
        jump: 'reports',
      });
    } else {
      signals.push({
        badgeCls: 'badge-emerald',
        badge: 'Healthy',
        title: 'Zero Open Alerts or Crashes',
        body: `Moderation and tester bug queues are clear (${fmtNumber(bc.fixed)} bugs fixed, ${fmtNumber(
          k.total_reports
        )} reports handled).`,
        cta: 'Inspect QA Queue →',
        jump: 'bugs',
      });
    }

    // 2. Activation & Friend Reveal
    const funnel = asArray(ins.funnel);
    const fSignup = Number(funnel[0]?.count ?? totalUsers);
    const fConvo = Number(funnel[2]?.count ?? 0);
    const fFriend = Number(funnel[3]?.count ?? 0);
    const revealPct = Number(k.reveal_rate_pct || 0);

    if (fConvo > 0 && (fFriend === 0 || fFriend / fConvo < 0.25)) {
      signals.push({
        badgeCls: 'badge-amber',
        badge: 'Opportunity',
        title: `Friend Reveal Rate (${fmtDecimal(revealPct, 1)}%)`,
        body: `${fmtNumber(k.total_chats)} rooms opened (${fmtNumber(
          k.total_messages
        )} msgs) with ${fmtNumber(k.friend_chats)} mutual friendships formed.`,
        cta: 'Inspect Users →',
        jump: 'users',
      });
    } else {
      const friendRate = fSignup > 0 ? Math.round((fFriend / fSignup) * 100) : 0;
      signals.push({
        badgeCls: 'badge-emerald',
        badge: 'Healthy',
        title: `Healthy Funnel (${friendRate}% Signup → Friend)`,
        body: `${fmtNumber(fConvo)} members chatted and ${fmtNumber(
          fFriend
        )} formed mutual friendships (${fmtDecimal(revealPct, 1)}% reveal).`,
        cta: 'View Cohort →',
        jump: 'users',
      });
    }

    // 3. Match Liquidity
    const genders = asArray(d.gender_breakdown);
    const genderMix =
      genders.length > 0
        ? genders
            .slice(0, 2)
            .map((g) => `${g.gender} ${Math.round(Number(g.pct || 0))}%`)
            .join(' / ')
        : 'No cohort data yet';

    signals.push({
      badgeCls: 'badge-cyan',
      badge: 'Live Pool',
      title: `Match Liquidity (${fmtNumber(onlineNow)} Online · ${fmtNumber(activeQueue)} Queued)`,
      body: `Split is ${genderMix} with ${fmtDecimal(
        act.stickiness_pct || 0,
        1
      )}% DAU/MAU stickiness and ${fmtDecimal(k.retention_pct ?? 100, 1)}% retention.`,
      cta: 'Live Match Queue →',
      jump: 'safety',
    });

    // 4. APK Adoption
    const sortedVers = sortVersionsDesc(ins.app_versions);
    const knownVers = sortedVers.filter(isKnownApkVersion);
    if (knownVers.length > 0) {
      const latest = knownVers[0];
      const latestUsers = Number(latest.users || 0);
      const trackedUsers = sortedVers.reduce((acc, v) => acc + Number(v.users || 0), 0);
      const denom = Math.max(totalUsers, trackedUsers, 1);
      const latestPct = Math.round((latestUsers / denom) * 100);
      const verTag = formatVersionLabel(latest);
      signals.push({
        badgeCls: 'badge-violet',
        badge: 'Release Health',
        title: `${verTag}: ${latestPct}% Adoption`,
        body: `${fmtNumber(latestUsers)} of ${fmtNumber(denom)} devices running the latest APK build.`,
        cta: 'APK Adoption →',
        jump: 'bugs',
      });
    } else {
      signals.push({
        badgeCls: 'badge-violet',
        badge: 'Release Health',
        title: 'APK Build Telemetry Ready',
        body: 'Version adoption bars populate automatically as testers launch builds with OTA heartbeats.',
        cta: 'Open Releases →',
        jump: 'bugs',
      });
    }

    // 5. Peak Window
    const peak = computePeakHeatmapWindow(ins.activity_heatmap);
    signals.push({
      badgeCls: 'badge-cyan',
      badge: 'Peak Window',
      title: peak ? `Peak: ${peak.dayShort} ${peak.hourLabel} EAT` : 'Kampala Heatmap Armed',
      body: peak
        ? `Highest activity clusters ${peak.dayFull} ${peak.windowLabel} Kampala time (${fmtNumber(
            peak.count
          )} events).`
        : '7×24 EAT hourly hotspots highlight your strongest community windows.',
      cta: 'View Heatmap ↓',
      scrollTo: 'heatmap-card',
    });

    const actionCount = signals.filter((s) => s.badge === 'Action Needed').length;
    const oppCount = signals.filter((s) => s.badge === 'Opportunity').length;
    const summaryBadge = $('signals-summary-badge');
    if (actionCount > 0) {
      summaryBadge.className = 'badge-pill badge-rose';
      summaryBadge.textContent = `${actionCount} Action Needed · ${oppCount} Opportunities`;
    } else if (oppCount > 0) {
      summaryBadge.className = 'badge-pill badge-violet';
      summaryBadge.textContent = `0 Blockers · ${oppCount} Growth Opportunity`;
    } else {
      summaryBadge.className = 'badge-pill badge-emerald';
      summaryBadge.textContent = 'All Launch Systems Healthy';
    }

    $('executive-signals-grid').innerHTML = signals
      .map(
        (s) => `
        <article class="signal-card">
          <div>
            <span class="signal-badge ${s.badgeCls}">${escapeHtml(s.badge)}</span>
            <h4 class="signal-title">${escapeHtml(s.title)}</h4>
            <p class="signal-body" style="margin-top:5px">${escapeHtml(s.body)}</p>
          </div>
          <button
            type="button"
            class="signal-cta"
            ${s.jump ? `data-sig-jump="${escapeHtml(s.jump)}"` : ''}
            ${s.scrollTo ? `data-sig-scroll="${escapeHtml(s.scrollTo)}"` : ''}
          >${escapeHtml(s.cta)}</button>
        </article>`
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     TAB 1: ORIGINAL 6-KPI OVERVIEW, CHARTS, FUNNEL & HEATMAP
     ------------------------------------------------------------------------ */
  function renderOverview(d, ins) {
    const k = d.kpis || {};
    const act = ins.active || {};
    const bc = ins.bug_counts || {};
    const series = asArray(d.daily_series);
    const last14 = series.slice(-14);

    const isLight = state.theme === 'light';
    const purpleAccent = isLight ? '#7c3aed' : '#8b5cf6';
    const blueAccent = isLight ? '#2563eb' : '#60a5fa';
    const emeraldAccent = isLight ? '#059669' : '#34d399';

    // 1. Growth & Users
    animateValue($('kpi-total-users'), Number(k.total_users || 0));
    $('kpi-new-7d').textContent = `+${fmtNumber(k.new_7d)} last 7d`;
    $('kpi-new-30d').textContent = `+${fmtNumber(k.new_30d)} in 30d`;
    $('spark-signups').innerHTML = renderSparklineSvg(
      last14.map((s) => s.signups),
      purpleAccent,
      'grad-spark-signups'
    );

    // 2. Active & Stickiness
    const stickiness = Number(act.stickiness_pct || 0);
    animateValue($('kpi-stickiness'), stickiness, { suffix: '%', decimals: 1 });
    $('kpi-dau-mau-line').textContent = `${fmtNumber(act.dau)} DAU · ${fmtNumber(
      act.wau
    )} WAU · ${fmtNumber(act.mau)} MAU`;
    $('ring-stickiness').innerHTML = renderProgressRingSvg(stickiness, emeraldAccent);
    $('kpi-online-now').textContent = `${fmtNumber(k.online_now)} online now`;
    $('kpi-active-queue').textContent = `${fmtNumber(k.active_queue)} in queue`;

    // 3. Engagement & Voice
    animateValue($('kpi-total-messages'), Number(k.total_messages || 0));
    $('kpi-messages-24h').textContent = `${fmtNumber(k.messages_24h)} in 24h`;
    $('kpi-voice-summary').textContent = `${fmtDecimal(
      k.total_voice_minutes,
      1
    )}m voice · ${fmtNumber(k.total_calls)} calls`;
    $('spark-messages').innerHTML = renderSparklineSvg(
      last14.map((s) => s.messages),
      blueAccent,
      'grad-spark-msgs'
    );

    // 4. Friend Reveal Funnel
    const revealPct = Number(k.reveal_rate_pct || 0);
    animateValue($('kpi-reveal-rate'), revealPct, { suffix: '%', decimals: 1 });
    $('kpi-chats-breakdown').textContent = `${fmtNumber(k.friend_chats)} friend · ${fmtNumber(
      k.anon_chats
    )} anon`;
    $('ring-reveal').innerHTML = renderProgressRingSvg(revealPct, purpleAccent);
    $('kpi-total-chats-pill').textContent = `${fmtNumber(k.total_chats)} total rooms`;
    $('kpi-voice-chats-meta').textContent = `${fmtNumber(k.voice_chats)} voice rooms`;

    // 5. Bug Reports & Release Health
    const newBugs = Number(bc.new_count || 0);
    const crashes = Number(bc.crashes || 0);
    animateValue($('kpi-new-bugs'), newBugs);
    $('kpi-crashes-line').textContent = `${fmtNumber(crashes)} crashes · ${fmtNumber(
      bc.fixed
    )} fixed`;
    const sortedVers = sortVersionsDesc(ins.app_versions);
    const knownVers = sortedVers.filter(isKnownApkVersion);
    if (knownVers.length > 0) {
      const topV = knownVers[0];
      $('kpi-latest-apk-box').innerHTML = `
        <span class="tech-tag">${escapeHtml(formatVersionLabel(topV))}</span>
        <span class="muted" style="font-size:11px">${fmtNumber(topV.users)} testers</span>`;
    } else {
      $('kpi-latest-apk-box').innerHTML = `<span class="tech-tag">OTA Ready</span>`;
    }
    const bugPill = $('kpi-bugs-status-pill');
    bugPill.textContent =
      crashes > 0 ? `${crashes} crash alert` : newBugs > 0 ? 'Needs triage' : 'All triaged';
    bugPill.className = `delta-pill ${newBugs > 0 || crashes > 0 ? 'pill-rose' : 'pill-emerald'}`;
    $('kpi-bugs-total-meta').textContent = `${fmtNumber(bc.total)} total · +${fmtNumber(
      bc.last_7d
    )} 7d`;

    // 6. Moderation & Retention
    const openRep = Number(k.open_reports || 0);
    const retPct = Number(k.retention_pct ?? 100);
    animateValue($('kpi-open-reports'), openRep);
    $('kpi-retention-sub').textContent = `${fmtDecimal(retPct, 1)}% retained · ${fmtNumber(
      k.deleted_total
    )} left`;
    $('ring-retention').innerHTML = renderProgressRingSvg(retPct, emeraldAccent);
    const repStatus = $('kpi-reports-status');
    repStatus.textContent = openRep > 0 ? 'Needs review' : 'Queue clear';
    repStatus.className = `delta-pill ${openRep > 0 ? 'pill-amber' : 'pill-emerald'}`;
    $('kpi-total-reports').textContent = `${fmtNumber(k.total_reports)} reports · ${fmtNumber(
      k.total_blocks
    )} blocks`;

    renderGrowthAreaChart(series);
    renderActivationFunnel(ins.funnel);
    renderGenderChart(d.gender_breakdown, Number(k.total_users || 0));
    renderAgeChart(d.age_brackets);
    renderEngagementChart(d);
    renderActivityHeatmap(ins.activity_heatmap);
  }

  function chartThemeTokens() {
    const isLight = state.theme === 'light';
    return {
      grid: isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)',
      ticks: isLight ? '#64748b' : '#8e8e98',
      donutBorder: isLight ? '#ffffff' : '#17171c',
      signupStroke: isLight ? '#7c3aed' : '#8b5cf6',
      msgStroke: isLight ? '#2563eb' : '#60a5fa',
      delStroke: isLight ? '#e11d48' : '#fb7185',
      tooltip: {
        backgroundColor: 'rgba(20, 20, 25, 0.95)',
        titleColor: '#f4f4f5',
        bodyColor: '#d4d4d8',
        borderColor: 'rgba(255, 255, 255, 0.12)',
        borderWidth: 1,
        padding: 10,
        cornerRadius: 10,
      },
    };
  }

  function baseChartScales() {
    const t = chartThemeTokens();
    return {
      x: {
        grid: { color: t.grid, drawBorder: false },
        ticks: { color: t.ticks, font: { size: 11, family: 'Inter' } },
      },
      y: {
        beginAtZero: true,
        grid: { color: t.grid, drawBorder: false },
        ticks: { color: t.ticks, precision: 0, font: { size: 11, family: 'Inter' } },
      },
    };
  }

  function renderGrowthAreaChart(series) {
    if (typeof Chart === 'undefined') return;
    const canvas = $('chart-growth');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const t = chartThemeTokens();

    const labels = series.map((s) => String(s.day || '').slice(5));
    const signups = series.map((s) => Number(s.signups || 0));
    const messages = series.map((s) => Number(s.messages || 0));
    const deletions = series.map((s) => Number(s.deletions || 0));

    const gradViolet = ctx.createLinearGradient(0, 0, 0, 270);
    gradViolet.addColorStop(0, 'rgba(124, 58, 237, 0.30)');
    gradViolet.addColorStop(1, 'rgba(124, 58, 237, 0.0)');

    const gradBlue = ctx.createLinearGradient(0, 0, 0, 270);
    gradBlue.addColorStop(0, 'rgba(59, 130, 246, 0.18)');
    gradBlue.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

    if (charts.growth) charts.growth.destroy();
    charts.growth = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'New Signups',
            data: signups,
            yAxisID: 'y',
            borderColor: t.signupStroke,
            backgroundColor: gradViolet,
            fill: true,
            tension: 0.38,
            borderWidth: 2.5,
            pointRadius: 2,
            pointHoverRadius: 5,
          },
          {
            label: 'Messages Sent',
            data: messages,
            yAxisID: 'y1',
            borderColor: t.msgStroke,
            backgroundColor: gradBlue,
            fill: true,
            tension: 0.38,
            borderWidth: 2.1,
            pointRadius: 0,
            pointHoverRadius: 5,
          },
          {
            label: 'Deleted / Left',
            data: deletions,
            yAxisID: 'y',
            borderColor: t.delStroke,
            fill: false,
            tension: 0.35,
            borderWidth: 1.8,
            borderDash: [5, 4],
            pointRadius: 2,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: t.tooltip },
        scales: {
          x: {
            grid: { color: t.grid, drawBorder: false },
            ticks: { color: t.ticks, maxTicksLimit: 10, font: { size: 11 } },
          },
          y: {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            grid: { color: t.grid, drawBorder: false },
            ticks: { color: t.ticks, precision: 0, font: { size: 11 } },
          },
          y1: {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            ticks: { color: t.msgStroke, precision: 0, font: { size: 11 } },
          },
        },
      },
    });
  }

  function renderActivationFunnel(funnel) {
    const stages = asArray(funnel);
    const container = $('activation-funnel-bars');
    if (stages.length === 0) {
      container.innerHTML = '<div class="muted">No funnel telemetry available yet.</div>';
      return;
    }

    const topCount = Math.max(1, Number(stages[0]?.count || 0));
    const firstRaw = Number(stages[0]?.count || 0);
    const lastRaw = Number(stages[stages.length - 1]?.count || 0);
    const endToEnd = firstRaw > 0 ? Math.round((lastRaw / firstRaw) * 100) : 0;
    $('funnel-overall-badge').textContent = `${endToEnd}% Signup → Friend`;

    const gradients = [
      'linear-gradient(90deg, #475569, #64748b)',
      'linear-gradient(90deg, #2563eb, #60a5fa)',
      'linear-gradient(90deg, #4f46e5, #818cf8)',
      'linear-gradient(90deg, #6d28d9, #8b5cf6)',
    ];

    container.innerHTML = stages
      .map((st, idx) => {
        const count = Number(st.count || 0);
        const pctOfSignup = firstRaw > 0 ? Math.round((count / topCount) * 100) : 0;
        const prevCount = idx > 0 ? Number(stages[idx - 1]?.count || 0) : count;
        const stepConv =
          idx === 0
            ? '100% cohort'
            : prevCount > 0
              ? `${Math.round((count / prevCount) * 100)}% step`
              : '0% step';
        const grad = gradients[idx % gradients.length];
        const barW = count > 0 ? Math.max(6, pctOfSignup) : 0;
        const isFinalGoal = idx === stages.length - 1;

        return `
          <div class="funnel-step">
            <div class="funnel-step-head">
              <div class="funnel-stage-name">
                <span class="funnel-num-badge"${isFinalGoal ? ' style="background:var(--accent);color:#fff;border-color:transparent"' : ''}>${idx + 1}</span>
                <span>${escapeHtml(st.stage)}</span>
              </div>
              <div class="funnel-metrics">
                <span class="funnel-count">${fmtNumber(count)}</span>
                <span class="funnel-step-conv">${stepConv}</span>
              </div>
            </div>
            <div class="funnel-track">
              <div class="funnel-fill" style="width:${barW}%;background:${grad}"></div>
            </div>
          </div>`;
      })
      .join('');
  }

  function renderGenderChart(genders, totalUsers) {
    $('gender-total-badge').textContent = `${fmtNumber(totalUsers)} users`;
    $('donut-center-num').textContent = fmtNumber(totalUsers);

    const rows = asArray(genders);
    const listEl = $('gender-breakdown-list');
    if (rows.length === 0) {
      listEl.innerHTML = '<div class="muted">No demographic data yet.</div>';
    } else {
      listEl.innerHTML = rows
        .map(
          (g) => `
          <div class="breakdown-row">
            <div class="breakdown-left">
              <span class="dot-color" style="background:${genderColor(g.gender)}"></span>
              <div>
                <div class="breakdown-name">${escapeHtml(g.gender)}</div>
                <div class="breakdown-sub">${fmtNumber(g.online_count)} online now</div>
              </div>
            </div>
            <div class="breakdown-right">
              <div class="breakdown-val">${fmtNumber(g.count)}</div>
              <div class="breakdown-pct">${fmtDecimal(g.pct, 1)}%</div>
            </div>
          </div>`
        )
        .join('');
    }

    if (typeof Chart === 'undefined') return;
    const t = chartThemeTokens();
    const ctx = $('chart-gender').getContext('2d');
    if (charts.gender) charts.gender.destroy();

    const hasData = rows.some((g) => Number(g.count || 0) > 0);
    charts.gender = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasData ? rows.map((g) => g.gender) : ['No users'],
        datasets: [
          {
            data: hasData ? rows.map((g) => Number(g.count || 0)) : [1],
            backgroundColor: hasData
              ? rows.map((g) => genderColor(g.gender))
              : ['rgba(148, 163, 184, 0.2)'],
            borderColor: t.donutBorder,
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: { legend: { display: false }, tooltip: { ...t.tooltip, enabled: hasData } },
      },
    });
  }

  function renderAgeChart(brackets) {
    if (typeof Chart === 'undefined') return;
    const rows = asArray(brackets);
    const vals = rows.map((b) => Number(b.count || 0));
    const t = chartThemeTokens();
    const ctx = $('chart-age').getContext('2d');
    if (charts.age) charts.age.destroy();

    charts.age = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: rows.map((b) => b.bracket),
        datasets: [
          {
            label: 'Members',
            data: vals,
            backgroundColor: rankedBarColors(vals),
            borderRadius: 8,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: t.tooltip },
        scales: baseChartScales(),
      },
    });
  }

  function renderEngagementChart(d = state.data) {
    if (!d || typeof Chart === 'undefined') return;
    const mode = state.engagementMode;
    const t = chartThemeTokens();
    let labels = [];
    let values = [];
    let colors = CATEGORY_BAR_PALETTE;

    if (mode === 'modes') {
      $('engagement-chart-title').textContent = 'Chat Room Categories';
      $('engagement-chart-sub').textContent = 'Anonymous matches, voice rooms & revealed friends';
      const rows = asArray(d.chat_modes);
      labels = rows.map((x) => x.category);
      values = rows.map((x) => Number(x.count || 0));
    } else if (mode === 'types') {
      $('engagement-chart-title').textContent = 'Message Media Formats';
      $('engagement-chart-sub').textContent = 'Text, voice notes, images, and call events';
      const rows = asArray(d.message_types);
      labels = rows.map((x) => x.type);
      values = rows.map((x) => Number(x.count || 0));
    } else {
      $('engagement-chart-title').textContent = '14-Day Messaging Pulse';
      $('engagement-chart-sub').textContent = 'Daily messages exchanged across Penguin';
      const last14 = asArray(d.daily_series).slice(-14);
      labels = last14.map((x) => String(x.day || '').slice(5));
      values = last14.map((x) => Number(x.messages || 0));
      colors = t.msgStroke;
    }

    const ctx = $('chart-engagement').getContext('2d');
    if (charts.engagement) charts.engagement.destroy();
    charts.engagement = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Volume',
            data: values,
            backgroundColor: colors,
            borderRadius: 8,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: t.tooltip },
        scales: baseChartScales(),
      },
    });
  }

  function renderActivityHeatmap(heatmap) {
    const grid = $('activity-heatmap-grid');
    if (!grid) return;

    const map = new Map();
    let maxVal = 0;
    for (const item of asArray(heatmap)) {
      const rawDow = Number(item.dow || 1);
      const dow = rawDow === 0 ? 7 : Math.min(7, Math.max(1, rawDow));
      const hr = Math.min(23, Math.max(0, Number(item.hour || 0)));
      const cnt = Number(item.count || 0);
      const key = `${dow}-${hr}`;
      const next = (map.get(key) || 0) + cnt;
      map.set(key, next);
      if (next > maxVal) maxVal = next;
    }

    const peak = computePeakHeatmapWindow(heatmap);
    $('heatmap-peak-badge').textContent = peak
      ? `Peak: ${peak.dayShort} ${peak.hourLabel} EAT (${fmtNumber(peak.count)})`
      : 'Peak: Awaiting activity';
    $('heatmap-total-label').textContent = peak
      ? `${fmtNumber(peak.totalEvents)} total timestamped events (Kampala UTC+3)`
      : 'Hourly message & session density (Kampala UTC+3)';

    let html = '<div></div>';
    for (let h = 0; h < 24; h++) {
      const lbl = h % 3 === 0 ? String(h).padStart(2, '0') : '';
      html += `<div class="hm-hour-lbl">${lbl}</div>`;
    }

    for (let dow = 1; dow <= 7; dow++) {
      html += `<div class="hm-day-lbl">${DOW_NAMES[dow]}</div>`;
      for (let h = 0; h < 24; h++) {
        const cnt = map.get(`${dow}-${h}`) || 0;
        let lvl = 0;
        if (cnt > 0 && maxVal > 0) {
          const ratio = cnt / maxVal;
          if (ratio >= 0.8) lvl = 4;
          else if (ratio >= 0.5) lvl = 3;
          else if (ratio >= 0.22) lvl = 2;
          else lvl = 1;
        }
        const tip = `${DOW_NAMES[dow]} ${fmtHourEat(h)} EAT: ${fmtNumber(cnt)} events`;
        html += `<div class="hm-cell hm-lvl-${lvl}" title="${escapeHtml(tip)}"></div>`;
      }
    }

    grid.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     TAB 2: USERS DIRECTORY & USER INTELLIGENCE DRAWER
     ------------------------------------------------------------------------ */
  function getFilteredUsers() {
    const all = asArray(state.data?.users);
    const q = state.filters.usersSearch.toLowerCase();
    const g = state.filters.usersGender;
    const st = state.filters.usersStatus;
    const sort = state.filters.usersSort;

    let rows = all.filter((u) => {
      if (g !== 'all' && (u.gender || 'Unspecified') !== g) return false;
      const modSt = effectiveModerationStatus(u);
      if (st === 'online' && !u.is_online) return false;
      if (st === 'restricted' && modSt !== 'banned' && modSt !== 'suspended') return false;
      if (st === 'appeals' && String(u.appeal_status || '').toLowerCase() !== 'pending') return false;
      if (st === 'warned' && modSt !== 'warned' && Number(u.warning_count || 0) === 0) return false;
      if (st === 'reported' && Number(u.reports_received || 0) === 0) return false;
      if (st === 'reporter' && Number(u.reports_filed || 0) === 0) return false;
      if (q) {
        const hay = `${u.display_name || ''} ${u.email || ''} ${u.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    rows = [...rows].sort((a, b) => {
      if (sort === 'reports') {
        return Number(b.reports_received || 0) - Number(a.reports_received || 0);
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
    return rows;
  }

  function renderUsersSection(d = state.data) {
    if (!d) return;
    const users = asArray(d.users);
    const k = d.kpis || {};
    const total = Number(k.total_users ?? users.length);
    const online = Number(k.online_now || 0);
    const onlinePct = total > 0 ? Math.round((online / total) * 100) : 0;
    const withPhoto = users.filter((u) => Boolean(safeImageUrl(u.image_url))).length;
    const retPct = Number(k.retention_pct ?? 100);

    $('usr-kpi-total').textContent = fmtNumber(total);
    $('usr-kpi-new').textContent = `+${fmtNumber(k.new_7d)} joined last 7d`;
    $('usr-kpi-online').textContent = fmtNumber(online);
    $('usr-kpi-online-pct').textContent = `${onlinePct}% live presence`;
    $('usr-kpi-chatted').textContent = `+${fmtNumber(k.new_30d)}`;
    $('usr-kpi-photo').textContent = `${fmtNumber(withPhoto)} with profile photo`;
    $('usr-kpi-friends').textContent = `${fmtDecimal(retPct, 1)}%`;
    $('usr-kpi-voice').textContent = `${fmtNumber(k.deleted_total)} accounts left`;

    renderUsersTable();
  }

  function renderUsersTable() {
    const rows = getFilteredUsers();
    const total = asArray(state.data?.users).length;
    $('users-count-label').textContent = `Showing ${fmtNumber(rows.length)} of ${fmtNumber(
      total
    )} members`;

    const tbody = $('users-tbody');
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-title">No matching users</div><div>Try clearing your search or status filter.</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((u) => {
        const img = safeImageUrl(u.image_url);
        const initial = escapeHtml((u.display_name || 'P').trim().slice(0, 1).toUpperCase());
        const avCls = avatarVariantClass(u.display_name);
        const avatarHtml = img
          ? `<img src="${escapeHtml(img)}" alt="" class="avatar" loading="lazy" />`
          : `<div class="avatar ${avCls}">${initial}</div>`;
        const repCnt = Number(u.reports_received || 0);

        return `
          <tr class="clickable-row" data-user-id="${escapeHtml(u.id)}">
            <td>
              <div class="user-cell">
                ${avatarHtml}
                <div>
                  <div class="user-name">${escapeHtml(u.display_name || 'Unnamed')}</div>
                  <div class="user-email">${escapeHtml(u.email || 'No email')}</div>
                </div>
              </div>
            </td>
            <td>${genderBadgeHtml(u.gender)}</td>
            <td>${u.age !== null && u.age !== undefined ? escapeHtml(u.age) : '—'}</td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span class="presence-badge">
                  <span class="presence-dot ${u.is_online ? 'online' : ''}"></span>
                  <span>${u.is_online ? 'Online' : 'Registered'}</span>
                </span>
                ${moderationBadgeHtml(u, false)}
              </div>
            </td>
            <td class="num">${
              repCnt > 0
                ? `<span class="chip chip-rose">${fmtNumber(repCnt)}</span>`
                : '<span class="muted">0</span>'
            }</td>
            <td class="muted">${fmtDate(u.created_at)}</td>
          </tr>`;
      })
      .join('');
  }

  function openUserDrawer(userId) {
    const u = asArray(state.data?.users).find((x) => String(x.id) === String(userId));
    if (!u) return;
    state.activeDrawerUserId = String(u.id);

    const userReports = asArray(state.data?.reports).filter(
      (r) => String(r.reported_user_id) === String(userId) || String(r.reporter_id) === String(userId)
    );
    const userBugs = asArray(state.insights?.bug_reports).filter(
      (b) => String(b.user_id) === String(userId)
    );
    const userOfficialThread = asArray(state.broadcastInfo?.direct_messages).filter(
      (dm) => String(dm.target_uid) === String(userId)
    );

    const modSt = effectiveModerationStatus(u);
    const isRestricted = modSt === 'banned' || modSt === 'suspended';
    const hasPendingAppeal = String(u.appeal_status || '').toLowerCase() === 'pending';

    const img = safeImageUrl(u.image_url);
    const initial = escapeHtml((u.display_name || 'P').trim().slice(0, 1).toUpperCase());
    const avCls = avatarVariantClass(u.display_name);
    const avatarHtml = img
      ? `<img src="${escapeHtml(img)}" alt="" class="avatar drawer-avatar" />`
      : `<div class="avatar drawer-avatar ${avCls}">${initial}</div>`;

    $('drawer-body').innerHTML = `
      <div class="drawer-hero">
        ${avatarHtml}
        <div style="min-width:0">
          <h4 style="font-size:17px">${escapeHtml(u.display_name || 'Penguin Member')}</h4>
          <div class="muted">${escapeHtml(u.email || 'No email')}</div>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            ${genderBadgeHtml(u.gender)}
            <span class="chip ${u.is_online ? 'chip-emerald' : ''}">${
              u.is_online ? 'Online' : 'Registered'
            }</span>
            ${moderationBadgeHtml(u, true)}
          </div>
        </div>
      </div>

      ${
        isRestricted || hasPendingAppeal
          ? `<div class="mod-appeal-box">
              <div class="mod-appeal-lbl">${
                modSt === 'banned'
                  ? u.ban_source === 'anti_mod'
                    ? 'Auto-Banned (Unofficial / Modded APK)'
                    : 'Permanently Banned'
                  : modSt === 'suspended'
                    ? `Suspended Until ${fmtDateTime(u.banned_until)}`
                    : 'Account Review Request'
              }</div>
              ${
                u.ban_reason
                  ? `<div style="font-size:12.4px;margin-bottom:${
                      hasPendingAppeal ? '8px' : '0'
                    }"><strong>Reason:</strong> ${escapeHtml(u.ban_reason)}</div>`
                  : ''
              }
              ${
                hasPendingAppeal
                  ? `<div class="mod-appeal-copy" style="padding-top:6px;border-top:1px solid var(--divider)"><strong>Member Appeal:</strong> &ldquo;${escapeHtml(
                      u.appeal_message || ''
                    )}&rdquo;</div>
                    <div style="display:flex;gap:7px;margin-top:10px;flex-wrap:wrap">
                      <button type="button" class="btn btn-xs btn-emerald" data-quick-mod-uid="${escapeHtml(
                        u.id
                      )}" data-quick-mod-action="unban">Approve &amp; Unban</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-quick-mod-uid="${escapeHtml(
                        u.id
                      )}" data-quick-mod-action="reject_appeal">Reject Appeal</button>
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      <div class="drawer-grid">
        <div class="drawer-stat">
          <div class="drawer-stat-lbl">Age</div>
          <div class="drawer-stat-val">${u.age ?? '—'}</div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-lbl">Joined</div>
          <div class="drawer-stat-val" style="font-size:14px">${fmtDate(u.created_at)}</div>
        </div>
        <div class="drawer-stat" style="grid-column: span 2">
          <div class="drawer-stat-lbl">Safety &amp; Warnings</div>
          <div class="drawer-stat-val" style="font-size:14.2px">${fmtNumber(
            u.reports_received
          )} reports · ${fmtNumber(u.warning_count || 0)} warnings · ${fmtNumber(
            u.tamper_strikes || 0
          )} tamper strikes</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button
          type="button"
          class="btn btn-primary"
          data-official-msg-uid="${escapeHtml(u.id)}"
          data-official-msg-name="${escapeHtml(u.display_name || u.email || 'Member')}"
        >
          Send Official Msg
        </button>
        <button
          type="button"
          class="btn ${isRestricted ? 'btn-emerald' : 'btn-rose'}"
          data-open-moderate-uid="${escapeHtml(u.id)}"
          data-open-moderate-action="${isRestricted ? 'unban' : 'warn'}"
        >
          ${isRestricted ? 'Review / Unban…' : 'Moderate Account…'}
        </button>
      </div>

      <div>
        <div class="drawer-stat-lbl" style="margin-bottom:8px">Penguin &harr; ${escapeHtml(
          (u.display_name || 'Member').split(' ')[0]
        )} Official Conversation (${userOfficialThread.length})</div>
        ${
          userOfficialThread.length === 0
            ? '<div class="muted">No 1-on-1 Penguin Official messages or appeals recorded with this member yet.</div>'
            : `<div class="official-thread">${userOfficialThread
                .map((dm) => {
                  const isInbound = dm.direction === 'inbound' || dm.kind === 'appeal';
                  const isSched = dm.status === 'scheduled';
                  const isCanc = dm.status === 'cancelled';
                  const remMs = isSched
                    ? new Date(dm.scheduled_for).getTime() - serverNowMs()
                    : 0;
                  const statusBadge = isSched
                    ? `<span class="countdown-pill"><span class="countdown-dot"></span><span data-countdown-until="${escapeHtml(
                        dm.scheduled_for
                      )}">${formatCountdownMs(remMs)}</span></span>`
                    : isCanc
                      ? '<span class="chip">Cancelled</span>'
                      : isInbound
                        ? '<span class="chip chip-violet">Member Appeal</span>'
                        : `<span class="chip chip-emerald">Sent${
                            dm.push_delivered ? ' · Push' : ''
                          }</span>`;
                  return `
                    <div class="official-msg-item ${isInbound ? 'inbound-appeal' : ''} ${
                      isCanc ? 'msg-cancelled' : ''
                    }">
                      <div class="official-msg-head">
                        <span class="official-msg-title">${
                          isInbound ? '&larr; ' : 'Penguin &rarr; '
                        }${escapeHtml(dm.title)}</span>
                        ${statusBadge}
                      </div>
                      <div class="official-msg-body">${escapeHtml(dm.body)}</div>
                      <div class="official-msg-meta">
                        <span>${escapeHtml(dm.admin_email || 'Penguin')} · ${fmtDateTime(
                          dm.sent_at || dm.created_at
                        )}</span>
                        ${
                          isSched
                            ? `<span style="display:flex;gap:6px">
                                <button type="button" class="btn btn-xs btn-rose" data-cancel-direct="${escapeHtml(
                                  dm.id
                                )}">Cancel</button>
                                <button type="button" class="btn btn-xs btn-ghost" data-sendnow-direct="${escapeHtml(
                                  dm.id
                                )}">Send Now</button>
                              </span>`
                            : ''
                        }
                      </div>
                    </div>`;
                })
                .join('')}</div>`
        }
      </div>

      <div class="drawer-stat">
        <div class="drawer-stat-lbl">Account UUID</div>
        <div class="mono" style="font-size:11.5px;word-break:break-all;margin-top:4px;color:var(--text-secondary)">${escapeHtml(
          u.id
        )}</div>
      </div>

      <div>
        <div class="drawer-stat-lbl" style="margin-bottom:8px">Tester Bug &amp; Feedback Logs (${
          userBugs.length
        })</div>
        ${
          userBugs.length === 0
            ? '<div class="muted">No bug or feedback submissions from this tester.</div>'
            : `<div class="compact-list">${userBugs
                .map(
                  (b) => `
                  <div class="compact-item">
                    <div style="min-width:0">
                      <div style="display:flex;gap:6px;align-items:center;margin-bottom:3px">
                        ${bugCategoryBadge(b.category)}
                        <span class="tech-tag">${escapeHtml(formatBugApkTag(b))}</span>
                      </div>
                      <div style="font-size:12.5px">${escapeHtml(b.message)}</div>
                    </div>
                    ${bugStatusChip(b.status)}
                  </div>`
                )
                .join('')}</div>`
        }
      </div>

      <div>
        <div class="drawer-stat-lbl" style="margin-bottom:8px">Safety Reports History (${
          userReports.length
        })</div>
        ${
          userReports.length === 0
            ? '<div class="muted">No reports filed by or against this member.</div>'
            : `<div class="compact-list">${userReports
                .map(
                  (r) => `
                  <div class="compact-item">
                    <div>
                      <div style="font-size:12.5px;font-weight:700">${
                        String(r.reported_user_id) === String(userId)
                          ? 'Reported for:'
                          : 'Filed report:'
                      } ${escapeHtml(r.reason)}</div>
                      <div class="muted">${fmtDateTime(r.created_at)}</div>
                    </div>
                    ${reportStatusChip(r.status)}
                  </div>`
                )
                .join('')}</div>`
        }
      </div>
    `;

    $('drawer-backdrop').classList.remove('hidden');
    $('user-drawer').classList.remove('hidden');
    $('user-drawer').setAttribute('aria-hidden', 'false');
  }

  function closeUserDrawer() {
    state.activeDrawerUserId = null;
    $('drawer-backdrop').classList.add('hidden');
    $('user-drawer').classList.add('hidden');
    $('user-drawer').setAttribute('aria-hidden', 'true');
  }

  /* ------------------------------------------------------------------------
     TAB 3: BUG REPORTS & ALPHA RELEASES
     ------------------------------------------------------------------------ */
  function getFilteredBugs() {
    const all = asArray(state.insights?.bug_reports);
    const q = state.filters.bugsSearch.toLowerCase();
    const cat = state.filters.bugsCategory;
    const st = state.filters.bugsStatus;

    return all.filter((b) => {
      if (cat !== 'all' && String(b.category || '').toLowerCase() !== cat) return false;
      if (st !== 'all' && String(b.status || '') !== st) return false;
      if (q) {
        const hay = `${b.message || ''} ${b.reporter_name || ''} ${b.reporter_email || ''} ${
          b.device_model || ''
        } ${b.os_version || ''} ${b.app_version || ''} ${b.app_build || ''} ${
          b.admin_notes || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderBugsSection(d = state.data, ins = state.insights) {
    if (!d || !ins) return;
    const bc = ins.bug_counts || {};
    $('bug-kpi-new').textContent = fmtNumber(bc.new_count);
    $('bug-kpi-7d').textContent = `${fmtNumber(bc.last_7d)} submitted in last 7d`;
    $('bug-kpi-crashes').textContent = fmtNumber(bc.crashes);
    $('bug-kpi-triaged').textContent = fmtNumber(bc.triaged);
    $('bug-kpi-wontfix').textContent = `${fmtNumber(bc.wont_fix)} marked won't fix`;
    $('bug-kpi-fixed').textContent = fmtNumber(bc.fixed);
    $('bug-kpi-total').textContent = `${fmtNumber(bc.total)} total tester submissions`;

    renderVersionAdoption(ins.app_versions, Number(d.kpis?.total_users || 0));
    renderDevicesChart(ins.devices);
    renderBugTriageCards();
  }

  function renderVersionAdoption(versions, totalUsers) {
    const sorted = sortVersionsDesc(versions);
    const listEl = $('version-adoption-list');
    if (sorted.length === 0) {
      $('latest-version-pill').textContent = 'Latest: v1.0.6-alpha';
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">No APK version heartbeats yet</div>
          <div>As Alpha testers open builds with version telemetry, adoption bars appear here automatically.</div>
        </div>`;
      return;
    }

    const latestKnown = sorted.find(isKnownApkVersion);
    $('latest-version-pill').textContent = latestKnown
      ? `Latest: ${formatVersionLabel(latestKnown)}`
      : 'Latest: Awaiting OTA APK';

    const trackedTotal = sorted.reduce((acc, v) => acc + Number(v.users || 0), 0);
    const denom = Math.max(totalUsers, trackedTotal, 1);

    listEl.innerHTML = sorted
      .map((v) => {
        const cnt = Number(v.users || 0);
        const pct = Math.round((cnt / denom) * 100);
        const known = isKnownApkVersion(v);
        const isLatest = Boolean(latestKnown && v === latestKnown);
        const grad = !known
          ? 'linear-gradient(90deg, #64748b, #94a3b8)'
          : isLatest
            ? 'linear-gradient(90deg, #6d28d9, #8b5cf6)'
            : 'linear-gradient(90deg, #2563eb, #60a5fa)';
        const statusBadge = isLatest
          ? '<span class="chip chip-emerald">Latest Build</span>'
          : known
            ? '<span class="chip">Older APK</span>'
            : '<span class="chip">Pre-Updater</span>';
        const seenCopy = v.last_seen ? ` · seen ${fmtRelative(v.last_seen)}` : '';

        return `
          <div class="version-row">
            <div class="version-head">
              <div class="version-title">
                <span class="tech-tag">${escapeHtml(formatVersionLabel(v))}</span>
                ${statusBadge}
              </div>
              <div style="font-size:12.5px;font-weight:700">
                ${fmtNumber(cnt)} testers <span class="muted">(${pct}%${seenCopy})</span>
              </div>
            </div>
            <div class="funnel-track">
              <div class="funnel-fill" style="width:${Math.max(5, pct)}%;background:${grad}"></div>
            </div>
          </div>`;
      })
      .join('');
  }

  function renderDevicesChart(devices) {
    const rows = asArray(devices).slice(0, 8);
    $('devices-count-badge').textContent = `${fmtNumber(asArray(devices).length)} models`;
    if (typeof Chart === 'undefined') return;

    const ctx = $('chart-devices').getContext('2d');
    const t = chartThemeTokens();
    if (charts.devices) charts.devices.destroy();

    const vals = rows.length > 0 ? rows.map((d) => Number(d.users || 0)) : [0];
    charts.devices = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: rows.length > 0 ? rows.map((d) => d.device || 'Android Device') : ['No device logs'],
        datasets: [
          {
            label: 'Testers',
            data: vals,
            backgroundColor: rankedBarColors(vals),
            borderRadius: 8,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: t.tooltip },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: t.grid, drawBorder: false },
            ticks: { color: t.ticks, precision: 0, font: { size: 11 } },
          },
          y: {
            grid: { display: false },
            ticks: { color: t.ticks, font: { size: 11.5, weight: '600' } },
          },
        },
      },
    });
  }

  function renderBugTriageCards() {
    const rows = getFilteredBugs();
    $('bugs-showing-badge').textContent = `${fmtNumber(rows.length)} showing`;
    const container = $('bugs-container');
    const knownUsers = new Set(asArray(state.data?.users).map((u) => String(u.id)));

    if (rows.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">No bug or feedback items match this filter</div>
          <div>Tester crash reports, bugs, ideas, and feedback submitted in Penguin appear here with device &amp; APK metadata.</div>
        </div>`;
      return;
    }

    container.innerHTML = rows
      .map((b) => {
        const cat = String(b.category || 'bug').toLowerCase();
        const borderCls =
          cat === 'crash'
            ? 'border-rose'
            : cat === 'bug'
              ? 'border-amber'
              : cat === 'idea'
                ? ''
                : 'border-cyan';
        const idStr = String(b.id);
        const canInspect = b.user_id && knownUsers.has(String(b.user_id));

        return `
          <article class="triage-card ${borderCls}" data-bug-card="${escapeHtml(idStr)}">
            <div class="triage-head">
              <div>
                <div class="triage-badges-row">
                  ${bugCategoryBadge(b.category)}
                  ${bugStatusChip(b.status)}
                  <span class="tech-tag">${escapeHtml(formatBugApkTag(b))}</span>
                  <span class="tech-tag">${escapeHtml(formatDeviceOsTag(b))}</span>
                </div>
                <div class="muted" style="margin-top:6px">
                  Submitted by
                  ${
                    canInspect
                      ? `<button type="button" class="link-btn" style="padding:0" data-inspect-user="${escapeHtml(
                          b.user_id
                        )}">${escapeHtml(b.reporter_name || 'Tester')}</button>`
                      : `<strong>${escapeHtml(b.reporter_name || 'Tester')}</strong>`
                  }
                  (${escapeHtml(b.reporter_email || 'no email')}) · ${fmtRelative(b.created_at)}
                </div>
              </div>
            </div>

            <div class="triage-body">${escapeHtml(b.message)}</div>

            <div class="triage-actions">
              <input
                type="text"
                class="notes-input"
                placeholder="Add engineering / release note…"
                value="${escapeHtml(b.admin_notes || '')}"
                data-bug-notes-for="${escapeHtml(idStr)}"
              />
              <div class="action-btns">
                <button type="button" class="btn btn-xs btn-amber" data-bug-status="triaged" data-bug-id="${escapeHtml(
                  idStr
                )}">Triage</button>
                <button type="button" class="btn btn-xs btn-emerald" data-bug-status="fixed" data-bug-id="${escapeHtml(
                  idStr
                )}">Mark Fixed</button>
                <button type="button" class="btn btn-xs btn-ghost" data-bug-status="wont_fix" data-bug-id="${escapeHtml(
                  idStr
                )}">Won't Fix</button>
                ${
                  b.status !== 'new'
                    ? `<button type="button" class="btn btn-xs btn-rose" data-bug-status="new" data-bug-id="${escapeHtml(
                        idStr
                      )}">Reopen</button>`
                    : ''
                }
              </div>
            </div>
          </article>`;
      })
      .join('');
  }

  function recomputeDemoBugCounts() {
    const all = asArray(state.insights?.bug_reports);
    const bc = state.insights.bug_counts;
    bc.total = all.length;
    bc.new_count = all.filter((x) => x.status === 'new').length;
    bc.triaged = all.filter((x) => x.status === 'triaged').length;
    bc.fixed = all.filter((x) => x.status === 'fixed').length;
    bc.wont_fix = all.filter((x) => x.status === 'wont_fix').length;
    bc.crashes = all.filter(
      (x) => String(x.category).toLowerCase() === 'crash' && x.status !== 'fixed'
    ).length;
  }

  async function updateBugStatus(bugIdStr, status) {
    const item = asArray(state.insights?.bug_reports).find((x) => String(x.id) === String(bugIdStr));
    const rawId = item ? item.id : bugIdStr;
    const noteEl = document.querySelector(`[data-bug-notes-for="${CSS.escape(String(bugIdStr))}"]`);
    const notes = noteEl ? noteEl.value.trim() : '';

    if (state.isDemo) {
      if (item) {
        item.status = status;
        item.admin_notes = notes;
        item.resolved_at = status === 'fixed' || status === 'wont_fix' ? new Date().toISOString() : null;
        recomputeDemoBugCounts();
        renderAll();
      }
      showToast(`Demo Preview: bug marked as ${status.replace('_', ' ')}`);
      return;
    }

    try {
      const { error } = await sb.rpc('eis_update_bug_status', {
        p_bug_id: rawId,
        p_status: status,
        p_notes: notes || null,
      });
      if (error) throw error;
      showToast(`Bug report marked as ${status.replace('_', ' ')}`);
      await loadDashboard(true);
    } catch (err) {
      showToast(err?.message || 'Failed to update bug status', true);
    }
  }

  /* ------------------------------------------------------------------------
     TAB 4: MODERATION
     ------------------------------------------------------------------------ */
  function getFilteredReports() {
    const all = asArray(state.data?.reports);
    const q = state.filters.reportsSearch.toLowerCase();
    const st = state.filters.reportsStatus;

    return all.filter((r) => {
      if (st !== 'all' && r.status !== st) return false;
      if (q) {
        const hay = `${r.reported_name || ''} ${r.reported_email || ''} ${
          r.reporter_name || ''
        } ${r.reason || ''} ${r.admin_notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderReportsSection(d = state.data) {
    if (!d) return;
    const k = d.kpis || {};
    const knownUsers = new Set(asArray(d.users).map((u) => String(u.id)));

    const seenReporters = new Map();
    for (const r of asArray(d.reports)) {
      const uid = r.reporter_id;
      if (!uid) continue;
      const existing = seenReporters.get(uid);
      if (existing) existing.total += 1;
      else {
        seenReporters.set(uid, {
          id: uid,
          name: r.reporter_name || 'Member',
          email: r.reporter_email || '',
          total: 1,
        });
      }
    }

    const uniqueReportersCount = Number(k.unique_reporters ?? seenReporters.size);
    const allUsers = asArray(d.users);
    const restrictedMembers = allUsers.filter((u) => {
      const st = effectiveModerationStatus(u);
      return (
        st === 'banned' ||
        st === 'suspended' ||
        String(u.appeal_status || '').toLowerCase() === 'pending'
      );
    });
    const pendingAppealsCount =
      k.pending_appeals !== undefined
        ? Number(k.pending_appeals)
        : allUsers.filter((u) => String(u.appeal_status || '').toLowerCase() === 'pending').length;
    const tamperBansCount =
      k.tamper_bans !== undefined
        ? Number(k.tamper_bans)
        : allUsers.filter(
            (u) => effectiveModerationStatus(u) === 'banned' && u.ban_source === 'anti_mod'
          ).length;
    const restrictedCount =
      k.restricted_users !== undefined
        ? Number(k.restricted_users)
        : allUsers.filter((u) => {
            const st = effectiveModerationStatus(u);
            return st === 'banned' || st === 'suspended';
          }).length;

    $('rep-kpi-open').textContent = fmtNumber(k.open_reports);
    $('rep-kpi-total').textContent = fmtNumber(k.total_reports);
    $('rep-kpi-unique').textContent = fmtNumber(k.unique_reported_users);
    if ($('rep-kpi-reporters-sub')) {
      $('rep-kpi-reporters-sub').textContent = `${fmtNumber(
        k.unique_reported_users
      )} distinct accounts reported`;
    }
    if ($('rep-kpi-restricted')) {
      $('rep-kpi-restricted').textContent = fmtNumber(restrictedCount);
    }
    if ($('rep-kpi-appeals-sub')) {
      $('rep-kpi-appeals-sub').textContent = `${fmtNumber(
        pendingAppealsCount
      )} pending appeals · ${fmtNumber(tamperBansCount)} anti-mod bans`;
    }
    if ($('rep-kpi-reporters')) {
      $('rep-kpi-reporters').textContent = `${fmtNumber(uniqueReportersCount)} reporters`;
    }
    if ($('appeals-count-pill')) {
      $('appeals-count-pill').textContent = `${fmtNumber(restrictedMembers.length)} active`;
    }

    const appealsEl = $('appeals-restricted-list');
    if (appealsEl) {
      const sortedRestricted = [...restrictedMembers].sort((a, b) => {
        const aApp = String(a.appeal_status || '') === 'pending' ? 1 : 0;
        const bApp = String(b.appeal_status || '') === 'pending' ? 1 : 0;
        if (aApp !== bApp) return bApp - aApp;
        return new Date(b.banned_at || b.created_at || 0) - new Date(a.banned_at || a.created_at || 0);
      });

      appealsEl.innerHTML =
        sortedRestricted.length === 0
          ? '<div class="empty-state"><div class="empty-state-title">No suspended/banned accounts or pending appeals</div><div>Temporary suspensions, permanent bans, modded-APK auto-bans, and member review appeals appear here.</div></div>'
          : sortedRestricted
              .slice(0, 10)
              .map((u) => {
                const hasAppeal = String(u.appeal_status || '') === 'pending';
                const modSt = effectiveModerationStatus(u);
                return `
                  <div class="compact-item" style="flex-direction:column;align-items:stretch;gap:8px">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
                      <div>
                        <button type="button" class="link-btn" style="padding:0;font-size:13.8px" data-inspect-user="${escapeHtml(
                          u.id
                        )}">${escapeHtml(u.display_name || 'Member')}</button>
                        <div class="user-email">${escapeHtml(u.email || '')}${
                          modSt === 'suspended' && u.banned_until
                            ? ` · Lifts ${fmtDateTime(u.banned_until)}`
                            : ''
                        }</div>
                      </div>
                      <div style="display:flex;gap:5px;flex-wrap:wrap">${moderationBadgeHtml(
                        u,
                        false
                      )}</div>
                    </div>
                    ${
                      u.ban_reason
                        ? `<div class="muted" style="font-size:12px"><strong>Reason:</strong> ${escapeHtml(
                            u.ban_reason
                          )}</div>`
                        : ''
                    }
                    ${
                      hasAppeal
                        ? `<div class="mod-appeal-box" style="padding:8px 11px">
                            <div class="mod-appeal-lbl">Incoming Review Appeal</div>
                            <div class="mod-appeal-copy" style="font-size:12.2px">&ldquo;${escapeHtml(
                              u.appeal_message || ''
                            )}&rdquo;</div>
                          </div>`
                        : ''
                    }
                    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                      <button type="button" class="btn btn-xs btn-ghost" data-inspect-user="${escapeHtml(
                        u.id
                      )}">Official Thread</button>
                      <button type="button" class="btn btn-xs btn-emerald" data-open-moderate-uid="${escapeHtml(
                        u.id
                      )}" data-open-moderate-action="unban">Unban / Restore</button>
                      ${
                        hasAppeal
                          ? `<button type="button" class="btn btn-xs btn-amber" data-open-moderate-uid="${escapeHtml(
                              u.id
                            )}" data-open-moderate-action="reject_appeal">Reject Appeal</button>`
                          : `<button type="button" class="btn btn-xs btn-rose" data-open-moderate-uid="${escapeHtml(
                              u.id
                            )}" data-open-moderate-action="ban">Modify Action…</button>`
                      }
                    </div>
                  </div>`;
              })
              .join('');
    }

    const auditEl = $('moderation-audit-list');
    if (auditEl) {
      const actions = asArray(d.moderation_actions).slice(0, 8);
      auditEl.innerHTML =
        actions.length === 0
          ? '<div class="empty-state"><div class="empty-state-title">No enforcement actions recorded yet</div><div>Warnings, timed suspensions, bans, and restorations are audited here automatically.</div></div>'
          : actions
              .map((ma) => {
                const act = String(ma.action || '').toLowerCase();
                const chipCls =
                  act === 'ban'
                    ? 'chip-rose'
                    : act === 'unban'
                      ? 'chip-emerald'
                      : 'chip-amber';
                const canInspect = ma.target_uid && knownUsers.has(String(ma.target_uid));
                return `
                  <div class="compact-item">
                    <div style="min-width:0">
                      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                        ${
                          canInspect
                            ? `<button type="button" class="link-btn" style="padding:0;font-size:13.2px" data-inspect-user="${escapeHtml(
                                ma.target_uid
                              )}">${escapeHtml(ma.target_name || 'Member')}</button>`
                            : `<span class="user-name">${escapeHtml(
                                ma.target_name || 'Member'
                              )}</span>`
                        }
                        <span class="chip ${chipCls}">${escapeHtml(
                          formatModActionLabel(ma.action)
                        )}</span>
                      </div>
                      <div class="user-email">${escapeHtml(ma.reason || '')}</div>
                      <div class="muted" style="font-size:11px;margin-top:2px">By ${escapeHtml(
                        ma.admin_email || 'Admin'
                      )} · ${fmtRelative(ma.created_at)}</div>
                    </div>
                  </div>`;
              })
              .join('');
    }

    const reasons = asArray(d.report_reasons);
    const reasonsEl = $('report-reasons-list');
    if (reasons.length === 0) {
      reasonsEl.innerHTML =
        '<div class="empty-state"><div class="empty-state-title">No report reasons logged</div><div>Community report categories will be charted here automatically.</div></div>';
    } else {
      const reasonPalette = ['#fb7185', '#f59e0b', '#60a5fa', '#94a3b8'];
      const maxR = Math.max(1, ...reasons.map((r) => Number(r.count || 0)));
      reasonsEl.innerHTML = reasons
        .map((r, i) => {
          const cnt = Number(r.count || 0);
          const pct = Math.max(8, Math.round((cnt / maxR) * 100));
          const color = reasonPalette[i % reasonPalette.length];
          return `
            <div class="reason-row">
              <div class="version-head">
                <span style="font-weight:700;font-size:13px">${escapeHtml(r.reason)}</span>
                <span class="chip chip-rose">${fmtNumber(cnt)}</span>
              </div>
              <div class="funnel-track">
                <div class="funnel-fill" style="width:${pct}%;background:${color}"></div>
              </div>
            </div>`;
        })
        .join('');
    }

    const reporters = [...seenReporters.values()].sort((a, b) => b.total - a.total).slice(0, 6);
    const repSpotlightEl = $('reporters-spotlight-list');
    if (repSpotlightEl) {
      repSpotlightEl.innerHTML =
        reporters.length === 0
          ? '<div class="empty-state"><div class="empty-state-title">No community reporters yet</div><div>Members who submit safety reports appear here.</div></div>'
          : reporters
              .map((rp) => {
                const canInspect = knownUsers.has(String(rp.id));
                return `
                  <div class="compact-item">
                    <div style="min-width:0">
                      ${
                        canInspect
                          ? `<button type="button" class="link-btn" style="padding:0;font-size:13.5px" data-inspect-user="${escapeHtml(
                              rp.id
                            )}">${escapeHtml(rp.name)}</button>`
                          : `<span class="user-name">${escapeHtml(rp.name)}</span>`
                      }
                      <div class="user-email">${escapeHtml(rp.email || 'No email')}</div>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center">
                      <span class="chip chip-violet">${fmtNumber(rp.total)} filed</span>
                      ${
                        canInspect
                          ? `<button type="button" class="btn btn-xs btn-ghost" data-official-msg-uid="${escapeHtml(
                              rp.id
                            )}" data-official-msg-name="${escapeHtml(rp.name)}">Msg</button>`
                          : ''
                      }
                    </div>
                  </div>`;
              })
              .join('');
    }

    const seenOffenders = new Map();
    for (const r of asArray(d.reports)) {
      const uid = r.reported_user_id;
      if (!uid || seenOffenders.has(uid)) continue;
      seenOffenders.set(uid, {
        id: uid,
        name: r.reported_name,
        email: r.reported_email,
        gender: r.reported_gender,
        active: r.reported_is_active,
        total: Number(r.reported_total_reports || 1),
      });
    }
    const offenders = [...seenOffenders.values()].sort((a, b) => b.total - a.total).slice(0, 6);
    const offEl = $('repeat-offenders-list');
    offEl.innerHTML =
      offenders.length === 0
        ? '<div class="empty-state"><div class="empty-state-title">Zero flagged accounts</div><div>No members currently have community reports on record.</div></div>'
        : offenders
            .map((o) => {
              const canInspect = knownUsers.has(String(o.id));
              return `
                <div class="compact-item">
                  <div style="min-width:0">
                    <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">
                      ${
                        canInspect
                          ? `<button type="button" class="link-btn" style="padding:0;font-size:13.5px" data-inspect-user="${escapeHtml(
                              o.id
                            )}">${escapeHtml(o.name)}</button>`
                          : `<span class="user-name">${escapeHtml(o.name)}</span>`
                      }
                      ${genderBadgeHtml(o.gender)}
                    </div>
                    <div class="user-email">${escapeHtml(o.email || 'No email')}</div>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center">
                    <span class="chip ${o.total >= 2 ? 'chip-rose' : 'chip-amber'}">${fmtNumber(
                      o.total
                    )} ${o.total === 1 ? 'report' : 'reports'}</span>
                    ${
                      canInspect
                        ? `<button type="button" class="btn btn-xs btn-ghost" data-official-msg-uid="${escapeHtml(
                            o.id
                          )}" data-official-msg-name="${escapeHtml(o.name)}">Msg</button>`
                        : ''
                    }
                  </div>
                </div>`;
            })
            .join('');

    const rows = getFilteredReports();
    const container = $('reports-container');
    if (rows.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">No reports match this view</div>
          <div>When any Penguin member reports another user in-app, it lands here with one-click moderation actions.</div>
        </div>`;
      return;
    }

    container.innerHTML = rows
      .map((r) => {
        const repTotal = Number(r.reported_total_reports || 1);
        const isRepeat = repTotal >= 2;
        const borderCls =
          r.status === 'open' ? (isRepeat ? 'border-rose' : 'border-amber') : 'border-emerald';
        const idStr = String(r.id);
        const canInspect = r.reported_user_id && knownUsers.has(String(r.reported_user_id));
        const canInspectReporter = r.reporter_id && knownUsers.has(String(r.reporter_id));

        return `
          <article class="triage-card ${borderCls}" data-report-id="${escapeHtml(idStr)}">
            <div class="triage-head">
              <div>
                <div class="triage-badges-row">
                  ${
                    canInspect
                      ? `<button type="button" class="link-btn" style="font-size:15px;padding:0" data-inspect-user="${escapeHtml(
                          r.reported_user_id
                        )}">${escapeHtml(r.reported_name)}</button>`
                      : `<span class="user-name" style="font-size:15px">${escapeHtml(
                          r.reported_name
                        )}</span>`
                  }
                  ${genderBadgeHtml(r.reported_gender)}
                  <span class="chip ${r.reported_is_active ? 'chip-emerald' : 'chip-rose'}">${
                    r.reported_is_active ? 'Registered' : 'Deleted Account'
                  }</span>
                  ${moderationBadgeHtml(r, false)}
                  <span class="chip ${isRepeat ? 'chip-rose' : 'chip-amber'}">${fmtNumber(
                    repTotal
                  )} total</span>
                </div>
                <div class="muted" style="margin-top:5px">
                  ${escapeHtml(r.reported_email || 'No email')} · Reported by ${
                    canInspectReporter
                      ? `<button type="button" class="link-btn" style="padding:0" data-inspect-user="${escapeHtml(
                          r.reporter_id
                        )}">${escapeHtml(r.reporter_name)}</button>`
                      : `<strong>${escapeHtml(r.reporter_name)}</strong>`
                  } on ${fmtDateTime(r.created_at)}
                </div>
              </div>
              <div>${reportStatusChip(r.status)}</div>
            </div>

            <div class="triage-body"><strong>Reason:</strong> ${escapeHtml(r.reason)}</div>

            <div class="triage-actions">
              <input
                type="text"
                class="notes-input"
                placeholder="Add admin moderation note…"
                value="${escapeHtml(r.admin_notes || '')}"
                data-notes-for="${escapeHtml(idStr)}"
              />
              <div class="action-btns">
                ${
                  canInspect
                    ? `<button type="button" class="btn btn-xs btn-rose" data-open-moderate-uid="${escapeHtml(
                        r.reported_user_id
                      )}" data-open-moderate-report="${escapeHtml(
                        idStr
                      )}" data-open-moderate-reason="${escapeHtml(
                        r.reason || ''
                      )}">Moderate Account…</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-official-msg-uid="${escapeHtml(
                        r.reported_user_id
                      )}" data-official-msg-name="${escapeHtml(
                        r.reported_name
                      )}">Message Flagged</button>`
                    : ''
                }
                ${
                  canInspectReporter
                    ? `<button type="button" class="btn btn-xs btn-ghost" data-official-msg-uid="${escapeHtml(
                        r.reporter_id
                      )}" data-official-msg-name="${escapeHtml(
                        r.reporter_name
                      )}">Message Reporter</button>`
                    : ''
                }
                <button type="button" class="btn btn-xs btn-cyan" data-mod-status="reviewed" data-mod-id="${escapeHtml(
                  idStr
                )}">Mark Reviewed</button>
                <button type="button" class="btn btn-xs btn-ghost" data-mod-status="dismissed" data-mod-id="${escapeHtml(
                  idStr
                )}">Dismiss</button>
                ${
                  r.status !== 'open'
                    ? `<button type="button" class="btn btn-xs btn-amber" data-mod-status="open" data-mod-id="${escapeHtml(
                        idStr
                      )}">Reopen</button>`
                    : ''
                }
              </div>
            </div>
          </article>`;
      })
      .join('');
  }

  async function updateReportStatus(reportIdStr, status) {
    const item = asArray(state.data?.reports).find((x) => String(x.id) === String(reportIdStr));
    const rawId = item ? item.id : reportIdStr;
    const noteEl = document.querySelector(`[data-notes-for="${CSS.escape(String(reportIdStr))}"]`);
    const notes = noteEl ? noteEl.value.trim() : '';

    if (state.isDemo) {
      if (item) {
        item.status = status;
        item.admin_notes = notes;
        state.data.kpis.open_reports = asArray(state.data.reports).filter(
          (r) => r.status === 'open'
        ).length;
        renderAll();
      }
      showToast(`Demo Preview: report marked as ${status.replace('_', ' ')}`);
      return;
    }

    try {
      const { error } = await sb.rpc('eis_update_report_status', {
        p_report_id: rawId,
        p_status: status,
        p_notes: notes || null,
      });
      if (error) throw error;
      showToast(`Report marked as ${status.replace('_', ' ')}`);
      await loadDashboard(true);
    } catch (err) {
      showToast(err?.message || 'Failed to update report status', true);
    }
  }

  /* ------------------------------------------------------------------------
     TAB 5: RETENTION & CHURN (RETENTION HEALTH GAUGE)
     ------------------------------------------------------------------------ */
  function renderRetentionGaugeSvg(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct ?? 100)));
    const r = 74;
    const halfCirc = Math.PI * r;
    const dashOffset = (halfCirc - (clamped / 100) * halfCirc).toFixed(2);
    const track =
      state.theme === 'light' ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.09)';

    return `
      <svg viewBox="0 0 190 118" width="190" height="118">
        <defs>
          <linearGradient id="ret-gauge-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#6d28d9"/>
            <stop offset="55%" stop-color="#8b5cf6"/>
            <stop offset="100%" stop-color="#34d399"/>
          </linearGradient>
        </defs>
        <path
          d="M 21 98 A ${r} ${r} 0 0 1 169 98"
          fill="none"
          stroke="${track}"
          stroke-width="14"
          stroke-linecap="round"
        />
        <path
          d="M 21 98 A ${r} ${r} 0 0 1 169 98"
          fill="none"
          stroke="url(#ret-gauge-grad)"
          stroke-width="14"
          stroke-linecap="round"
          stroke-dasharray="${halfCirc.toFixed(2)}"
          stroke-dashoffset="${dashOffset}"
        />
        <text x="95" y="80" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="27" font-weight="800" fill="currentColor">${clamped.toFixed(
          1
        )}%</text>
        <text x="95" y="100" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" opacity="0.6">RETAINED COHORT</text>
      </svg>`;
  }

  function getFilteredDeletions() {
    const all = asArray(state.data?.deletions);
    const q = state.filters.deletionsSearch.toLowerCase();
    const g = state.filters.deletionsGender;

    return all.filter((d) => {
      if (g !== 'all' && (d.gender || 'Unspecified') !== g) return false;
      if (q) {
        const hay = `${d.display_name || ''} ${d.email || ''} ${d.reason || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDeletionsSection(d = state.data) {
    if (!d) return;
    const k = d.kpis || {};
    const retPct = Number(k.retention_pct ?? 100);
    const avgTenure = Number(k.avg_days_before_leaving ?? 0);
    const totalActive = Number(k.total_users || 0);
    const totalLeft = Number(k.deleted_total || 0);

    $('del-kpi-retention').textContent = `${fmtDecimal(retPct, 1)}%`;
    $('del-kpi-tenure').textContent = `${fmtDecimal(avgTenure, 1)}d`;
    $('del-kpi-total').textContent = fmtNumber(totalLeft);
    $('del-kpi-30d').textContent = fmtNumber(k.deleted_30d);

    const healthPill = $('retention-health-pill');
    healthPill.textContent =
      retPct >= 85 ? 'Strong Loyalty' : retPct >= 65 ? 'Moderate Churn' : 'High Churn';
    healthPill.className = `badge-pill ${
      retPct >= 85 ? 'badge-emerald' : retPct >= 65 ? 'badge-amber' : 'badge-rose'
    }`;

    $('retention-gauge-svg').innerHTML = renderRetentionGaugeSvg(retPct);
    $('retention-gauge-facts').innerHTML = `
      <div class="breakdown-row">
        <span class="breakdown-name">Active Accounts</span>
        <span class="chip chip-emerald">${fmtNumber(totalActive)} members</span>
      </div>
      <div class="breakdown-row">
        <span class="breakdown-name">Left / Deleted All-Time</span>
        <span class="chip chip-rose">${fmtNumber(totalLeft)} accounts</span>
      </div>
      <div class="breakdown-row">
        <span class="breakdown-name">Mean Tenure Before Exit</span>
        <span class="chip chip-violet">${fmtDecimal(avgTenure, 1)} days</span>
      </div>`;

    if (typeof Chart !== 'undefined') {
      const delGender = asArray(d.deletion_gender_breakdown);
      const ctx = $('chart-del-gender').getContext('2d');
      const t = chartThemeTokens();
      if (charts.delGender) charts.delGender.destroy();

      const labels =
        delGender.length > 0 ? delGender.map((x) => x.gender) : ['Female', 'Male', 'Unspecified'];
      const values =
        delGender.length > 0 ? delGender.map((x) => Number(x.count || 0)) : [0, 0, 0];

      charts.delGender = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Deleted Accounts',
              data: values,
              backgroundColor: labels.map((l) => genderColor(l)),
              borderRadius: 8,
              maxBarThickness: 44,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: t.tooltip },
          scales: baseChartScales(),
        },
      });
    }

    const rows = getFilteredDeletions();
    const tbody = $('deletions-tbody');
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-title">No deleted or left accounts recorded</div><div>PostgreSQL trigger <code>trg_log_user_account_deletion</code> automatically captures exit tenure and reason whenever a user leaves.</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (row) => `
        <tr>
          <td>
            <div class="user-name">${escapeHtml(row.display_name || 'Former Member')}</div>
            <div class="user-email">${escapeHtml(row.email || '—')}</div>
          </td>
          <td>${genderBadgeHtml(row.gender)}</td>
          <td>${row.age_at_deletion ?? '—'}</td>
          <td class="num"><span class="chip chip-violet">${fmtNumber(row.days_active)}d</span></td>
          <td class="num">${
            Number(row.reports_received || 0) > 0
              ? `<span class="chip chip-rose">${fmtNumber(row.reports_received)}</span>`
              : '<span class="muted">0</span>'
          }</td>
          <td><span class="chip">${escapeHtml(row.reason || 'Account deleted')}</span></td>
          <td class="muted">${fmtDate(row.joined_at)}</td>
          <td class="muted">${fmtDateTime(row.deleted_at)}</td>
        </tr>`
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     TAB 6: SAFETY & LIVE MATCH QUEUE
     ------------------------------------------------------------------------ */
  function renderSafetySection(d = state.data) {
    if (!d) return;
    const k = d.kpis || {};
    const qCount = Number(k.active_queue || 0);
    const online = Number(k.online_now || 0);

    $('safety-kpi-queue').textContent = fmtNumber(qCount);
    $('safety-card-queue').textContent = fmtNumber(qCount);
    $('safety-kpi-blocks').textContent = fmtNumber(k.total_blocks);
    $('safety-kpi-calls').textContent = fmtNumber(k.total_calls);
    $('safety-kpi-voice-mins').textContent = `${fmtDecimal(
      k.total_voice_minutes,
      1
    )} total call minutes`;

    $('safety-online-pool').textContent = `${fmtNumber(online)} online members`;
    $('safety-voice-pill').textContent = `${fmtNumber(k.total_calls)} voice calls · ${fmtDecimal(
      k.total_voice_minutes,
      1
    )}m`;
    $('safety-blocks-pill').textContent = `${fmtNumber(k.total_blocks)} shielded pairs`;
    $('queue-liquidity-copy').textContent =
      qCount >= 2
        ? `${fmtNumber(qCount)} members are actively searching in the live queue right now — instant pairing ready!`
        : qCount === 1
          ? '1 member is currently waiting in the live match queue for a partner.'
          : `Match queue is currently idle (${fmtNumber(online)} members online).`;
  }

  /* ------------------------------------------------------------------------
     TAB 7: GLOBAL OFFICIAL BROADCAST
     ------------------------------------------------------------------------ */
  const BROADCAST_TEMPLATES = {
    update: {
      title: 'New Penguin Update Live!',
      body: 'We just rolled out a smoother, faster Penguin build. Simply open Penguin on your phone and it will update automatically!',
    },
    maintenance: {
      title: 'Scheduled Maintenance Notice',
      body: 'Penguin will undergo brief server maintenance tonight for around 10 minutes to upgrade matchmaking speed. Your friends and chats remain completely safe.',
    },
    community: {
      title: 'Welcome to Penguin Alpha!',
      body: 'Thank you for testing Penguin early! Remember: anonymous chats unlock mutual friendship at 15 messages (or 2 minutes on voice calls), and friend chats refresh 15 focused messages daily.',
    },
    safety: {
      title: 'Keeping Penguin Kind & Welcoming',
      body: 'Help us keep Penguin a great place to meet new friends! Use the instant Block or Report controls anytime someone breaks the vibe so our team can take action fast.',
    },
  };

  function applyBroadcastTemplate(key) {
    const tpl = BROADCAST_TEMPLATES[key];
    if (!tpl) return;
    if ($('bcast-title')) $('bcast-title').value = tpl.title;
    if ($('bcast-body')) $('bcast-body').value = tpl.body;
    updateBroadcastPreview();
  }

  function updateBroadcastPreview() {
    const titleVal = ($('bcast-title')?.value || '').trim();
    const bodyVal = ($('bcast-body')?.value || '').trim();
    if ($('bcast-title-count')) {
      $('bcast-title-count').textContent = `${($('bcast-title')?.value || '').length} / 140`;
    }
    if ($('bcast-body-count')) {
      $('bcast-body-count').textContent = `${($('bcast-body')?.value || '').length} / 2000`;
    }
    if ($('bcast-preview-title')) {
      $('bcast-preview-title').textContent = titleVal || 'Penguin Official Alert';
    }
    if ($('bcast-preview-body')) {
      $('bcast-preview-body').textContent =
        bodyVal ||
        "Your official announcement will appear here inside every member's Penguin Official Notifications feed, along with an unread badge in Chats.";
    }
    if ($('bcast-preview-time')) {
      $('bcast-preview-time').textContent = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    }
  }

  function setBroadcastStatus(msg, isError = false) {
    const box = $('bcast-status');
    if (!box) return;
    if (!msg) {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    box.className = `bcast-status-box ${isError ? 'bcast-status-err' : 'bcast-status-ok'}`;
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  function syncBroadcastSubmitCopy() {
    const btn = $('bcast-submit');
    const lbl = btn?.querySelector('.btn-label');
    const hint = $('bcast-delay-hint');
    const d = Number(state.selectedBroadcastDelay ?? 3);
    if (lbl && !btn.disabled) {
      lbl.textContent =
        d > 0
          ? `Queue Broadcast (${d}-Min Cancel Window)`
          : 'Broadcast Official Alert Immediately';
    }
    if (hint) {
      hint.innerHTML =
        d > 0
          ? `Holds for <strong>${d} minutes</strong> with a live one-click <strong>Cancel</strong> countdown before broadcasting to everyone (still dispatches automatically on the server if you close this tab).`
          : 'Dispatches immediately to every Penguin member without a cancel grace period.';
    }
  }

  function renderPendingDispatchBanner() {
    const wrap = $('pending-dispatch-banner');
    if (!wrap) return;
    const schedBcasts = asArray(state.broadcastInfo?.broadcasts).filter(
      (b) => b.status === 'scheduled'
    );
    const schedDirects = asArray(state.broadcastInfo?.direct_messages).filter(
      (dm) => dm.status === 'scheduled'
    );

    if (schedBcasts.length === 0 && schedDirects.length === 0) {
      wrap.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }

    const cardsHtml = [
      ...schedBcasts.map((b) => {
        const remMs = new Date(b.scheduled_for).getTime() - serverNowMs();
        return `
          <div class="pending-dispatch-card">
            <div class="pending-dispatch-left">
              <span class="countdown-pill">
                <span class="countdown-dot"></span>
                <span data-countdown-until="${escapeHtml(b.scheduled_for)}">${formatCountdownMs(
                  remMs
                )}</span>
              </span>
              <div style="min-width:0">
                <div class="user-name">Global Broadcast Queued: ${escapeHtml(b.title)}</div>
                <div class="user-email" style="margin-top:2px">${escapeHtml(b.body)}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button type="button" class="btn btn-xs btn-rose" data-cancel-bcast="${escapeHtml(
                b.id
              )}">Cancel Broadcast</button>
              <button type="button" class="btn btn-xs btn-ghost" data-sendnow-bcast="${escapeHtml(
                b.id
              )}">Send Right Now</button>
            </div>
          </div>`;
      }),
      ...schedDirects.map((dm) => {
        const remMs = new Date(dm.scheduled_for).getTime() - serverNowMs();
        return `
          <div class="pending-dispatch-card">
            <div class="pending-dispatch-left">
              <span class="countdown-pill">
                <span class="countdown-dot"></span>
                <span data-countdown-until="${escapeHtml(dm.scheduled_for)}">${formatCountdownMs(
                  remMs
                )}</span>
              </span>
              <div style="min-width:0">
                <div class="user-name">1-on-1 Official Msg &rarr; ${escapeHtml(
                  dm.target_name || 'Member'
                )}: ${escapeHtml(dm.title)}</div>
                <div class="user-email" style="margin-top:2px">${escapeHtml(dm.body)}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button type="button" class="btn btn-xs btn-rose" data-cancel-direct="${escapeHtml(
                dm.id
              )}">Cancel Message</button>
              <button type="button" class="btn btn-xs btn-ghost" data-sendnow-direct="${escapeHtml(
                dm.id
              )}">Send Right Now</button>
            </div>
          </div>`;
      }),
    ].join('');

    wrap.innerHTML = cardsHtml;
    wrap.classList.remove('hidden');
  }

  function renderDirectOfficialHistoryTable() {
    const tbody = $('direct-history-tbody');
    if (!tbody) return;

    const all = asArray(state.broadcastInfo?.direct_messages);
    const q = (state.filters.directSearch || '').toLowerCase();
    const flt = state.filters.directFilter || 'all';
    const knownUsers = new Set(asArray(state.data?.users).map((u) => String(u.id)));

    const rows = all.filter((dm) => {
      const isAppeal = dm.direction === 'inbound' || dm.kind === 'appeal';
      if (flt === 'outbound' && isAppeal) return false;
      if (flt === 'appeal' && !isAppeal) return false;
      if (flt === 'scheduled' && dm.status !== 'scheduled') return false;
      if (q) {
        const hay = `${dm.target_name || ''} ${dm.target_email || ''} ${dm.title || ''} ${
          dm.body || ''
        } ${dm.admin_email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-title">No 1-on-1 official messages match this filter</div><div>Every direct Penguin Official message, warning, suspension, ban notice, and member appeal is archived here and inside each member's drawer.</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map((dm) => {
        const isAppeal = dm.direction === 'inbound' || dm.kind === 'appeal';
        const isSched = dm.status === 'scheduled';
        const isCanc = dm.status === 'cancelled';
        const canInspect = dm.target_uid && knownUsers.has(String(dm.target_uid));
        const remMs = isSched ? new Date(dm.scheduled_for).getTime() - serverNowMs() : 0;

        const kindChip = isAppeal
          ? '<span class="chip chip-violet">Member Appeal &rarr; Penguin</span>'
          : dm.kind === 'ban'
            ? '<span class="chip chip-rose">Penguin &rarr; Ban Notice</span>'
            : dm.kind === 'suspension'
              ? '<span class="chip chip-amber">Penguin &rarr; Suspension</span>'
              : dm.kind === 'warning'
                ? '<span class="chip chip-amber">Penguin &rarr; Warning</span>'
                : dm.kind === 'unban'
                  ? '<span class="chip chip-emerald">Penguin &rarr; Restored</span>'
                  : '<span class="chip chip-cyan">Penguin &rarr; Direct Msg</span>';

        const statusChip = isSched
          ? `<span class="countdown-pill"><span class="countdown-dot"></span><span data-countdown-until="${escapeHtml(
              dm.scheduled_for
            )}">${formatCountdownMs(remMs)}</span></span>`
          : isCanc
            ? '<span class="chip">Cancelled</span>'
            : isAppeal
              ? '<span class="chip chip-violet">Received</span>'
              : `<span class="chip chip-emerald">Delivered${
                  dm.push_delivered ? ' · Push' : ''
                }</span>`;

        return `
          <tr class="${isCanc ? 'muted' : ''}">
            <td>
              ${
                canInspect
                  ? `<button type="button" class="link-btn" style="padding:0;font-size:13.5px" data-inspect-user="${escapeHtml(
                      dm.target_uid
                    )}">${escapeHtml(dm.target_name || 'Member')}</button>`
                  : `<div class="user-name">${escapeHtml(dm.target_name || 'Member')}</div>`
              }
              <div class="user-email">${escapeHtml(dm.target_email || '')}</div>
            </td>
            <td>
              ${kindChip}
              <div class="muted" style="font-size:11px;margin-top:3px">${escapeHtml(
                dm.admin_email || 'Penguin'
              )}</div>
            </td>
            <td style="max-width:400px">
              <div class="user-name">${escapeHtml(dm.title)}</div>
              <div class="user-email" style="white-space:pre-wrap;margin-top:3px">${escapeHtml(
                dm.body
              )}</div>
            </td>
            <td>${statusChip}</td>
            <td>
              ${
                isSched
                  ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button type="button" class="btn btn-xs btn-rose" data-cancel-direct="${escapeHtml(
                        dm.id
                      )}">Cancel</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-sendnow-direct="${escapeHtml(
                        dm.id
                      )}">Send Now</button>
                    </div>`
                  : `<span class="muted">${fmtDateTime(
                      dm.cancelled_at || dm.sent_at || dm.created_at
                    )}</span>`
              }
            </td>
          </tr>`;
      })
      .join('');
  }

  function renderBroadcastSection(d = state.data) {
    const info = state.broadcastInfo || {};
    const list = asArray(info.broadcasts);
    const totalUsers = Number(info.total_users || d?.kpis?.total_users || 0);
    const pushUsers = Number(info.push_users || 0);
    const sentCountTotal = list.filter((b) => (b.status || 'sent') === 'sent').length;
    const schedCount =
      list.filter((b) => b.status === 'scheduled').length +
      asArray(info.direct_messages).filter((dm) => dm.status === 'scheduled').length;

    if ($('nav-badge-broadcast')) {
      $('nav-badge-broadcast').textContent = fmtNumber(
        schedCount > 0 ? schedCount : sentCountTotal
      );
      $('nav-badge-broadcast').classList.toggle('pill-alert', schedCount > 0);
    }
    if ($('bcast-kpi-users')) $('bcast-kpi-users').textContent = fmtNumber(totalUsers);
    if ($('bcast-kpi-push')) $('bcast-kpi-push').textContent = fmtNumber(pushUsers);
    if ($('bcast-kpi-sent')) $('bcast-kpi-sent').textContent = fmtNumber(sentCountTotal);

    syncBroadcastSubmitCopy();
    renderPendingDispatchBanner();
    renderDirectOfficialHistoryTable();

    const tbody = $('bcast-history-tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-title">No global broadcasts sent yet</div><div>Use the composer above to alert every Penguin member at once (with a 3-to-5-minute cancel safety window).</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((b) => {
        const st = b.status || 'sent';
        const isSched = st === 'scheduled';
        const isCanc = st === 'cancelled';
        const remMs = isSched ? new Date(b.scheduled_for).getTime() - serverNowMs() : 0;

        const statusCell = isSched
          ? `<span class="countdown-pill"><span class="countdown-dot"></span><span data-countdown-until="${escapeHtml(
              b.scheduled_for
            )}">${formatCountdownMs(remMs)}</span></span>`
          : isCanc
            ? '<span class="chip">Cancelled</span>'
            : '<span class="chip chip-emerald">Broadcast Sent</span>';

        return `
        <tr class="${isCanc ? 'muted' : ''}">
          <td style="max-width:410px">
            <div class="user-name">${escapeHtml(b.title)}</div>
            <div class="user-email" style="white-space:pre-wrap;margin-top:3px">${escapeHtml(
              b.body
            )}</div>
          </td>
          <td>${statusCell}</td>
          <td class="muted">${escapeHtml(b.admin_email || 'Super Admin')}</td>
          <td class="num">${
            isCanc
              ? '<span class="muted">0</span>'
              : `<span class="chip chip-emerald">${fmtNumber(b.recipients_count)} members</span>`
          }</td>
          <td class="num">${
            isCanc || isSched
              ? `<span class="muted">${isSched ? (b.send_push !== false ? 'Queued' : 'Off') : '—'}</span>`
              : Number(b.push_sent_count || 0) > 0
                ? `<span class="chip chip-violet">${fmtNumber(
                    b.push_sent_count
                  )} / ${fmtNumber(b.push_tokens_count)}</span>`
                : `<span class="muted">0 / ${fmtNumber(b.push_tokens_count)}</span>`
          }</td>
          <td>${
            isSched
              ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn btn-xs btn-rose" data-cancel-bcast="${escapeHtml(
                    b.id
                  )}">Cancel</button>
                  <button type="button" class="btn btn-xs btn-ghost" data-sendnow-bcast="${escapeHtml(
                    b.id
                  )}">Send Now</button>
                </div>`
              : `<span class="muted">${fmtDateTime(
                  b.cancelled_at || b.sent_at || b.created_at
                )}</span>`
          }</td>
        </tr>`;
      })
      .join('');
  }

  async function refreshBroadcastHistoryOnly() {
    if (state.isDemo || !sb) {
      renderBroadcastSection();
      syncCountdownLoop();
      return;
    }
    try {
      const { data: freshHist, error } = await sb.rpc('eis_get_broadcast_history');
      if (error || !freshHist) return;
      if (freshHist.server_now) {
        const srvMs = new Date(freshHist.server_now).getTime();
        if (Number.isFinite(srvMs)) {
          state.serverClockOffsetMs = srvMs - Date.now();
        }
      }
      state.broadcastInfo = {
        total_users: Number(freshHist.total_users ?? state.broadcastInfo.total_users ?? 0),
        push_users: Number(freshHist.push_users ?? state.broadcastInfo.push_users ?? 0),
        broadcasts: asArray(freshHist.broadcasts),
        direct_messages: asArray(freshHist.direct_messages),
      };
      renderBroadcastSection();
      syncCountdownLoop();
      if (state.activeDrawerUserId && !$('user-drawer')?.classList.contains('hidden')) {
        openUserDrawer(state.activeDrawerUserId);
      }
    } catch (_) {}
  }

  function syncCountdownLoop() {
    const hasScheduled =
      asArray(state.broadcastInfo?.broadcasts).some((b) => b.status === 'scheduled') ||
      asArray(state.broadcastInfo?.direct_messages).some((dm) => dm.status === 'scheduled');

    if (!hasScheduled) {
      if (state.countdownTimer) {
        clearInterval(state.countdownTimer);
        state.countdownTimer = null;
      }
      return;
    }

    if (state.countdownTimer) return;

    state.countdownTimer = setInterval(() => {
      const nowMs = serverNowMs();
      document.querySelectorAll('[data-countdown-until]').forEach((el) => {
        const untilStr = el.getAttribute('data-countdown-until');
        if (!untilStr) return;
        const rem = new Date(untilStr).getTime() - nowMs;
        el.textContent = rem > 0 ? formatCountdownMs(rem) : 'Dispatching…';
      });

      for (const b of asArray(state.broadcastInfo?.broadcasts)) {
        if (b.status === 'scheduled' && new Date(b.scheduled_for).getTime() <= nowMs) {
          const key = `b:${b.id}`;
          if (!state.dispatchingIds.has(key)) {
            state.dispatchingIds.add(key);
            dispatchScheduledBroadcastNow(b.id, true).finally(() =>
              state.dispatchingIds.delete(key)
            );
          }
        }
      }

      for (const dm of asArray(state.broadcastInfo?.direct_messages)) {
        if (dm.status === 'scheduled' && new Date(dm.scheduled_for).getTime() <= nowMs) {
          const key = `d:${dm.id}`;
          if (!state.dispatchingIds.has(key)) {
            state.dispatchingIds.add(key);
            dispatchScheduledDirectNow(dm.id, true).finally(() =>
              state.dispatchingIds.delete(key)
            );
          }
        }
      }
    }, 1000);
  }

  async function cancelScheduledBroadcast(broadcastId) {
    if (state.isDemo) {
      const item = asArray(state.broadcastInfo?.broadcasts).find(
        (x) => String(x.id) === String(broadcastId)
      );
      if (item && item.status === 'scheduled') {
        item.status = 'cancelled';
        item.cancelled_at = new Date().toISOString();
        renderAll();
        setBroadcastStatus(`Broadcast "${item.title}" was cancelled before delivery.`, false);
        showToast('Scheduled broadcast cancelled');
      }
      return;
    }

    try {
      const { error } = await sb.rpc('eis_cancel_official_broadcast', {
        p_broadcast_id: broadcastId,
      });
      if (error) throw error;
      setBroadcastStatus('Scheduled broadcast cancelled before dispatch.', false);
      showToast('Broadcast cancelled before delivery');
      await refreshBroadcastHistoryOnly();
    } catch (err) {
      showToast(err?.message || 'Could not cancel broadcast', true);
      await refreshBroadcastHistoryOnly();
    }
  }

  async function dispatchScheduledBroadcastNow(broadcastId, autoTriggered = false) {
    if (state.isDemo) {
      const item = asArray(state.broadcastInfo?.broadcasts).find(
        (x) => String(x.id) === String(broadcastId)
      );
      if (item && item.status === 'scheduled') {
        item.status = 'sent';
        item.sent_at = new Date().toISOString();
        item.push_tokens_count = Number(state.broadcastInfo?.push_users || 39);
        item.push_sent_count = item.send_push !== false ? item.push_tokens_count : 0;
        renderAll();
        showToast(
          autoTriggered
            ? `Queued broadcast "${item.title}" dispatched`
            : `Broadcast "${item.title}" sent immediately`
        );
      }
      return;
    }

    try {
      const { error } = await sb.rpc('eis_dispatch_official_broadcast_now', {
        p_broadcast_id: broadcastId,
      });
      if (error) throw error;
      if (!autoTriggered) {
        showToast('Broadcast dispatched immediately');
      } else {
        showToast('Cancel window elapsed — official broadcast dispatched');
      }
      await refreshBroadcastHistoryOnly();
    } catch (err) {
      if (!autoTriggered) {
        showToast(err?.message || 'Failed to dispatch broadcast', true);
      }
      await refreshBroadcastHistoryOnly();
    }
  }

  async function cancelScheduledDirect(msgId) {
    if (state.isDemo) {
      const item = asArray(state.broadcastInfo?.direct_messages).find(
        (x) => String(x.id) === String(msgId)
      );
      if (item && item.status === 'scheduled') {
        item.status = 'cancelled';
        item.cancelled_at = new Date().toISOString();
        renderAll();
        showToast('Scheduled 1-on-1 official message cancelled');
      }
      return;
    }

    try {
      const { error } = await sb.rpc('eis_cancel_direct_official_message', {
        p_msg_id: msgId,
      });
      if (error) throw error;
      showToast('Scheduled official message cancelled');
      await refreshBroadcastHistoryOnly();
    } catch (err) {
      showToast(err?.message || 'Could not cancel message', true);
      await refreshBroadcastHistoryOnly();
    }
  }

  async function dispatchScheduledDirectNow(msgId, autoTriggered = false) {
    if (state.isDemo) {
      const item = asArray(state.broadcastInfo?.direct_messages).find(
        (x) => String(x.id) === String(msgId)
      );
      if (item && item.status === 'scheduled') {
        item.status = 'sent';
        item.sent_at = new Date().toISOString();
        item.push_delivered = item.send_push !== false;
        renderAll();
        showToast('1-on-1 official message delivered');
      }
      return;
    }

    try {
      const { error } = await sb.rpc('eis_dispatch_direct_official_message_now', {
        p_msg_id: msgId,
      });
      if (error) throw error;
      if (!autoTriggered) showToast('Official message sent right away');
      await refreshBroadcastHistoryOnly();
    } catch (err) {
      if (!autoTriggered) showToast(err?.message || 'Could not send message', true);
      await refreshBroadcastHistoryOnly();
    }
  }

  async function handleSendBroadcast(ev) {
    ev.preventDefault();
    setBroadcastStatus('');

    const title = ($('bcast-title')?.value || '').trim();
    const body = ($('bcast-body')?.value || '').trim();
    const sendPush = Boolean($('bcast-send-push')?.checked);
    const delayMins = Number(state.selectedBroadcastDelay ?? 3);

    if (!title || !body) {
      setBroadcastStatus('Please enter both an Alert Title and an Official Message.', true);
      return;
    }

    const totalReach = Number(state.broadcastInfo?.total_users || state.data?.kpis?.total_users || 0);

    if (state.isDemo) {
      const nowMs = serverNowMs();
      const schedIso = new Date(nowMs + delayMins * 60 * 1000).toISOString();
      const newEntry = {
        id: `bcast-demo-${Date.now()}`,
        admin_email: 'sergiobrey7@gmail.com',
        title,
        body,
        status: delayMins > 0 ? 'scheduled' : 'sent',
        delay_minutes: delayMins,
        send_push: sendPush,
        scheduled_for: schedIso,
        sent_at: delayMins === 0 ? new Date(nowMs).toISOString() : null,
        recipients_count: totalReach || 48,
        push_tokens_count: Number(state.broadcastInfo?.push_users || 39),
        push_sent_count: delayMins === 0 && sendPush ? 39 : 0,
        created_at: new Date(nowMs).toISOString(),
      };
      state.broadcastInfo.broadcasts = [newEntry, ...asArray(state.broadcastInfo.broadcasts)];
      $('bcast-title').value = '';
      $('bcast-body').value = '';
      updateBroadcastPreview();
      renderAll();
      setBroadcastStatus(
        delayMins > 0
          ? `Demo Preview: Queued with a ${delayMins}-minute cancel countdown! Click "Cancel Broadcast" above anytime before 00:00.`
          : `Demo Preview: Broadcast "${title}" sent immediately!`,
        false
      );
      showToast(
        delayMins > 0
          ? `Queued (${delayMins}m cancel window active)`
          : 'Broadcast sent immediately'
      );
      return;
    }

    if (delayMins === 0) {
      const confirmed = window.confirm(
        `Send official Penguin alert "${title}" IMMEDIATELY (no cancel window) to all ${totalReach || ''} Penguin members?`
      );
      if (!confirmed) return;
    }

    const btn = $('bcast-submit');
    const lbl = btn.querySelector('.btn-label');
    const spn = btn.querySelector('.btn-spinner');
    btn.disabled = true;
    lbl.textContent =
      delayMins > 0 ? `Queuing (${delayMins}-min cancel window)…` : 'Broadcasting to all members…';
    spn.classList.remove('hidden');

    try {
      const { data: rpcData, error: rpcErr } = await sb.rpc('eis_broadcast_official_message', {
        p_title: title,
        p_body: body,
        p_delay_minutes: delayMins,
        p_send_push: sendPush,
      });
      if (rpcErr) throw rpcErr;

      $('bcast-title').value = '';
      $('bcast-body').value = '';
      updateBroadcastPreview();

      if (rpcData?.status === 'scheduled') {
        setBroadcastStatus(
          `Queued for ${Number(rpcData.recipients_count ?? totalReach).toLocaleString()} members! You have ${delayMins} minutes to click "Cancel Broadcast" above before delivery.`,
          false
        );
        showToast(`Broadcast queued (${delayMins}-min cancel window)`);
      } else {
        const recipientsCount = Number(rpcData?.recipients_count ?? totalReach);
        setBroadcastStatus(
          `Official alert delivered immediately to ${recipientsCount.toLocaleString()} Penguin members!`,
          false
        );
        showToast(`Broadcast sent to ${recipientsCount.toLocaleString()} members`);
      }

      await refreshBroadcastHistoryOnly();
    } catch (err) {
      setBroadcastStatus(err?.message || 'Failed to send official broadcast.', true);
      showToast('Broadcast failed', true);
    } finally {
      btn.disabled = false;
      spn.classList.add('hidden');
      syncBroadcastSubmitCopy();
    }
  }

  /* ------------------------------------------------------------------------
     QUICK-FIND COMMAND PALETTE (⌘K / Ctrl+K)
     ------------------------------------------------------------------------ */
  function openCmdModal() {
    const modal = $('cmd-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    const inp = $('cmd-input');
    if (inp) {
      inp.value = '';
      renderCmdResults('');
      setTimeout(() => inp.focus(), 20);
    }
  }

  function closeCmdModal() {
    $('cmd-modal')?.classList.add('hidden');
  }

  function renderCmdResults(query) {
    const container = $('cmd-results');
    if (!container) return;
    const q = (query || '').trim().toLowerCase();

    const baseActions = [
      { label: 'Executive Overview', sub: 'Module', tab: 'overview' },
      { label: 'Users & Cohort Directory', sub: 'Module', tab: 'users' },
      { label: 'Bug Reports & Alpha Releases', sub: 'Module', tab: 'bugs' },
      { label: 'Moderation & Trust Queue', sub: 'Module', tab: 'reports' },
      { label: 'Retention & Churn Analytics', sub: 'Module', tab: 'deletions' },
      { label: 'Safety & Live Match Queue', sub: 'Module', tab: 'safety' },
      { label: 'Global Official Broadcast', sub: 'Official Comms', tab: 'broadcast' },
      { label: 'Run Live Backend & APK Health Check', sub: 'Action', action: 'probe' },
      { label: 'Sync Live Supabase Telemetry Now', sub: 'Action', action: 'sync' },
      { label: 'Export Current View to CSV', sub: 'Action', action: 'csv' },
      { label: 'Switch Dark / Light Mode', sub: 'Theme', action: 'theme' },
    ];

    const matchedActions = baseActions.filter(
      (a) => !q || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q)
    );

    const matchedUsers = asArray(state.data?.users)
      .filter((u) => {
        if (!q) return false;
        const hay = `${u.display_name || ''} ${u.email || ''} ${u.id || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);

    const itemsHtml = [
      ...matchedUsers.map(
        (u) => `
        <button type="button" class="cmd-item" data-cmd-user="${escapeHtml(u.id)}">
          <span><strong>${escapeHtml(u.display_name || 'Member')}</strong> · ${escapeHtml(
            u.email || ''
          )}</span>
          <span class="cmd-item-sub">Member</span>
        </button>`
      ),
      ...matchedActions.map(
        (a) => `
        <button
          type="button"
          class="cmd-item"
          ${a.tab ? `data-cmd-tab="${a.tab}"` : ''}
          ${a.action ? `data-cmd-action="${a.action}"` : ''}
        >
          <span>${escapeHtml(a.label)}</span>
          <span class="cmd-item-sub">${escapeHtml(a.sub)}</span>
        </button>`
      ),
    ].join('');

    container.innerHTML =
      itemsHtml || '<div class="empty-state">No matching modules or members.</div>';
  }

  /* ------------------------------------------------------------------------
     CHANGE ADMIN PASSWORD & DIRECT SINGLE-USER OFFICIAL MESSAGE
     ------------------------------------------------------------------------ */
  function openPasswordModal() {
    if ($('new-admin-password')) $('new-admin-password').value = '';
    if ($('confirm-admin-password')) $('confirm-admin-password').value = '';
    const st = $('pwd-modal-status');
    if (st) {
      st.classList.add('hidden');
      st.textContent = '';
    }
    $('password-modal')?.classList.remove('hidden');
  }

  function closePasswordModal() {
    $('password-modal')?.classList.add('hidden');
  }

  async function handleChangeAdminPassword(ev) {
    ev.preventDefault();
    const st = $('pwd-modal-status');
    const setStatus = (msg, isErr) => {
      if (!st) return;
      st.className = `bcast-status-box ${isErr ? 'bcast-status-err' : 'bcast-status-ok'}`;
      st.textContent = msg;
      st.classList.remove('hidden');
    };

    if (state.isDemo) {
      setStatus('Demo Preview Mode: sign in to Live EIS to change your admin password.', true);
      return;
    }

    const p1 = $('new-admin-password')?.value || '';
    const p2 = $('confirm-admin-password')?.value || '';
    if (p1.length < 8) {
      setStatus('Password must be at least 8 characters long.', true);
      return;
    }
    if (p1 !== p2) {
      setStatus('Passwords do not match.', true);
      return;
    }

    const btn = $('pwd-submit-btn');
    if (btn) btn.disabled = true;
    try {
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) throw error;
      setStatus('Admin password updated!', false);
      showToast('Admin password updated');
      setTimeout(closePasswordModal, 1300);
    } catch (err) {
      setStatus(err?.message || 'Failed to update password.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function openDirectMsgModal(targetUid, targetName) {
    if (!targetUid) return;
    if ($('dmsg-target-uid')) $('dmsg-target-uid').value = targetUid;
    if ($('dmsg-target-label')) $('dmsg-target-label').textContent = targetName || 'Penguin Member';
    if ($('dmsg-title')) $('dmsg-title').value = '';
    if ($('dmsg-body')) $('dmsg-body').value = '';
    const st = $('dmsg-status');
    if (st) {
      st.classList.add('hidden');
      st.textContent = '';
    }
    $('direct-msg-modal')?.classList.remove('hidden');
  }

  function closeDirectMsgModal() {
    $('direct-msg-modal')?.classList.add('hidden');
  }

  async function handleSendDirectOfficialMsg(ev) {
    ev.preventDefault();
    const st = $('dmsg-status');
    const setStatus = (msg, isErr) => {
      if (!st) return;
      st.className = `bcast-status-box ${isErr ? 'bcast-status-err' : 'bcast-status-ok'}`;
      st.textContent = msg;
      st.classList.remove('hidden');
    };

    const targetUid = ($('dmsg-target-uid')?.value || '').trim();
    const targetName = $('dmsg-target-label')?.textContent || 'Member';
    const title = ($('dmsg-title')?.value || '').trim();
    const body = ($('dmsg-body')?.value || '').trim();
    const sendPush = Boolean($('dmsg-send-push')?.checked);
    const delayMins = Number(state.selectedDirectDelay ?? 3);

    if (!targetUid || !title || !body) {
      setStatus('Title and message are required.', true);
      return;
    }

    if (state.isDemo) {
      const nowMs = serverNowMs();
      const targetUser = asArray(state.data?.users).find(
        (u) => String(u.id) === String(targetUid)
      );
      const dmEntry = {
        id: `dm-demo-${Date.now()}`,
        target_uid: targetUid,
        target_name: targetUser?.display_name || targetName,
        target_email: targetUser?.email || '',
        direction: 'outbound',
        kind: 'direct',
        admin_email: 'sergiobrey7@gmail.com',
        title,
        body,
        status: delayMins > 0 ? 'scheduled' : 'sent',
        delay_minutes: delayMins,
        send_push: sendPush,
        push_delivered: delayMins === 0 && sendPush,
        scheduled_for: new Date(nowMs + delayMins * 60 * 1000).toISOString(),
        sent_at: delayMins === 0 ? new Date(nowMs).toISOString() : null,
        created_at: new Date(nowMs).toISOString(),
      };
      state.broadcastInfo.direct_messages = [
        dmEntry,
        ...asArray(state.broadcastInfo.direct_messages),
      ];
      renderAll();
      setStatus(
        delayMins > 0
          ? `Queued for ${targetName} (${delayMins}-min cancel window active)!`
          : `Official Penguin message delivered to ${targetName}!`,
        false
      );
      showToast(
        delayMins > 0
          ? `Queued for ${targetName} (${delayMins}m cancel window)`
          : `Official message sent to ${targetName}`
      );
      setTimeout(closeDirectMsgModal, 900);
      return;
    }

    const btn = $('dmsg-submit-btn');
    if (btn) btn.disabled = true;
    try {
      const { data: rpcRes, error } = await sb.rpc('eis_send_official_message_to_user', {
        p_target_uid: targetUid,
        p_title: title,
        p_body: body,
        p_delay_minutes: delayMins,
        p_send_push: sendPush,
      });
      if (error) throw error;

      const isSched = rpcRes?.status === 'scheduled';
      setStatus(
        isSched
          ? `Queued for ${targetName}! You have ${delayMins} minutes to cancel if needed.`
          : `Official Penguin message delivered immediately to ${targetName}!`,
        false
      );
      showToast(
        isSched
          ? `Queued for ${targetName} (${delayMins}m cancel window)`
          : `Official message sent to ${targetName}`
      );
      await refreshBroadcastHistoryOnly();
      setTimeout(closeDirectMsgModal, 1000);
    } catch (err) {
      setStatus(err?.message || 'Failed to send official message.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     CORPORATE ACCOUNT MODERATION & APPEAL ENFORCEMENT MODAL
     ------------------------------------------------------------------------ */
  function selectModActionOption(action) {
    state.selectedModAction = action;
    document.querySelectorAll('#mod-action-grid .mod-action-opt').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.action === action);
    });
    const submitLbl = $('mod-user-submit-btn')?.querySelector('.btn-label');
    if (submitLbl) {
      submitLbl.textContent = `Apply: ${formatModActionLabel(action)}`;
    }
  }

  function openModerateUserModal(targetUid, reportId = '', preselectAction = '', defaultReason = '') {
    const u = asArray(state.data?.users).find((x) => String(x.id) === String(targetUid));
    if (!u) {
      showToast('Member record not found', true);
      return;
    }

    if ($('mod-target-uid')) $('mod-target-uid').value = String(u.id);
    if ($('mod-report-id')) $('mod-report-id').value = reportId ? String(reportId) : '';
    if ($('mod-target-name')) {
      $('mod-target-name').textContent = u.display_name || u.email || 'Penguin Member';
    }

    const modSt = effectiveModerationStatus(u);
    if ($('mod-target-meta')) {
      $('mod-target-meta').textContent =
        modSt === 'suspended' && u.banned_until
          ? `Suspended until ${fmtDateTime(u.banned_until)} · ${fmtNumber(
              u.reports_received || 0
            )} reports`
          : `${u.email || 'No email'} · ${fmtNumber(u.reports_received || 0)} reports · ${fmtNumber(
              u.warning_count || 0
            )} warnings`;
    }

    const badgeEl = $('mod-target-badge');
    if (badgeEl) {
      if (modSt === 'banned') {
        badgeEl.className = 'chip chip-rose';
        badgeEl.textContent = u.ban_source === 'anti_mod' ? 'Modded APK Ban' : 'Banned';
      } else if (modSt === 'suspended') {
        badgeEl.className = 'chip chip-amber';
        badgeEl.textContent = 'Suspended';
      } else if (modSt === 'warned') {
        badgeEl.className = 'chip chip-amber';
        badgeEl.textContent = 'Warned';
      } else {
        badgeEl.className = 'chip chip-emerald';
        badgeEl.textContent = 'Active';
      }
    }

    const appealBox = $('mod-appeal-callout');
    const appealTxt = $('mod-appeal-text');
    const hasAppeal =
      String(u.appeal_status || '').toLowerCase() === 'pending' && u.appeal_message;
    if (appealBox && appealTxt) {
      if (hasAppeal) {
        appealTxt.textContent = u.appeal_message;
        appealBox.classList.remove('hidden');
      } else {
        appealTxt.textContent = '';
        appealBox.classList.add('hidden');
      }
    }

    const chosenAction =
      preselectAction ||
      (hasAppeal ? 'unban' : modSt === 'banned' || modSt === 'suspended' ? 'unban' : 'warn');
    selectModActionOption(chosenAction);

    if ($('mod-reason-input')) {
      $('mod-reason-input').value =
        defaultReason ||
        (chosenAction === 'unban'
          ? 'Appeal reviewed and approved — account access restored.'
          : u.ban_reason || '');
    }

    const stBox = $('mod-user-status');
    if (stBox) {
      stBox.classList.add('hidden');
      stBox.textContent = '';
    }

    $('moderate-user-modal')?.classList.remove('hidden');
  }

  function closeModerateUserModal() {
    $('moderate-user-modal')?.classList.add('hidden');
  }

  async function executeModerationAction({ targetUid, action, reason, reportId = null }) {
    const cleanReason =
      (reason || '').trim() ||
      (action === 'unban'
        ? 'Account reviewed and restored by Penguin Trust & Safety.'
        : 'Violation of Penguin Community Guidelines.');

    if (state.isDemo) {
      const u = asArray(state.data?.users).find((x) => String(x.id) === String(targetUid));
      if (!u) return;
      const nowIso = new Date().toISOString();
      let hours = null;
      let untilIso = null;
      let dmTitle = 'Penguin Trust & Safety Notice';
      let dmKind = 'direct';

      if (action === 'warn') {
        u.warning_count = Number(u.warning_count || 0) + 1;
        if (effectiveModerationStatus(u) === 'active') u.moderation_status = 'warned';
        dmTitle = 'Official Community Warning';
        dmKind = 'warning';
      } else if (action.startsWith('suspend_')) {
        hours =
          action === 'suspend_24h'
            ? 24
            : action === 'suspend_3d'
              ? 72
              : action === 'suspend_7d'
                ? 168
                : 720;
        untilIso = new Date(Date.now() + hours * 3600 * 1000).toISOString();
        u.moderation_status = 'suspended';
        u.banned_until = untilIso;
        u.ban_reason = cleanReason;
        u.ban_source = 'admin';
        u.banned_at = nowIso;
        u.is_online = false;
        u.appeal_status = null;
        dmTitle = 'Account Temporarily Suspended';
        dmKind = 'suspension';
      } else if (action === 'ban') {
        u.moderation_status = 'banned';
        u.banned_until = null;
        u.ban_reason = cleanReason;
        u.ban_source = 'admin';
        u.banned_at = nowIso;
        u.is_online = false;
        u.appeal_status = null;
        dmTitle = 'Account Permanently Banned';
        dmKind = 'ban';
      } else if (action === 'unban') {
        u.moderation_status = 'active';
        u.banned_until = null;
        u.ban_reason = null;
        u.ban_source = null;
        u.banned_at = null;
        if (u.appeal_status === 'pending') u.appeal_status = 'approved';
        dmTitle = 'Account Access Restored';
        dmKind = 'unban';
      } else if (action === 'reject_appeal') {
        u.appeal_status = 'rejected';
        dmTitle = 'Account Appeal Reviewed';
        dmKind = 'direct';
      }

      for (const r of asArray(state.data?.reports)) {
        if (String(r.reported_user_id) === String(targetUid)) {
          r.reported_moderation_status = u.moderation_status;
          r.reported_banned_until = u.banned_until;
          r.reported_ban_source = u.ban_source;
          r.reported_warning_count = u.warning_count;
          r.reported_appeal_status = u.appeal_status;
          if (
            ['warn', 'suspend_24h', 'suspend_3d', 'suspend_7d', 'suspend_30d', 'ban'].includes(
              action
            ) &&
            (reportId ? String(r.id) === String(reportId) : r.status === 'open')
          ) {
            r.status = 'action_taken';
            r.admin_notes = `${formatModActionLabel(action)}: ${cleanReason}`;
            r.reviewed_at = nowIso;
          }
        }
      }

      state.data.kpis.open_reports = asArray(state.data.reports).filter(
        (r) => r.status === 'open'
      ).length;
      state.data.kpis.restricted_users = asArray(state.data.users).filter((x) => {
        const st = effectiveModerationStatus(x);
        return st === 'banned' || st === 'suspended';
      }).length;
      state.data.kpis.pending_appeals = asArray(state.data.users).filter(
        (x) => String(x.appeal_status || '') === 'pending'
      ).length;
      state.data.kpis.tamper_bans = asArray(state.data.users).filter(
        (x) => effectiveModerationStatus(x) === 'banned' && x.ban_source === 'anti_mod'
      ).length;

      state.data.moderation_actions = [
        {
          id: `ma-demo-${Date.now()}`,
          target_uid: u.id,
          target_name: u.display_name,
          target_email: u.email,
          admin_email: 'sergiobrey7@gmail.com',
          action,
          reason: cleanReason,
          duration_hours: hours,
          banned_until: untilIso,
          created_at: nowIso,
        },
        ...asArray(state.data.moderation_actions),
      ];

      state.broadcastInfo.direct_messages = [
        {
          id: `dm-demo-${Date.now()}`,
          target_uid: u.id,
          target_name: u.display_name,
          target_email: u.email,
          direction: 'outbound',
          kind: dmKind,
          admin_email: 'sergiobrey7@gmail.com',
          title: dmTitle,
          body: cleanReason,
          status: 'sent',
          send_push: true,
          push_delivered: true,
          sent_at: nowIso,
          created_at: nowIso,
        },
        ...asArray(state.broadcastInfo.direct_messages),
      ];

      renderAll();
      showToast(`${formatModActionLabel(action)} applied to ${u.display_name || 'member'}`);
      return;
    }

    const { error } = await sb.rpc('eis_moderate_user', {
      p_target_uid: targetUid,
      p_action: action,
      p_reason: cleanReason,
      p_report_id: reportId || null,
    });
    if (error) throw error;

    showToast(`${formatModActionLabel(action)} applied`);
    await loadDashboard(true);
  }

  async function handleModerateUserSubmit(ev) {
    ev.preventDefault();
    const stBox = $('mod-user-status');
    const setStatus = (msg, isErr) => {
      if (!stBox) return;
      stBox.className = `bcast-status-box ${isErr ? 'bcast-status-err' : 'bcast-status-ok'}`;
      stBox.textContent = msg;
      stBox.classList.remove('hidden');
    };

    const targetUid = ($('mod-target-uid')?.value || '').trim();
    const reportId = ($('mod-report-id')?.value || '').trim();
    const reason = ($('mod-reason-input')?.value || '').trim();
    const action = state.selectedModAction || 'warn';

    if (!targetUid || !reason) {
      setStatus('Please provide an official policy reason for the member.', true);
      return;
    }

    const btn = $('mod-user-submit-btn');
    if (btn) btn.disabled = true;
    try {
      await executeModerationAction({
        targetUid,
        action,
        reason,
        reportId: reportId || null,
      });
      setStatus(`${formatModActionLabel(action)} recorded and sent via Penguin Official.`, false);
      setTimeout(closeModerateUserModal, 800);
    } catch (err) {
      setStatus(err?.message || 'Moderation action failed.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     CSV EXPORT (All 7 Tabs)
     ------------------------------------------------------------------------ */
  function csvCell(v) {
    const s = v === null || v === undefined ? '' : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  }

  function exportCsvForTab(targetTab = state.tab) {
    if (!state.data) return;
    let filename = 'penguin-eis.csv';
    let headers = [];
    let rows = [];

    if (targetTab === 'users') {
      filename = 'penguin-users.csv';
      headers = ['ID', 'Display Name', 'Email', 'Gender', 'Age', 'Online', 'Reports Received', 'Joined'];
      rows = getFilteredUsers().map((u) => [
        u.id,
        u.display_name,
        u.email,
        u.gender,
        u.age ?? '',
        u.is_online,
        u.reports_received,
        u.created_at,
      ]);
    } else if (targetTab === 'bugs') {
      filename = 'penguin-bug-reports.csv';
      headers = ['ID', 'Category', 'Status', 'APK Version', 'Build', 'Device', 'OS', 'Reporter', 'Email', 'Message', 'Admin Notes', 'Created At'];
      rows = getFilteredBugs().map((b) => [
        b.id,
        b.category,
        b.status,
        b.app_version,
        b.app_build,
        b.device_model,
        b.os_version,
        b.reporter_name,
        b.reporter_email,
        b.message,
        b.admin_notes || '',
        b.created_at,
      ]);
    } else if (targetTab === 'reports') {
      filename = 'penguin-moderation-reports.csv';
      headers = ['Report ID', 'Status', 'Reported User', 'Reported Email', 'Gender', 'Account Active', 'Total Reports', 'Reason', 'Reporter', 'Admin Notes', 'Created At'];
      rows = getFilteredReports().map((r) => [
        r.id,
        r.status,
        r.reported_name,
        r.reported_email,
        r.reported_gender,
        r.reported_is_active,
        r.reported_total_reports,
        r.reason,
        r.reporter_name,
        r.admin_notes || '',
        r.created_at,
      ]);
    } else if (targetTab === 'deletions') {
      filename = 'penguin-churn-deletions.csv';
      headers = ['Deleted User ID', 'Display Name', 'Email', 'Gender', 'Age', 'Days Active', 'Reports', 'Reason', 'Joined At', 'Deleted At'];
      rows = getFilteredDeletions().map((d) => [
        d.deleted_user_id,
        d.display_name,
        d.email,
        d.gender,
        d.age_at_deletion ?? '',
        d.days_active,
        d.reports_received,
        d.reason,
        d.joined_at,
        d.deleted_at,
      ]);
    } else if (targetTab === 'safety') {
      filename = 'penguin-safety-summary.csv';
      headers = ['Metric', 'Value'];
      rows = [
        ['active_match_queue', state.data.kpis?.active_queue ?? 0],
        ['shielded_block_pairs', state.data.kpis?.total_blocks ?? 0],
        ['completed_voice_calls', state.data.kpis?.total_calls ?? 0],
        ['total_voice_minutes', state.data.kpis?.total_voice_minutes ?? 0],
      ];
    } else if (targetTab === 'broadcast') {
      filename = 'penguin-official-broadcasts.csv';
      headers = ['ID', 'Title', 'Message', 'Sent By', 'In-App Recipients', 'Push Sent', 'Dispatched At'];
      rows = asArray(state.broadcastInfo?.broadcasts).map((b) => [
        b.id,
        b.title,
        b.body,
        b.admin_email || '',
        b.recipients_count ?? 0,
        b.push_sent_count ?? 0,
        b.created_at,
      ]);
    } else {
      filename = 'penguin-eis-kpis.csv';
      headers = ['Metric', 'Value'];
      rows = [
        ...Object.entries(state.data.kpis || {}),
        ...Object.entries(state.insights?.active || {}).map(([k, v]) => [`active_${k}`, v]),
        ...Object.entries(state.insights?.bug_counts || {}).map(([k, v]) => [`bugs_${k}`, v]),
      ];
    }

    const csv = [
      headers.map(csvCell).join(','),
      ...rows.map((r) => r.map(csvCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filename}`);
  }

  /* ------------------------------------------------------------------------
     Navigation & Interactive Event Delegation
     ------------------------------------------------------------------------ */
  function switchTab(tabName) {
    if (!TAB_TITLES[tabName]) return;
    state.tab = tabName;
    $('view-title').textContent = TAB_TITLES[tabName];

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    closeMobileSidebar();

    setTimeout(() => {
      if (tabName === 'overview') {
        charts.growth?.resize();
        charts.gender?.resize();
        charts.age?.resize();
        charts.engagement?.resize();
      } else if (tabName === 'bugs') {
        charts.devices?.resize();
      } else if (tabName === 'deletions') {
        charts.delGender?.resize();
      }
    }, 45);
  }

  function openMobileSidebar() {
    $('sidebar').classList.add('open');
    $('sidebar-backdrop').classList.remove('hidden');
  }

  function closeMobileSidebar() {
    $('sidebar').classList.remove('open');
    $('sidebar-backdrop').classList.add('hidden');
  }

  function bindPillGroup(groupId, stateKey, onUpdate) {
    const group = $(groupId);
    if (!group) return;
    group.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      group.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.filters[stateKey] = btn.dataset.val;
      onUpdate();
    });
  }

  function bindEvents() {
    syncThemeLabel();
    initLiquidGlassPhysics();

    $('theme-toggle')?.addEventListener('click', toggleTheme);
    $('auth-theme-toggle')?.addEventListener('click', toggleTheme);

    $('login-form')?.addEventListener('submit', handleLogin);
    $('toggle-password')?.addEventListener('click', () => {
      const inp = $('login-password');
      const reveal = inp.type === 'password';
      inp.type = reveal ? 'text' : 'password';
      $('toggle-password').setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    });

    $('btn-logout')?.addEventListener('click', handleLogout);
    $('btn-refresh')?.addEventListener('click', async () => {
      if (state.isDemo) {
        renderAll();
        probeBackendHealth(true);
        showToast('Demo Preview telemetry refreshed');
        return;
      }
      await loadDashboard(false);
      probeBackendHealth(true);
      showToast('Live EIS telemetry synced');
    });
    $('btn-export')?.addEventListener('click', () => exportCsvForTab(state.tab));
    $('btn-export-users')?.addEventListener('click', () => exportCsvForTab('users'));
    $('btn-probe-health')?.addEventListener('click', () => probeBackendHealth(false));

    $('auto-refresh-toggle')?.addEventListener('change', (e) => {
      if (e.target.checked) startAutoRefresh();
      else stopAutoRefresh();
    });

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => switchTab(el.dataset.jump));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          switchTab(el.dataset.jump);
        }
      });
    });

    // Quick-Find Command Palette (⌘K / Ctrl+K)
    $('btn-open-cmd')?.addEventListener('click', openCmdModal);
    $('close-cmd-modal')?.addEventListener('click', closeCmdModal);
    $('cmd-modal')?.addEventListener('click', (e) => {
      if (e.target === $('cmd-modal')) closeCmdModal();
    });
    $('cmd-input')?.addEventListener('input', (e) => renderCmdResults(e.target.value));
    $('cmd-results')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.cmd-item');
      if (!btn) return;
      closeCmdModal();
      if (btn.dataset.cmdTab) {
        switchTab(btn.dataset.cmdTab);
      } else if (btn.dataset.cmdUser) {
        openUserDrawer(btn.dataset.cmdUser);
      } else if (btn.dataset.cmdAction === 'probe') {
        switchTab('safety');
        probeBackendHealth(false);
      } else if (btn.dataset.cmdAction === 'sync') {
        $('btn-refresh')?.click();
      } else if (btn.dataset.cmdAction === 'csv') {
        exportCsvForTab(state.tab);
      } else if (btn.dataset.cmdAction === 'theme') {
        toggleTheme();
      }
    });

    document.addEventListener('click', (e) => {
      const sigJump = e.target.closest('[data-sig-jump]');
      if (sigJump) {
        switchTab(sigJump.dataset.sigJump);
        return;
      }
      const sigScroll = e.target.closest('[data-sig-scroll]');
      if (sigScroll) {
        if (state.tab !== 'overview') switchTab('overview');
        const target = $(sigScroll.dataset.sigScroll);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const inspectEl = e.target.closest('[data-inspect-user]');
      if (inspectEl) {
        openUserDrawer(inspectEl.dataset.inspectUser);
        return;
      }
      const officialMsgEl = e.target.closest('[data-official-msg-uid]');
      if (officialMsgEl) {
        openDirectMsgModal(
          officialMsgEl.dataset.officialMsgUid,
          officialMsgEl.dataset.officialMsgName
        );
        return;
      }
      const openModEl = e.target.closest('[data-open-moderate-uid]');
      if (openModEl) {
        openModerateUserModal(
          openModEl.dataset.openModerateUid,
          openModEl.dataset.openModerateReport || '',
          openModEl.dataset.openModerateAction || '',
          openModEl.dataset.openModerateReason || ''
        );
        return;
      }
      const quickModEl = e.target.closest('[data-quick-mod-uid]');
      if (quickModEl) {
        const act = quickModEl.dataset.quickModAction || 'unban';
        openModerateUserModal(
          quickModEl.dataset.quickModUid,
          '',
          act,
          act === 'unban'
            ? 'Appeal reviewed and approved — account access restored.'
            : 'Appeal reviewed — current restriction upheld under Community Guidelines.'
        );
        return;
      }
      const cancelBcastEl = e.target.closest('[data-cancel-bcast]');
      if (cancelBcastEl) {
        cancelBcastEl.disabled = true;
        cancelScheduledBroadcast(cancelBcastEl.dataset.cancelBcast).finally(() => {
          cancelBcastEl.disabled = false;
        });
        return;
      }
      const sendNowBcastEl = e.target.closest('[data-sendnow-bcast]');
      if (sendNowBcastEl) {
        sendNowBcastEl.disabled = true;
        dispatchScheduledBroadcastNow(sendNowBcastEl.dataset.sendnowBcast, false).finally(() => {
          sendNowBcastEl.disabled = false;
        });
        return;
      }
      const cancelDirectEl = e.target.closest('[data-cancel-direct]');
      if (cancelDirectEl) {
        cancelDirectEl.disabled = true;
        cancelScheduledDirect(cancelDirectEl.dataset.cancelDirect).finally(() => {
          cancelDirectEl.disabled = false;
        });
        return;
      }
      const sendNowDirectEl = e.target.closest('[data-sendnow-direct]');
      if (sendNowDirectEl) {
        sendNowDirectEl.disabled = true;
        dispatchScheduledDirectNow(sendNowDirectEl.dataset.sendnowDirect, false).finally(() => {
          sendNowDirectEl.disabled = false;
        });
      }
    });

    $('open-sidebar')?.addEventListener('click', openMobileSidebar);
    $('close-sidebar')?.addEventListener('click', closeMobileSidebar);
    $('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.engagementMode = btn.dataset.eng;
        renderEngagementChart();
      });
    });

    $('users-search')?.addEventListener('input', (e) => {
      state.filters.usersSearch = e.target.value;
      renderUsersTable();
    });
    bindPillGroup('users-gender-filter', 'usersGender', renderUsersTable);
    $('users-status-filter')?.addEventListener('change', (e) => {
      state.filters.usersStatus = e.target.value;
      renderUsersTable();
    });
    $('users-sort')?.addEventListener('change', (e) => {
      state.filters.usersSort = e.target.value;
      renderUsersTable();
    });
    $('users-tbody')?.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-user-id]');
      if (tr) openUserDrawer(tr.dataset.userId);
    });

    $('bugs-search')?.addEventListener('input', (e) => {
      state.filters.bugsSearch = e.target.value;
      renderBugTriageCards();
    });
    bindPillGroup('bugs-category-filter', 'bugsCategory', renderBugTriageCards);
    bindPillGroup('bugs-status-filter', 'bugsStatus', renderBugTriageCards);
    $('bugs-container')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-bug-status]');
      if (!btn) return;
      btn.disabled = true;
      updateBugStatus(btn.dataset.bugId, btn.dataset.bugStatus).finally(() => {
        btn.disabled = false;
      });
    });

    $('reports-search')?.addEventListener('input', (e) => {
      state.filters.reportsSearch = e.target.value;
      renderReportsSection();
    });
    bindPillGroup('reports-status-filter', 'reportsStatus', () => renderReportsSection());
    $('reports-container')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mod-status]');
      if (!btn) return;
      btn.disabled = true;
      updateReportStatus(btn.dataset.modId, btn.dataset.modStatus).finally(() => {
        btn.disabled = false;
      });
    });

    $('deletions-search')?.addEventListener('input', (e) => {
      state.filters.deletionsSearch = e.target.value;
      renderDeletionsSection();
    });
    bindPillGroup('deletions-gender-filter', 'deletionsGender', () => renderDeletionsSection());

    const loginEmailEl = $('login-email');
    const resetLinkEl = $('link-reset-page');
    if (loginEmailEl && resetLinkEl) {
      const syncResetHref = () => {
        const val = loginEmailEl.value.trim();
        resetLinkEl.href = val
          ? `../reset-password/?email=${encodeURIComponent(val)}`
          : '../reset-password/';
      };
      loginEmailEl.addEventListener('input', syncResetHref);
      syncResetHref();
    }
    $('btn-inline-reset')?.addEventListener('click', handleInlinePasswordReset);

    $('bcast-title')?.addEventListener('input', updateBroadcastPreview);
    $('bcast-body')?.addEventListener('input', updateBroadcastPreview);
    $('bcast-templates')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tpl]');
      if (btn) applyBroadcastTemplate(btn.dataset.tpl);
    });
    $('bcast-delay-group')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delay]');
      if (!btn) return;
      $('bcast-delay-group')
        .querySelectorAll('.delay-pill')
        .forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedBroadcastDelay = Number(btn.dataset.delay || 0);
      syncBroadcastSubmitCopy();
    });
    $('dmsg-delay-group')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delay]');
      if (!btn) return;
      $('dmsg-delay-group')
        .querySelectorAll('.delay-pill')
        .forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedDirectDelay = Number(btn.dataset.delay || 0);
    });
    $('direct-history-search')?.addEventListener('input', (e) => {
      state.filters.directSearch = e.target.value;
      renderDirectOfficialHistoryTable();
    });
    bindPillGroup('direct-history-filter', 'directFilter', renderDirectOfficialHistoryTable);
    $('bcast-form')?.addEventListener('submit', handleSendBroadcast);

    $('close-moderate-user-modal')?.addEventListener('click', closeModerateUserModal);
    $('moderate-user-modal')?.addEventListener('click', (e) => {
      if (e.target === $('moderate-user-modal')) closeModerateUserModal();
    });
    $('mod-action-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn) selectModActionOption(btn.dataset.action);
    });
    $('mod-reason-presets')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-reason]');
      if (btn && $('mod-reason-input')) {
        $('mod-reason-input').value = btn.dataset.reason;
      }
    });
    $('moderate-user-form')?.addEventListener('submit', handleModerateUserSubmit);

    $('close-drawer')?.addEventListener('click', closeUserDrawer);
    $('drawer-backdrop')?.addEventListener('click', closeUserDrawer);
    $('btn-open-password-modal')?.addEventListener('click', openPasswordModal);
    $('close-password-modal')?.addEventListener('click', closePasswordModal);
    $('password-modal')?.addEventListener('click', (e) => {
      if (e.target === $('password-modal')) closePasswordModal();
    });
    $('change-password-form')?.addEventListener('submit', handleChangeAdminPassword);

    $('close-direct-msg-modal')?.addEventListener('click', closeDirectMsgModal);
    $('direct-msg-modal')?.addEventListener('click', (e) => {
      if (e.target === $('direct-msg-modal')) closeDirectMsgModal();
    });
    $('direct-msg-form')?.addEventListener('submit', handleSendDirectOfficialMsg);

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!$('app-view')?.classList.contains('hidden')) {
          e.preventDefault();
          openCmdModal();
        }
        return;
      }
      if (e.key === 'Escape') {
        closeCmdModal();
        closeUserDrawer();
        closePasswordModal();
        closeDirectMsgModal();
        closeModerateUserModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();

    if (state.isDemo) {
      enterDemoMode();
      return;
    }

    if (!window.supabase || !window.supabase.createClient) {
      showAuthAlert('Supabase client failed to load. Please check your internet connection.');
      return;
    }

    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    });

    initSession();
  });
})();
