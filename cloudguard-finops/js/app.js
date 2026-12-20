/* ==========================================================================
   CLOUDGUARD FINOPS ENTERPRISE — Central SOC Application Orchestrator
   All AWS SDK remediation actions are strictly simulated for live demo safety.
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  const state = {
    projectedSpend: 1480,
    budgetCap: 1000,
    lossPrevented: 1200,
    dailySeries: [],
    labels: [],
    incidents: [],
    iamNeutralized: false,
    ec2Neutralized: false,
    attackActive: false,
    attackCount: 0,
    busyIam: false,
    busyEc2: false,
  };

  let clockTimer = null;
  let latencyTimer = null;

  function formatUsd(val) {
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function animateNumber(el, from, to, duration = 550) {
    if (!el) return;
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (to - from) * eased;
      el.textContent = formatUsd(current);
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.textContent = formatUsd(to);
      }
    }
    requestAnimationFrame(frame);
  }

  function showToast(message, type = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;

    const styles = {
      info: 'border-[#00f3ff]/60 bg-[#050811]/95 text-[#00f3ff]',
      success: 'border-[#00ff9d]/70 bg-[#050811]/95 text-[#00ff9d]',
      danger: 'border-[#ff0055]/80 bg-[#050811]/95 text-[#ff4d88]',
      warning: 'border-[#ffe600]/70 bg-[#050811]/95 text-[#ffe600]',
    };

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border backdrop-blur-md shadow-2xl text-xs font-mono-code transition-all duration-300 ${styles[type] || styles.info}`;
    toast.style.transform = 'translateX(24px)';
    toast.style.opacity = '0';

    const dot = document.createElement('span');
    dot.className = 'w-2 h-2 rounded-full bg-current shrink-0';
    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(dot);
    toast.appendChild(text);
    stack.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(0)';
      toast.style.opacity = '1';
    });

    setTimeout(() => {
      toast.style.transform = 'translateX(24px)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3600);
  }

  window.CloudGuard.Toast = showToast;

  function getOpenThreatCount() {
    return state.incidents.filter((i) => i.status === 'Open').length;
  }

  function updateKpis(prevSpend, prevLoss) {
    const spendEl = document.getElementById('kpi-spend-value');
    const budgetBar = document.getElementById('kpi-spend-bar');
    const pctEl = document.getElementById('kpi-spend-pct');
    const statusEl = document.getElementById('kpi-spend-status');
    const threatsEl = document.getElementById('kpi-threats-value');
    const threatsSub = document.getElementById('kpi-threats-sub');
    const threatsCard = document.getElementById('card-threats');
    const threatsDot = document.getElementById('kpi-threats-dot');
    const lossEl = document.getElementById('kpi-loss-value');
    const chartDelta = document.getElementById('chart-delta-badge');

    if (prevSpend !== undefined && prevSpend !== state.projectedSpend) {
      animateNumber(spendEl, prevSpend, state.projectedSpend);
    } else if (spendEl) {
      spendEl.textContent = formatUsd(state.projectedSpend);
    }

    if (prevLoss !== undefined && prevLoss !== state.lossPrevented) {
      animateNumber(lossEl, prevLoss, state.lossPrevented);
    } else if (lossEl) {
      lossEl.textContent = formatUsd(state.lossPrevented);
    }

    const pct = Math.round((state.projectedSpend / state.budgetCap) * 100);
    if (budgetBar) {
      budgetBar.style.width = Math.min(100, pct) + '%';
      budgetBar.classList.remove('warning', 'critical');
      if (pct > 100) {
        budgetBar.classList.add('critical');
      } else if (pct >= 75) {
        budgetBar.classList.add('warning');
      }
    }

    if (pctEl) {
      pctEl.textContent = `${pct}% OF CAP`;
      pctEl.className =
        pct > 100
          ? 'text-[11px] font-mono-code font-bold text-[#ff4d88]'
          : pct >= 75
          ? 'text-[11px] font-mono-code font-bold text-[#ffe600]'
          : 'text-[11px] font-mono-code font-bold text-[#00ff9d]';
    }

    if (statusEl) {
      if (state.projectedSpend > state.budgetCap) {
        const diff = state.projectedSpend - state.budgetCap;
        statusEl.textContent = `+${formatUsd(diff)} OVER BUDGET`;
        statusEl.className = 'text-[11px] font-mono-code text-[#ff4d88]';
      } else {
        const left = state.budgetCap - state.projectedSpend;
        statusEl.textContent = `${formatUsd(left)} headroom left`;
        statusEl.className = 'text-[11px] font-mono-code text-[#00ff9d]';
      }
    }

    const openCount = getOpenThreatCount();
    if (threatsEl) {
      threatsEl.textContent = String(openCount);
      threatsEl.className =
        openCount > 0
          ? 'text-3xl font-display font-bold glow-red mt-1'
          : 'text-3xl font-display font-bold glow-green mt-1';
    }
    if (threatsSub) {
      threatsSub.textContent =
        openCount > 0
          ? `${state.incidents.filter((i) => i.status === 'Open' && i.severity === 'Critical').length} Critical • Active Watch`
          : 'All critical vectors neutralized';
    }
    if (threatsCard) {
      threatsCard.classList.toggle('glass-panel-red', openCount > 0);
      threatsCard.classList.toggle('glass-panel-green', openCount === 0);
    }
    if (threatsDot) {
      threatsDot.className =
        openCount > 0
          ? 'pulse-dot pulse-dot-red'
          : 'pulse-dot pulse-dot-green';
    }

    if (chartDelta) {
      if (state.attackActive) {
        chartDelta.textContent = 'LIVE SPIKE +$4,500 DETECTED';
        chartDelta.className =
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold bg-[#ff0055]/20 text-[#ff4d88] border border-[#ff0055]/70 animate-pulse';
      } else if (state.iamNeutralized && state.ec2Neutralized) {
        chartDelta.textContent = 'VELOCITY STABILIZED';
        chartDelta.className =
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold bg-[#00ff9d]/15 text-[#00ff9d] border border-[#00ff9d]/50';
      } else {
        chartDelta.textContent = 'ANOMALY WATCH • 7-DAY FEED';
        chartDelta.className =
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-code font-bold bg-[#00f3ff]/12 text-[#00f3ff] border border-[#00f3ff]/40';
      }
    }

    // Body vignette pulse for dramatic live demo effect during bill attack
    document.body.classList.toggle('attack-mode', state.attackActive);
  }

  function updateKillSwitchUI() {
    const box = document.getElementById('killswitch-box');
    const btnIam = document.getElementById('btn-kill-iam');
    const btnEc2 = document.getElementById('btn-kill-ec2');
    const badge = document.getElementById('killswitch-status-badge');

    if (box) {
      const shouldPulse =
        state.attackActive && (!state.iamNeutralized || !state.ec2Neutralized);
      box.classList.toggle('killswitch-highlight', shouldPulse);
    }

    if (badge) {
      if (state.iamNeutralized && state.ec2Neutralized) {
        badge.textContent = 'CONTAINED';
        badge.className =
          'text-[10px] font-mono-code font-bold px-2 py-0.5 rounded bg-[#00ff9d]/15 text-[#00ff9d] border border-[#00ff9d]/50';
      } else if (state.attackActive) {
        badge.textContent = 'ACTION REQUIRED';
        badge.className =
          'text-[10px] font-mono-code font-bold px-2 py-0.5 rounded bg-[#ff0055]/25 text-[#ff4d88] border border-[#ff0055]/75 animate-pulse';
      } else {
        badge.textContent = 'ARMED • READY';
        badge.className =
          'text-[10px] font-mono-code font-bold px-2 py-0.5 rounded bg-[#ffe600]/15 text-[#ffe600] border border-[#ffe600]/55';
      }
    }

    if (btnIam) {
      if (state.busyIam) {
        btnIam.disabled = true;
        btnIam.innerHTML =
          '<span class="flex items-center justify-between gap-2 w-full"><span class="font-mono-code text-xs font-bold">EXECUTING UpdateAccessKey...</span><i data-lucide="loader-2" class="w-4 h-4 animate-spin shrink-0"></i></span>';
      } else if (state.iamNeutralized) {
        btnIam.disabled = true;
        btnIam.innerHTML =
          '<div class="flex items-center justify-between gap-2 w-full"><div class="text-left"><div class="font-display text-[11px] font-bold tracking-wider">IAM KEY DEACTIVATED</div><div class="font-mono-code text-[10px] opacity-80">AKIAIOSFOD... • Status: Inactive</div></div><i data-lucide="shield-check" class="w-5 h-5 shrink-0"></i></div>';
      } else {
        btnIam.disabled = false;
        btnIam.innerHTML =
          '<div class="flex items-center justify-between gap-2 w-full"><div class="text-left"><div class="font-display text-[11px] font-bold tracking-wider text-white">DEACTIVATE IAM KEY (AKIAIOSFOD...)</div><div class="font-mono-code text-[10px] text-rose-200/80">Simulated AWS SDK • iam:UpdateAccessKey</div></div><i data-lucide="key-round" class="w-5 h-5 text-[#ff4d88] shrink-0"></i></div>';
      }
    }

    if (btnEc2) {
      if (state.busyEc2) {
        btnEc2.disabled = true;
        btnEc2.innerHTML =
          '<span class="flex items-center justify-between gap-2 w-full"><span class="font-mono-code text-xs font-bold">EXECUTING StopInstances...</span><i data-lucide="loader-2" class="w-4 h-4 animate-spin shrink-0"></i></span>';
      } else if (state.ec2Neutralized) {
        btnEc2.disabled = true;
        btnEc2.innerHTML =
          '<div class="flex items-center justify-between gap-2 w-full"><div class="text-left"><div class="font-display text-[11px] font-bold tracking-wider">RUNAWAY EC2 TERMINATED</div><div class="font-mono-code text-[10px] opacity-80">i-0a1b2c3d... • State: Stopped</div></div><i data-lucide="check-circle-2" class="w-5 h-5 shrink-0"></i></div>';
      } else {
        btnEc2.disabled = false;
        btnEc2.innerHTML =
          '<div class="flex items-center justify-between gap-2 w-full"><div class="text-left"><div class="font-display text-[11px] font-bold tracking-wider text-white">TERMINATE RUNAWAY EC2 (i-0a1b2c3d...)</div><div class="font-mono-code text-[10px] text-rose-200/80">Simulated AWS SDK • ec2:StopInstances</div></div><i data-lucide="power-off" class="w-5 h-5 text-[#ff4d88] shrink-0"></i></div>';
      }
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function renderAuditTable() {
    const tbody = document.getElementById('audit-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    state.incidents.forEach((inc) => {
      const tr = document.createElement('tr');
      tr.className = `border-b border-slate-800/80 hover:bg-[#00f3ff]/[0.04] transition-colors ${inc.isNew ? 'row-flash-red' : ''}`;
      if (inc.isNew) {
        setTimeout(() => {
          inc.isNew = false;
        }, 1600);
      }

      // Severity
      const tdSev = document.createElement('td');
      tdSev.className = 'py-3 px-4 whitespace-nowrap';
      const sevStyles = {
        Critical: 'bg-[#ff0055]/18 text-[#ff4d88] border-[#ff0055]/60',
        High: 'bg-[#ffe600]/14 text-[#ffe600] border-[#ffe600]/55',
        Medium: 'bg-[#00f3ff]/14 text-[#00f3ff] border-[#00f3ff]/50',
      };
      tdSev.innerHTML = `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold uppercase border ${sevStyles[inc.severity] || sevStyles.Medium}">${inc.severity}</span>`;

      // Incident Title
      const tdTitle = document.createElement('td');
      tdTitle.className = 'py-3 px-4';
      const titleDiv = document.createElement('div');
      titleDiv.className = 'text-xs font-semibold text-slate-100';
      titleDiv.textContent = inc.title;
      const metaDiv = document.createElement('div');
      metaDiv.className = 'text-[10px] font-mono-code text-slate-400 mt-0.5';
      metaDiv.textContent = `${inc.id} • ${inc.timestamp}`;
      tdTitle.appendChild(titleDiv);
      tdTitle.appendChild(metaDiv);

      // Resource ID
      const tdRes = document.createElement('td');
      tdRes.className = 'py-3 px-4 whitespace-nowrap';
      const resCode = document.createElement('code');
      resCode.className =
        'px-2 py-1 rounded bg-slate-900/90 border border-slate-700/70 text-[11px] font-mono-code text-[#00f3ff]';
      resCode.textContent = inc.resourceId;
      tdRes.appendChild(resCode);

      // Status
      const tdStatus = document.createElement('td');
      tdStatus.className = 'py-3 px-4 whitespace-nowrap';
      const isOpen = inc.status === 'Open';
      tdStatus.innerHTML = isOpen
        ? '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-[#ff0055]/15 text-[#ff4d88] border border-[#ff0055]/50"><span class="w-1.5 h-1.5 rounded-full bg-[#ff0055] animate-ping"></span>Open</span>'
        : '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-[#00ff9d]/14 text-[#00ff9d] border border-[#00ff9d]/50"><span class="w-1.5 h-1.5 rounded-full bg-[#00ff9d]"></span>Auto-Remediated</span>';

      // AI Diagnostics Action Trigger
      const tdAction = document.createElement('td');
      tdAction.className = 'py-3 px-4 whitespace-nowrap text-right';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'btn-claude inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono-code font-bold text-[#e9d5ff] cursor-pointer';
      btn.innerHTML =
        '<i data-lucide="sparkles" class="w-3.5 h-3.5 text-[#00f3ff]"></i><span>Claude Report</span>';
      btn.addEventListener('click', () => {
        window.CloudGuard.Modal.open(inc, {
          onRemediate: (target) => {
            if (target === 'iam') executeIamKillSwitch();
            if (target === 'ec2') executeEc2KillSwitch();
          },
        });
      });
      tdAction.appendChild(btn);

      tr.appendChild(tdSev);
      tr.appendChild(tdTitle);
      tr.appendChild(tdRes);
      tr.appendChild(tdStatus);
      tr.appendChild(tdAction);
      tbody.appendChild(tr);
    });

    const countEl = document.getElementById('audit-count-badge');
    if (countEl) {
      countEl.textContent = `${state.incidents.length} INCIDENTS`;
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function executeIamKillSwitch() {
    if (state.iamNeutralized || state.busyIam) return;
    state.busyIam = true;
    updateKillSwitchUI();

    window.CloudGuard.Logs.push('CLOUDTRAIL', {
      sdkClient: 'AWS.IAM (SIMULATED)',
      eventName: 'UpdateAccessKey',
      requestParameters: {
        userName: 'finops-inference-bot',
        accessKeyId: 'AKIAIOSFOD...MASKED',
        status: 'Inactive',
      },
      awsRegion: 'us-east-1',
    });

    setTimeout(() => {
      const prevSpend = state.projectedSpend;
      const prevLoss = state.lossPrevented;
      const savings = state.attackActive ? 2950 : 1850;

      state.busyIam = false;
      state.iamNeutralized = true;
      state.lossPrevented += savings;
      state.projectedSpend = Math.max(420, state.projectedSpend - (state.attackActive ? 2100 : 490));
      state.dailySeries[state.dailySeries.length - 1] = state.projectedSpend;

      // Update open IAM incidents
      state.incidents.forEach((inc) => {
        if (inc.status === 'Open' && inc.nodeTarget === 'iam') {
          inc.status = 'Auto-Remediated';
        }
      });

      if (state.iamNeutralized && state.ec2Neutralized) {
        state.attackActive = false;
        window.CloudGuard.Audio.playAllClear();
      } else {
        window.CloudGuard.Audio.playKillSwitch();
      }

      window.CloudGuard.Logs.push('REMEDIATED', {
        action: 'IAM_ACCESS_KEY_DEACTIVATED',
        sdkApi: 'iam:UpdateAccessKey (SIMULATED)',
        resource: 'AKIAIOSFOD...MASKED',
        httpStatus: 200,
        lossPreventedUSD: savings,
      });

      window.CloudGuard.Topology.render(state);
      window.CloudGuard.TelemetryChart.update(state.dailySeries, state.attackActive);
      updateKpis(prevSpend, prevLoss);
      updateKillSwitchUI();
      renderAuditTable();

      showToast(`IAM Key AKIAIOSFOD... deactivated (Simulated). Saved ${formatUsd(savings)}!`, 'success');
    }, 650);
  }

  function executeEc2KillSwitch() {
    if (state.ec2Neutralized || state.busyEc2) return;
    state.busyEc2 = true;
    updateKillSwitchUI();

    window.CloudGuard.Logs.push('CLOUDTRAIL', {
      sdkClient: 'AWS.EC2 (SIMULATED)',
      eventName: 'StopInstances',
      requestParameters: {
        instanceIds: ['i-0a1b2c3d...'],
        force: true,
      },
      awsRegion: 'us-east-1',
    });

    setTimeout(() => {
      const prevSpend = state.projectedSpend;
      const prevLoss = state.lossPrevented;
      const savings = state.attackActive ? 3150 : 2100;

      state.busyEc2 = false;
      state.ec2Neutralized = true;
      state.lossPrevented += savings;
      state.projectedSpend = Math.max(380, state.projectedSpend - (state.attackActive ? 2250 : 520));
      state.dailySeries[state.dailySeries.length - 1] = state.projectedSpend;

      // Update open EC2 incidents
      state.incidents.forEach((inc) => {
        if (inc.status === 'Open' && inc.nodeTarget === 'ec2') {
          inc.status = 'Auto-Remediated';
        }
      });

      if (state.iamNeutralized && state.ec2Neutralized) {
        state.attackActive = false;
        window.CloudGuard.Audio.playAllClear();
      } else {
        window.CloudGuard.Audio.playKillSwitch();
      }

      window.CloudGuard.Logs.push('REMEDIATED', {
        action: 'RUNAWAY_EC2_STOPPED',
        sdkApi: 'ec2:StopInstances (SIMULATED)',
        instanceId: 'i-0a1b2c3d...',
        previousState: 'running',
        currentState: 'stopped',
        lossPreventedUSD: savings,
      });

      window.CloudGuard.Topology.render(state);
      window.CloudGuard.TelemetryChart.update(state.dailySeries, state.attackActive);
      updateKpis(prevSpend, prevLoss);
      updateKillSwitchUI();
      renderAuditTable();

      showToast(`EC2 cluster i-0a1b2c3d... stopped (Simulated). Saved ${formatUsd(savings)}!`, 'success');
    }, 700);
  }

  function simulateBillAttack() {
    const prevSpend = state.projectedSpend;
    const prevLoss = state.lossPrevented;
    const spike = 4500;

    state.attackCount += 1;
    state.attackActive = true;
    state.projectedSpend += spike;
    state.dailySeries[state.dailySeries.length - 1] = state.projectedSpend;

    // Re-arm compromised topology nodes so judges can trigger kill-switches live
    state.iamNeutralized = false;
    state.ec2Neutralized = false;

    const incidentId = `INC-${9405 + state.attackCount}`;
    const newIncident = {
      id: incidentId,
      severity: 'Critical',
      title: `Bill-Attack Spike (+$4,500) — Recursive Token & GPU Flood #${state.attackCount}`,
      resourceId: 'AKIAIOSFOD...',
      status: 'Open',
      nodeTarget: 'iam',
      timestamp: 'Just now',
      savingsValue: 4500,
      isNew: true,
      report: JSON.parse(JSON.stringify(window.CloudGuard.Data.SIMULATED_ATTACK_REPORT)),
    };
    state.incidents.unshift(newIncident);

    window.CloudGuard.Audio.playAttackAlarm();

    window.CloudGuard.Logs.push('CRITICAL_SPIKE', {
      event: 'SIMULATED_BILL_ATTACK_TRIGGERED',
      incidentId,
      spendJumpUSD: spike,
      newProjectedSpendUSD: state.projectedSpend,
      budgetCapUSD: state.budgetCap,
      vector: 'IAM_KEY_COMPROMISE -> P4D_GPU_FANOUT -> BEDROCK_LOOP',
      actionRequired: 'ENGAGE_EMERGENCY_KILL_SWITCH',
    });
    window.CloudGuard.Logs.push('GUARD_DUTY', {
      findingType: 'CryptoCurrency:EC2/BitcoinTool.B!DNS',
      severity: 9.8,
      resourceId: 'i-0a1b2c3d...',
      remoteHost: '198.51.100.42',
    });

    window.CloudGuard.TelemetryChart.update(state.dailySeries, true);
    window.CloudGuard.Topology.render(state);
    updateKpis(prevSpend, prevLoss);
    updateKillSwitchUI();
    renderAuditTable();

    showToast(`BILL ATTACK DETECTED: +$4,500 spike! Engage Emergency Kill-Switch.`, 'danger');

    // Smoothly emphasize kill-switch panel
    const ksBox = document.getElementById('killswitch-box');
    if (ksBox && window.innerWidth < 1024) {
      ksBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function resetDemo() {
    const data = window.CloudGuard.Data;
    const prevSpend = state.projectedSpend;
    const prevLoss = state.lossPrevented;

    state.projectedSpend = data.INITIAL_SPEND;
    state.budgetCap = data.BUDGET_CAP;
    state.lossPrevented = data.INITIAL_LOSS_PREVENTED;
    state.dailySeries = data.INITIAL_SERIES.slice();
    state.incidents = data.createInitialIncidents();
    state.iamNeutralized = false;
    state.ec2Neutralized = false;
    state.attackActive = false;
    state.busyIam = false;
    state.busyEc2 = false;

    window.CloudGuard.Audio.playClick();
    window.CloudGuard.TelemetryChart.update(state.dailySeries, false);
    window.CloudGuard.Topology.render(state);
    updateKpis(prevSpend, prevLoss);
    updateKillSwitchUI();
    renderAuditTable();
    window.CloudGuard.Logs.clear();
    window.CloudGuard.Logs.push('CLOUDTRAIL', {
      event: 'DEMO_ENVIRONMENT_RESET',
      projectedSpendUSD: state.projectedSpend,
      status: 'READY_FOR_PRESENTATION',
    });

    showToast('SOC Demo telemetry reset to initial baseline.', 'info');
  }

  function startLiveClockAndLatency() {
    const clockEl = document.getElementById('soc-live-clock');
    const latencyEl = document.getElementById('bedrock-latency');

    function updateClock() {
      if (clockEl) {
        clockEl.textContent = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
      }
    }
    updateClock();
    clockTimer = setInterval(updateClock, 1000);

    latencyTimer = setInterval(() => {
      if (latencyEl) {
        const ms = 285 + Math.floor(Math.random() * 140);
        latencyEl.textContent = `${ms}ms`;
      }
    }, 3200);
  }

  function bindControls() {
    const attackBtn = document.getElementById('btn-simulate-attack');
    const iamBtn = document.getElementById('btn-kill-iam');
    const ec2Btn = document.getElementById('btn-kill-ec2');
    const soundBtn = document.getElementById('btn-toggle-sound');
    const resetBtn = document.getElementById('btn-reset-demo');
    const pauseLogBtn = document.getElementById('btn-log-pause');
    const clearLogBtn = document.getElementById('btn-log-clear');

    if (attackBtn) attackBtn.addEventListener('click', simulateBillAttack);
    if (iamBtn) iamBtn.addEventListener('click', executeIamKillSwitch);
    if (ec2Btn) ec2Btn.addEventListener('click', executeEc2KillSwitch);
    if (resetBtn) resetBtn.addEventListener('click', resetDemo);

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        const isOn = window.CloudGuard.Audio.toggle();
        soundBtn.innerHTML = isOn
          ? '<i data-lucide="volume-2" class="w-3.5 h-3.5 text-[#00f3ff]"></i><span class="hidden sm:inline">SFX ON</span>'
          : '<i data-lucide="volume-x" class="w-3.5 h-3.5 text-slate-400"></i><span class="hidden sm:inline">MUTED</span>';
        if (window.lucide) window.lucide.createIcons();
      });
    }

    if (pauseLogBtn) {
      pauseLogBtn.addEventListener('click', () => {
        const isPaused = window.CloudGuard.Logs.togglePause();
        const streamDot = document.getElementById('log-live-dot');
        pauseLogBtn.innerHTML = isPaused
          ? '<i data-lucide="play" class="w-3 h-3"></i><span>Resume</span>'
          : '<i data-lucide="pause" class="w-3 h-3"></i><span>Pause</span>';
        if (streamDot) {
          streamDot.className = isPaused
            ? 'w-2 h-2 rounded-full bg-slate-500'
            : 'pulse-dot pulse-dot-green';
        }
        if (window.lucide) window.lucide.createIcons();
      });
    }

    if (clearLogBtn) {
      clearLogBtn.addEventListener('click', () => {
        window.CloudGuard.Audio.playClick();
        window.CloudGuard.Logs.clear();
      });
    }

    // Log filter pills
    const filterButtons = document.querySelectorAll('[data-log-filter]');
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        window.CloudGuard.Audio.playClick();
        const target = btn.getAttribute('data-log-filter');
        filterButtons.forEach((b) => {
          b.classList.remove('bg-[#00f3ff]/20', 'text-[#00f3ff]', 'border-[#00f3ff]/60');
          b.classList.add('bg-slate-900/60', 'text-slate-400', 'border-slate-700/70');
        });
        btn.classList.remove('bg-slate-900/60', 'text-slate-400', 'border-slate-700/70');
        btn.classList.add('bg-[#00f3ff]/20', 'text-[#00f3ff]', 'border-[#00f3ff]/60');
        window.CloudGuard.Logs.setFilter(target);
      });
    });

    // Click topology nodes to inspect related incident report quickly
    const iamNode = document.getElementById('topo-node-iam');
    const ec2Node = document.getElementById('topo-node-ec2');
    const bedrockNode = document.getElementById('topo-node-bedrock');

    if (iamNode) {
      iamNode.addEventListener('click', () => {
        const inc = state.incidents.find((i) => i.nodeTarget === 'iam');
        if (inc) {
          window.CloudGuard.Modal.open(inc, {
            onRemediate: (t) => (t === 'iam' ? executeIamKillSwitch() : executeEc2KillSwitch()),
          });
        }
      });
    }
    if (ec2Node) {
      ec2Node.addEventListener('click', () => {
        const inc = state.incidents.find((i) => i.nodeTarget === 'ec2');
        if (inc) {
          window.CloudGuard.Modal.open(inc, {
            onRemediate: (t) => (t === 'iam' ? executeIamKillSwitch() : executeEc2KillSwitch()),
          });
        }
      });
    }
    if (bedrockNode) {
      bedrockNode.addEventListener('click', () => {
        const inc = state.incidents.find((i) => i.resourceId === 'bedrock-gw-01');
        if (inc) {
          window.CloudGuard.Modal.open(inc, {});
        }
      });
    }
  }

  function init() {
    const data = window.CloudGuard.Data;
    state.labels = data.getLast7DaysLabels();
    state.dailySeries = data.INITIAL_SERIES.slice();
    state.incidents = data.createInitialIncidents();
    state.projectedSpend = data.INITIAL_SPEND;
    state.budgetCap = data.BUDGET_CAP;
    state.lossPrevented = data.INITIAL_LOSS_PREVENTED;

    window.CloudGuard.TelemetryChart.init(
      'cost-telemetry-chart',
      state.labels,
      state.dailySeries,
      state.budgetCap
    );
    window.CloudGuard.Topology.render(state);
    window.CloudGuard.Logs.init(
      'cloudtrail-log-stream',
      () => state.iamNeutralized && state.ec2Neutralized
    );
    window.CloudGuard.Modal.bindGlobalEvents();

    updateKpis();
    updateKillSwitchUI();
    renderAuditTable();
    bindControls();
    startLiveClockAndLatency();

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
