/* ==========================================================================
   CLOUDGUARD FINOPS — Live AWS CloudTrail & GuardDuty CLI Log Streamer
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  const MAX_LOGS = 90;
  let containerEl = null;
  let streamTimer = null;
  let paused = false;
  let activeFilter = 'ALL';
  let entries = [];
  let isHealthyProvider = () => false;

  const TAG_META = {
    CLOUDTRAIL: {
      label: '[CLOUDTRAIL]',
      className: 'text-[#00f3ff]',
    },
    GUARD_DUTY: {
      label: '[GUARD_DUTY]',
      className: 'text-[#ffe600]',
    },
    CRITICAL_SPIKE: {
      label: '[CRITICAL_SPIKE]',
      className: 'text-[#ff0055] font-bold',
    },
    REMEDIATED: {
      label: '[REMEDIATED]',
      className: 'text-[#00ff9d] font-bold',
    },
  };

  function formatUtcTime(date = new Date()) {
    return date.toISOString().split('T')[1].slice(0, 8) + ' UTC';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderEntryEl(entry) {
    const meta = TAG_META[entry.tag] || TAG_META.CLOUDTRAIL;
    const div = document.createElement('div');
    div.className = `log-entry tag-${entry.tag} px-3 py-1.5 text-[11px] leading-relaxed font-mono-code`;
    div.dataset.tag = entry.tag;

    const jsonText = escapeHtml(JSON.stringify(entry.payload));
    div.innerHTML =
      `<span class="text-slate-500 mr-2">${escapeHtml(entry.time)}</span>` +
      `<span class="${meta.className} mr-2">${meta.label}</span>` +
      `<span class="text-slate-200 break-all">${jsonText}</span>`;
    return div;
  }

  function matchesFilter(tag) {
    if (activeFilter === 'ALL') return true;
    return tag === activeFilter;
  }

  function rerenderAll() {
    if (!containerEl) return;
    containerEl.innerHTML = '';
    const frag = document.createDocumentFragment();
    entries.forEach((entry) => {
      if (matchesFilter(entry.tag)) {
        frag.appendChild(renderEntryEl(entry));
      }
    });
    containerEl.appendChild(frag);
    containerEl.scrollTop = containerEl.scrollHeight;
  }

  function pushRandomLog() {
    if (paused) return;
    const data = window.CloudGuard.Data;
    const pool = isHealthyProvider() ? data.HEALTHY_LOG_TEMPLATES : data.LOG_TEMPLATES;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    window.CloudGuard.Logs.push(tpl.tag, tpl.build());
  }

  window.CloudGuard.Logs = {
    init(containerId, healthCheckFn) {
      containerEl = document.getElementById(containerId);
      if (typeof healthCheckFn === 'function') {
        isHealthyProvider = healthCheckFn;
      }

      // Seed initial boot sequence logs
      entries = [];
      this.push('CLOUDTRAIL', {
        system: 'CLOUDGUARD_FINOPS_SOC_v2.4',
        region: 'us-east-1',
        accountId: '1234-5678-9012',
        mode: 'SIMULATION_SANDBOX',
        streamStatus: 'CONNECTED',
      });
      this.push('GUARD_DUTY', {
        detectorId: 'gd-us-east-1-9f8a7c',
        findingType: 'UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration',
        resource: 'AKIAIOSFOD...MASKED',
        severity: 9.2,
      });
      this.push('CRITICAL_SPIKE', {
        alert: 'ANOMALOUS_SPEND_VELOCITY',
        currentSpendUSD: 1480,
        budgetCapUSD: 1000,
        overBudgetPct: 48,
        source: 'bedrock-runtime.amazonaws.com',
      });

      this.start();
    },

    push(tag, payload) {
      const entry = {
        time: formatUtcTime(),
        tag,
        payload,
      };
      entries.push(entry);
      if (entries.length > MAX_LOGS) {
        entries.shift();
      }

      if (!containerEl) return;
      if (matchesFilter(tag)) {
        containerEl.appendChild(renderEntryEl(entry));
        while (containerEl.children.length > MAX_LOGS) {
          containerEl.removeChild(containerEl.firstChild);
        }
        containerEl.scrollTop = containerEl.scrollHeight;
      }
    },

    start() {
      this.stop();
      streamTimer = setInterval(pushRandomLog, 2600);
    },

    stop() {
      if (streamTimer) {
        clearInterval(streamTimer);
        streamTimer = null;
      }
    },

    togglePause() {
      paused = !paused;
      return paused;
    },

    isPaused() {
      return paused;
    },

    setFilter(filterTag) {
      activeFilter = filterTag;
      rerenderAll();
    },

    clear() {
      entries = [];
      if (containerEl) containerEl.innerHTML = '';
      this.push('CLOUDTRAIL', { event: 'LOG_BUFFER_CLEARED', status: 'STREAM_ACTIVE' });
    },
  };
})();
