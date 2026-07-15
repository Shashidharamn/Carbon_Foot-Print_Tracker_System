// extras.js - full interactivity for tips & about pages (merged & robust)
document.addEventListener('DOMContentLoaded', () => {
  // ---- Helpers ----
  function showToast(text, timeout = 2200) {
    const t = document.createElement('div');
    t.textContent = text;
    t.style.position = 'fixed';
    t.style.right = '18px';
    t.style.bottom = '18px';
    t.style.background = '#0f5252';
    t.style.color = 'white';
    t.style.padding = '10px 12px';
    t.style.borderRadius = '10px';
    t.style.boxShadow = '0 12px 30px rgba(2,6,23,0.12)';
    t.style.zIndex = 9999;
    document.body.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity .6s';
      t.style.opacity = 0;
      setTimeout(() => t.remove(), 700);
    }, timeout);
  }

  // ---- Share Tip Modal ----
  const shareBtn = document.getElementById('shareTipBtn');
  const shareModal = document.getElementById('shareModal');
  const closeShare = document.getElementById('closeShare');
  const saveShare = document.getElementById('saveShare');
  const copyShare = document.getElementById('copyShare');
  const shareText = document.getElementById('shareText');
  const shareSaved = document.getElementById('shareSaved');

  if (shareBtn && shareModal && closeShare && saveShare && copyShare && shareText && shareSaved) {
    // open modal
    shareBtn.addEventListener('click', () => {
      shareModal.setAttribute('aria-hidden', 'false');
      setTimeout(() => shareText.focus(), 80);
    });

    // close modal (close button)
    closeShare.addEventListener('click', () => {
      shareModal.setAttribute('aria-hidden', 'true');
      shareSaved.style.display = 'none';
    });

    // close modal by clicking overlay (outside modal-content)
    shareModal.addEventListener('click', (e) => {
      if (e.target === shareModal) {
        shareModal.setAttribute('aria-hidden', 'true');
        shareSaved.style.display = 'none';
      }
    });

    // save handler: save, show confirmation, auto-close and toast
    saveShare.addEventListener('click', () => {
      const t = shareText.value.trim();
      if (!t) {
        alert('Enter a tip first!');
        return;
      }
      const tips = JSON.parse(localStorage.getItem('userTips') || '[]');
      tips.unshift({ text: t, date: new Date().toISOString() });
      localStorage.setItem('userTips', JSON.stringify(tips));

      // show saved message briefly and auto-close
      shareSaved.style.display = 'block';
      shareText.value = '';

      setTimeout(() => {
        shareModal.setAttribute('aria-hidden', 'true');
        shareSaved.style.display = 'none';
        showToast('Tip saved!');
      }, 700);
    });

    // copy handler
    copyShare.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(shareText.value || '');
        showToast('Copied to clipboard!');
      } catch (err) {
        alert('Could not copy — please select and copy manually.');
      }
    });
  } // end share modal setup

  // ---- Tip cards: show toast on click ----
  document.querySelectorAll('.tip-card').forEach(card => {
    card.addEventListener('click', () => {
      const t = card.getAttribute('data-tip') || (card.querySelector('h3') ? card.querySelector('h3').innerText : '');
      if (t) showToast(t, 1600);
    });
  });

  // ---- Checklist & impact calculation ----
  const checks = Array.from(document.querySelectorAll('.act-check'));
  const impactTotal = document.getElementById('impactTotal');
  const habitSlider = document.getElementById('habitSlider');
  const applyTips = document.getElementById('applyTips');

  function recomputeImpact() {
    let sum = 0;
    checks.forEach(ch => {
      if (ch.checked) sum += parseFloat(ch.getAttribute('data-impact') || 0);
    });
    const intensity = habitSlider ? parseInt(habitSlider.value, 10) : 3;
    const scaled = sum * (intensity / 3);
    if (impactTotal) impactTotal.textContent = scaled.toFixed(2) + ' kg';
    return scaled;
  }
  checks.forEach(c => c.addEventListener('change', recomputeImpact));
  if (habitSlider) habitSlider.addEventListener('input', recomputeImpact);

  if (applyTips) {
    applyTips.addEventListener('click', () => {
      const scaled = recomputeImpact();
      if (!confirm(`Add estimated ${scaled.toFixed(2)} kg CO₂ reduction to your tracker as a single entry?`)) return;
      // add negative entry to tracker logs in localStorage
      const logs = JSON.parse(localStorage.getItem('carbonLogs') || '[]');
      logs.unshift({
        date: new Date().toLocaleString(),
        electricity: 0,
        travel: 0,
        waste: 0,
        food: 0,
        total: (0 - scaled).toFixed(2),
        note: 'Weekly habits saved'
      });
      localStorage.setItem('carbonLogs', JSON.stringify(logs));
      showToast('Applied to tracker!');
    });
  }

  // initial compute
  recomputeImpact();

  // ---- Accordion (about page) ----
  document.querySelectorAll('.accordion .accordion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      const panel = btn.nextElementSibling;
      if (!panel) return;
      if (panel.style.display === 'block') panel.style.display = 'none';
      else panel.style.display = 'block';
    });
  });

  // ---- Gallery lightbox ----
  document.querySelectorAll('.gallery-item').forEach(img => {
    img.addEventListener('click', () => {
      const overlay = document.createElement('div');
      overlay.style.position = 'fixed';
      overlay.style.inset = '0';
      overlay.style.background = 'rgba(0,0,0,0.85)';
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.zIndex = '1200';

      const big = document.createElement('img');
      big.src = img.src;
      big.alt = img.alt || '';
      big.style.maxWidth = '92%';
      big.style.maxHeight = '92%';
      big.style.borderRadius = '12px';
      big.style.boxShadow = '0 30px 80px rgba(0,0,0,0.6)';

      overlay.appendChild(big);
      overlay.addEventListener('click', () => overlay.remove());
      document.body.appendChild(overlay);
    });
  });

  // ---- Animated counters (about page) ----
  document.querySelectorAll('.stat-num').forEach(el => {
    const target = parseInt(el.getAttribute('data-target') || '0', 10);
    if (!target) return;
    let started = false;
    function animateIfVisible() {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && !started) {
        started = true;
        let i = 0;
        const step = Math.max(1, Math.floor(target / 60));
        const iv = setInterval(() => {
          i += step;
          if (i >= target) {
            el.textContent = target;
            el.setAttribute('data-animated', 'true');
            clearInterval(iv);
          } else {
            el.textContent = i;
          }
        }, 16);
      }
    }
    animateIfVisible();
    window.addEventListener('scroll', animateIfVisible);
  });

  // ---- Quick Stats module (About page) ----
  (function setupQuickStats() {
    // select stat elements
    const statEls = Array.from(document.querySelectorAll('.stat-num'));
    if (statEls.length < 3) return; // need three stat elements

    const [kgEl1, actionsEl, treesEl] = statEls;

    // storage keys
    const LOGS_KEY = 'carbonLogs';
    const TIPS_KEY = 'userTips';
    const TREES_KEY = 'treesPlanted';

    const getLogs = () => JSON.parse(localStorage.getItem(LOGS_KEY) || '[]');
    const getTips = () => JSON.parse(localStorage.getItem(TIPS_KEY) || '[]');
    const getTrees = () => parseInt(localStorage.getItem(TREES_KEY) || '0', 10) || 0;

    function computeReducedCO2() {
      const logs = getLogs();
      const negs = logs.map(l => Number(l.total)).filter(v => v < 0);
      const totalReduced = negs.reduce((s, v) => s + Math.abs(v), 0);
      return totalReduced;
    }

    function computeCommunityActions() {
      const tips = getTips();
      return Array.isArray(tips) ? tips.length : 0;
    }

    function animateNumber(el, target) {
      const start = parseInt(String(el.textContent).replace(/,/g, ''), 10) || 0;
      const end = Math.round(target);
      const duration = 700;
      const stepTime = 16;
      const steps = Math.max(6, Math.floor(duration / stepTime));
      let current = start;
      const delta = (end - start) / steps;
      let i = 0;
      const iv = setInterval(() => {
        i++;
        current = Math.round(start + delta * i);
        el.textContent = current.toLocaleString();
        if (i >= steps) {
          el.textContent = end.toLocaleString();
          clearInterval(iv);
        }
      }, stepTime);
    }

    function updateQuickStatsUI() {
      const reduced = computeReducedCO2();
      const actions = computeCommunityActions();
      const trees = getTrees();
      animateNumber(kgEl1, reduced);
      animateNumber(actionsEl, actions);
      animateNumber(treesEl, trees);
    }

    // wire demo buttons if present
    const addActionBtn = document.getElementById('addActionBtn');
    const plantTreeBtn = document.getElementById('plantTreeBtn');
    const resetStatsBtn = document.getElementById('resetStatsBtn');

    if (addActionBtn) {
      addActionBtn.addEventListener('click', () => {
        const tips = getTips();
        tips.unshift({ text: 'Community demo action', date: new Date().toISOString() });
        localStorage.setItem(TIPS_KEY, JSON.stringify(tips));
        showToast('Community action added');
        updateQuickStatsUI();
      });
    }

    if (plantTreeBtn) {
      plantTreeBtn.addEventListener('click', () => {
        const current = getTrees();
        const updated = current + 1;
        localStorage.setItem(TREES_KEY, String(updated));
        showToast('Thanks — tree planted (demo)');
        updateQuickStatsUI();
      });
    }

    if (resetStatsBtn) {
      resetStatsBtn.addEventListener('click', () => {
        if (!confirm('Reset demo stats (clear saved tips, trees, and reductions)?')) return;
        localStorage.removeItem(TREES_KEY);
        localStorage.removeItem(TIPS_KEY);
        const logs = getLogs().filter(l => Number(l.total) >= 0);
        localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
        showToast('Demo stats reset');
        updateQuickStatsUI();
      });
    }

    // initial update and periodic refresh (catches changes from tracker page)
    updateQuickStatsUI();
    setInterval(updateQuickStatsUI, 1200);
  })(); // end quick stats

}); // end DOMContentLoaded
