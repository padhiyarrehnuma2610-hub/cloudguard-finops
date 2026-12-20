/* ==========================================================================
   CLOUDGUARD FINOPS — Amazon Bedrock AI (Claude 3.5 Sonnet) Diagnostic Modal
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  let typingTimer = null;
  let currentIncident = null;

  function stopTyping() {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
  }

  function startTypewriter(el, text, onDone) {
    stopTyping();
    el.textContent = '';
    let idx = 0;

    function tick() {
      if (idx < text.length) {
        // Stream 2–3 chars at a time like Bedrock token streaming
        const chunk = Math.floor(Math.random() * 2) + 2;
        el.textContent += text.slice(idx, idx + chunk);
        idx += chunk;

        if (idx % 12 === 0 && window.CloudGuard.Audio) {
          window.CloudGuard.Audio.playTypeTick();
        }
        typingTimer = setTimeout(tick, 18);
      } else {
        if (typeof onDone === 'function') onDone();
      }
    }
    tick();
  }

  function copyTextFallback(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  window.CloudGuard.Modal = {
    open(incident, handlers) {
      const backdrop = document.getElementById('bedrock-modal');
      if (!backdrop || !incident) return;

      currentIncident = incident;
      const report = incident.report;

      document.getElementById('modal-inc-id').textContent = incident.id;
      document.getElementById('modal-inc-title').textContent = incident.title;
      document.getElementById('modal-inc-resource').textContent = incident.resourceId;
      document.getElementById('modal-confidence').textContent = report.confidence;
      document.getElementById('modal-burn-rate').textContent = report.burnRate;
      document.getElementById('modal-blast-radius').textContent = report.blastRadius;
      document.getElementById('modal-model-id').textContent = report.model;

      const cliBox = document.getElementById('modal-cli-code');
      cliBox.textContent = report.cliPatch;

      // Reset copy button label
      const copyBtn = document.getElementById('modal-copy-cli');
      copyBtn.innerHTML =
        '<i data-lucide="copy" class="w-3.5 h-3.5"></i><span>Copy CLI Patch</span>';
      copyBtn.classList.remove('border-[#00ff9d]', 'text-[#00ff9d]');

      // Populate remediation steps
      const stepsEl = document.getElementById('modal-steps-list');
      stepsEl.innerHTML = '';
      report.steps.forEach((stepText, idx) => {
        const li = document.createElement('li');
        li.className = 'flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed';
        li.innerHTML =
          `<span class="shrink-0 w-5 h-5 rounded-md bg-[#00f3ff]/15 border border-[#00f3ff]/40 text-[#00f3ff] font-mono-code text-[10px] font-bold flex items-center justify-center mt-0.5">${idx + 1}</span>` +
          `<span></span>`;
        li.querySelector('span:last-child').textContent = stepText;
        stepsEl.appendChild(li);
      });

      // Configure quick remediation button if incident targets a kill-switch node and is still Open
      const execBtn = document.getElementById('modal-exec-remediation');
      if (execBtn) {
        if (incident.status === 'Open' && incident.nodeTarget && handlers && handlers.onRemediate) {
          execBtn.classList.remove('hidden');
          execBtn.textContent =
            incident.nodeTarget === 'iam'
              ? 'EXECUTE SIMULATED IAM KILL-SWITCH'
              : 'EXECUTE SIMULATED EC2 STOP';
          execBtn.onclick = () => {
            handlers.onRemediate(incident.nodeTarget);
            this.close();
          };
        } else {
          execBtn.classList.add('hidden');
          execBtn.onclick = null;
        }
      }

      // Show streaming status pill
      const streamStatus = document.getElementById('modal-stream-status');
      const caret = document.getElementById('modal-caret');
      streamStatus.textContent = 'STREAMING TOKENS...';
      streamStatus.className = 'text-[10px] font-mono-code text-[#00f3ff] animate-pulse';
      caret.classList.remove('hidden');

      // Show modal
      backdrop.classList.remove('hidden');
      document.body.classList.add('overflow-hidden');

      if (window.lucide) {
        window.lucide.createIcons();
      }
      if (window.CloudGuard.Audio) {
        window.CloudGuard.Audio.playModalOpen();
      }

      // Begin typewriter streaming diagnosis
      const diagEl = document.getElementById('modal-diagnosis-text');
      startTypewriter(diagEl, report.diagnosis, () => {
        streamStatus.textContent = 'INFERENCE COMPLETE • 412ms';
        streamStatus.className = 'text-[10px] font-mono-code text-[#00ff9d]';
        caret.classList.add('hidden');
      });
    },

    close() {
      stopTyping();
      const backdrop = document.getElementById('bedrock-modal');
      if (backdrop) {
        backdrop.classList.add('hidden');
      }
      document.body.classList.remove('overflow-hidden');
      currentIncident = null;
    },

    async copyCliPatch() {
      if (!currentIncident) return;
      const patch = currentIncident.report.cliPatch;
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(patch);
          copied = true;
        } catch (_) {
          copied = copyTextFallback(patch);
        }
      } else {
        copied = copyTextFallback(patch);
      }

      const copyBtn = document.getElementById('modal-copy-cli');
      if (copyBtn && copied) {
        copyBtn.innerHTML =
          '<i data-lucide="check" class="w-3.5 h-3.5"></i><span>COPIED PATCH</span>';
        copyBtn.classList.add('border-[#00ff9d]', 'text-[#00ff9d]');
        if (window.lucide) window.lucide.createIcons();
        if (window.CloudGuard.Audio) window.CloudGuard.Audio.playCopy();
        if (window.CloudGuard.Toast) {
          window.CloudGuard.Toast('AWS CLI remediation patch copied to clipboard.', 'success');
        }
      }
    },

    bindGlobalEvents() {
      const backdrop = document.getElementById('bedrock-modal');
      const closeBtn = document.getElementById('modal-close-btn');
      const copyBtn = document.getElementById('modal-copy-cli');
      const dismissBtn = document.getElementById('modal-dismiss-btn');

      if (closeBtn) closeBtn.addEventListener('click', () => this.close());
      if (dismissBtn) dismissBtn.addEventListener('click', () => this.close());
      if (copyBtn) copyBtn.addEventListener('click', () => this.copyCliPatch());

      if (backdrop) {
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) this.close();
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop && !backdrop.classList.contains('hidden')) {
          this.close();
        }
      });
    },
  };
})();
