# CloudGuard FinOps Enterprise — Autonomous AWS Bill-Shock & Security SOC

An interactive, futuristic Security Operations Center (SOC) dashboard designed for hackathon demos and cloud security presentations. Built with a Cyberpunk Glassmorphism theme (`#050811` void background, `#00f3ff` neon cyan, `#ff0055` danger red, `#ffe600` warning amber, `#bd00ff` purple), Tailwind CSS, Chart.js, Lucide Icons, and a zero-dependency Web Audio API synthesizer.

## Quick Start

No build step or Node.js installation is required.

- **Option 1 (Direct):** Double-click `index.html` to open in any modern browser.
- **Option 2 (Local HTTP Server):**
  ```bash
  cd cloudguard-finops
  python -m http.server 8080
  ```
  Then open `http://localhost:8080`.

## Modules Included

1. **SOC Header & Live Telemetry Bar:** Rotating neon radar spinner, `us-east-1`, Account `1234-5678-9012`, GuardDuty status, animated `AUTONOMOUS GUARD ACTIVE` badge, SFX mute toggle, and `RESET` button.
2. **Real-Time KPI Glass Cards:** Projected Monthly Spend vs. `$1,000` budget cap bar, Active Threat Counter, Total Loss Prevented, and Amazon Bedrock `Claude 3.5 Sonnet` runtime status with live simulated latency.
3. **7-Day AWS Cost Telemetry Graph (Chart.js):** Glowing trend line, gradient fill, `$1,000` budget threshold line, hover tooltips, and dynamic danger-red transition during simulated bill attacks.
4. **Infrastructure Topology Map & 1-Click Emergency Kill-Switch:** Interactive IAM Key → EC2 Compute → Bedrock Gateway graph with animated SVG beam connectors that sever on remediation (`iam:UpdateAccessKey` and `ec2:StopInstances` simulated calls) plus Web Audio API alert chimes.
5. **Live CloudTrail & GuardDuty CLI Log Streamer:** Auto-scrolling JSON log terminal with `[CLOUDTRAIL]`, `[GUARD_DUTY]`, `[CRITICAL_SPIKE]`, and `[REMEDIATED]` tags, filter chips, pause/resume, and clear.
6. **Security Audit Log Table:** Incident ledger with severity pills, status badges, and `Claude Report` triggers.
7. **Amazon Bedrock AI Root-Cause Modal:** Real-time typewriter diagnosis simulating Claude 3.5 Sonnet, blast-radius/burn-rate telemetry, containment steps, and a 1-click `Copy CLI Patch` code box.
8. **Bill-Attack Simulator:** Clicking `SIMULATE BILL ATTACK` triggers an immediate `+$4,500` spend jump, Web Audio klaxon, critical CloudTrail & GuardDuty logs, a new audit table incident, and urgent pulsing highlights on the Emergency Kill-Switch.

## Security & Simulation Notice

All AWS SDK remediation actions (`iam:UpdateAccessKey`, `ec2:StopInstances`), GuardDuty findings, CloudTrail streams, and Amazon Bedrock responses are **100% simulated** for safe live demonstrations. No real AWS credentials, access keys, or secret keys are stored or exposed anywhere in this codebase.
