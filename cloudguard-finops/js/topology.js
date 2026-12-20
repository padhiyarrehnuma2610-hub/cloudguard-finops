/* ==========================================================================
   CLOUDGUARD FINOPS — Interactive Infrastructure Topology Map
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  function applyNodeVisual(el, pillEl, statusText) {
    if (!el || !pillEl) return;
    const normalized = statusText.toLowerCase();

    el.classList.remove(
      'status-compromised',
      'status-runaway',
      'status-monitoring',
      'status-neutralized',
      'status-protected'
    );
    el.classList.add(`status-${normalized}`);

    pillEl.className = `inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono-code font-bold tracking-wider uppercase pill-${normalized}`;
    const dotClass =
      normalized === 'compromised'
        ? 'pulse-dot-red'
        : normalized === 'runaway'
        ? 'pulse-dot-amber'
        : normalized === 'monitoring'
        ? 'pulse-dot-cyan'
        : 'pulse-dot-green';
    pillEl.innerHTML = `<span class="pulse-dot ${dotClass}" style="width:6px;height:6px;"></span>${statusText}`;
  }

  window.CloudGuard.Topology = {
    render(state) {
      const iamNode = document.getElementById('topo-node-iam');
      const iamPill = document.getElementById('topo-pill-iam');
      const ec2Node = document.getElementById('topo-node-ec2');
      const ec2Pill = document.getElementById('topo-pill-ec2');
      const bedrockNode = document.getElementById('topo-node-bedrock');
      const bedrockPill = document.getElementById('topo-pill-bedrock');

      const iamStatus = state.iamNeutralized ? 'NEUTRALIZED' : 'COMPROMISED';
      const ec2Status = state.ec2Neutralized ? 'NEUTRALIZED' : 'RUNAWAY';
      const bedrockStatus =
        state.iamNeutralized && state.ec2Neutralized ? 'PROTECTED' : 'MONITORING';

      applyNodeVisual(iamNode, iamPill, iamStatus);
      applyNodeVisual(ec2Node, ec2Pill, ec2Status);
      applyNodeVisual(bedrockNode, bedrockPill, bedrockStatus);

      // Update SVG connecting lines (desktop horizontal + mobile vertical)
      const link1 = document.getElementById('topo-link-iam-ec2');
      const link2 = document.getElementById('topo-link-ec2-bedrock');
      const cut1 = document.getElementById('topo-cut-iam-ec2');
      const cut2 = document.getElementById('topo-cut-ec2-bedrock');
      const link1Meta = document.getElementById('topo-link-meta-1');
      const link2Meta = document.getElementById('topo-link-meta-2');

      if (link1) {
        link1.className.baseVal = state.iamNeutralized
          ? 'topo-line-severed'
          : 'topo-line-active topo-line-danger';
      }
      if (cut1) {
        cut1.classList.toggle('hidden', !state.iamNeutralized);
      }
      if (link1Meta) {
        link1Meta.textContent = state.iamNeutralized ? 'LINK SEVERED' : 'IAM REPLAY';
        link1Meta.className = state.iamNeutralized
          ? 'text-[10px] font-mono-code font-bold text-[#00ff9d] tracking-wider'
          : 'text-[10px] font-mono-code font-bold text-[#ff4d88] tracking-wider';
      }

      if (link2) {
        link2.className.baseVal = state.ec2Neutralized
          ? 'topo-line-severed'
          : 'topo-line-active topo-line-amber';
      }
      if (cut2) {
        cut2.classList.toggle('hidden', !state.ec2Neutralized);
      }
      if (link2Meta) {
        link2Meta.textContent = state.ec2Neutralized ? 'LINK SEVERED' : 'TOKEN FLOOD';
        link2Meta.className = state.ec2Neutralized
          ? 'text-[10px] font-mono-code font-bold text-[#00ff9d] tracking-wider'
          : 'text-[10px] font-mono-code font-bold text-[#ffe600] tracking-wider';
      }

      // Mobile vertical connectors
      const mLink1 = document.getElementById('topo-mobile-link-1');
      const mLink2 = document.getElementById('topo-mobile-link-2');
      if (mLink1) {
        mLink1.textContent = state.iamNeutralized ? '✕ LINK SEVERED' : '▼ IAM REPLAY FLOW';
        mLink1.className = state.iamNeutralized
          ? 'md:hidden text-center text-[10px] font-mono-code font-bold text-[#00ff9d] py-1'
          : 'md:hidden text-center text-[10px] font-mono-code font-bold text-[#ff4d88] py-1 animate-pulse';
      }
      if (mLink2) {
        mLink2.textContent = state.ec2Neutralized ? '✕ LINK SEVERED' : '▼ TOKEN FLOOD FLOW';
        mLink2.className = state.ec2Neutralized
          ? 'md:hidden text-center text-[10px] font-mono-code font-bold text-[#00ff9d] py-1'
          : 'md:hidden text-center text-[10px] font-mono-code font-bold text-[#ffe600] py-1 animate-pulse';
      }

      // Update node telemetry subtitles
      const iamSub = document.getElementById('topo-sub-iam');
      const ec2Sub = document.getElementById('topo-sub-ec2');
      const bedrockSub = document.getElementById('topo-sub-bedrock');

      if (iamSub) {
        iamSub.textContent = state.iamNeutralized
          ? 'Status: Inactive (UpdateAccessKey)'
          : '14.8k InvokeModel / 9m';
      }
      if (ec2Sub) {
        ec2Sub.textContent = state.ec2Neutralized
          ? 'State: Stopped (StopInstances)'
          : 'p4d.24xlarge • GPU 99.6%';
      }
      if (bedrockSub) {
        bedrockSub.textContent =
          state.iamNeutralized && state.ec2Neutralized
            ? 'WAF Rate-Limit • Normal'
            : 'Claude 3.5 • Watch Mode';
      }

      // Toggle all-clear banner inside topology
      const allClearBanner = document.getElementById('all-clear-banner');
      if (allClearBanner) {
        allClearBanner.classList.toggle('hidden', !(state.iamNeutralized && state.ec2Neutralized));
      }
    },
  };
})();
