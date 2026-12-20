/* ==========================================================================
   CLOUDGUARD FINOPS — Simulated AWS Telemetry, Incidents & Bedrock Reports
   All identifiers, keys, and SDK operations are strictly simulated for demo.
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  function getLast7DaysLabels() {
    const labels = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      labels.push(
        d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      );
    }
    return labels;
  }

  const INITIAL_INCIDENTS = [
    {
      id: 'INC-9401',
      severity: 'Critical',
      title: 'Compromised IAM Key Invoking Recursive Bedrock Calls',
      resourceId: 'AKIAIOSFOD...',
      status: 'Open',
      nodeTarget: 'iam',
      timestamp: '2 min ago',
      savingsValue: 4820,
      report: {
        confidence: '99.4%',
        model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        blastRadius: 'IAM Principal → Bedrock Runtime → FinOps Budget Pool',
        burnRate: '$412 / hr (Projected $9,888 / day)',
        diagnosis:
          'Exposed IAM Access Key triggered recursive token loop against Amazon Bedrock runtime endpoints from an unrecognized autonomous ASN (185.220.101.xx). CloudTrail recorded 14,820 InvokeModel calls in 9 minutes using unthrottled cross-region prompt chaining, bypassing the $1,000 monthly spend cap. GuardDuty correlated the credential reuse with anomalous User-Agent signatures consistent with automated key-scraping bots.',
        steps: [
          'Immediately deactivate simulated IAM access key AKIAIOSFOD... via iam:UpdateAccessKey.',
          'Apply an inline explicit-deny SCP/IAM policy blocking bedrock:InvokeModel outside approved VPC endpoints.',
          'Rotate service credentials into AWS Secrets Manager and enforce temporary STS session tokens.',
        ],
        cliPatch: `# [SIMULATED] 1-Click AWS CLI Remediation Patch
aws iam update-access-key \\
  --access-key-id AKIAIOSFOD...EXAMPLE \\
  --status Inactive \\
  --user-name finops-inference-bot \\
  --region us-east-1

aws iam put-user-policy \\
  --user-name finops-inference-bot \\
  --policy-name CloudGuardEmergencyDeny \\
  --policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Deny","Action":"bedrock:InvokeModel*","Resource":"*"}]}'`,
      },
    },
    {
      id: 'INC-9398',
      severity: 'Critical',
      title: 'Runaway GPU EC2 Cluster Spike (p4d.24xlarge)',
      resourceId: 'i-0a1b2c3d...',
      status: 'Open',
      nodeTarget: 'ec2',
      timestamp: '6 min ago',
      savingsValue: 3650,
      report: {
        confidence: '98.1%',
        model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        blastRadius: 'EC2 AutoScaling Group → EBS gp3 Volumes → VPC NAT Egress',
        burnRate: '$328 / hr (8x NVIDIA A100 utilization @ 99.6%)',
        diagnosis:
          'An unapproved launch template spawned runaway p4d.24xlarge GPU compute nodes inside us-east-1b immediately following credential replay on IAM key AKIAIOSFOD.... Sustained 99.6% GPU utilization with zero inbound ALB traffic matches cryptomining or unauthorized distributed inference workloads. CloudWatch billing alarms breached the 300% anomaly threshold within 180 seconds.',
        steps: [
          'Execute ec2:StopInstances against i-0a1b2c3d... to halt hourly GPU burn immediately.',
          'Snapshot root EBS volume for forensic triage before volume termination.',
          'Lock EC2 RunInstances quota and enforce Service Control Policy instance-family allowlisting.',
        ],
        cliPatch: `# [SIMULATED] 1-Click AWS CLI Remediation Patch
aws ec2 stop-instances \\
  --instance-ids i-0a1b2c3d4e5f6g7h8 \\
  --region us-east-1

aws ec2 modify-instance-attribute \\
  --instance-id i-0a1b2c3d4e5f6g7h8 \\
  --disable-api-termination '{"Value":false}'

aws ec2 create-snapshot \\
  --volume-id vol-09a8b7c6d5e4f3a21 \\
  --description "CloudGuard forensic snapshot INC-9398"`,
      },
    },
    {
      id: 'INC-9392',
      severity: 'High',
      title: 'Anomalous Bedrock Input Token Surge (Claude 3.5)',
      resourceId: 'bedrock-gw-01',
      status: 'Open',
      nodeTarget: null,
      timestamp: '14 min ago',
      savingsValue: 1240,
      report: {
        confidence: '95.8%',
        model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        blastRadius: 'API Gateway → Bedrock Runtime → CloudWatch Logs',
        burnRate: '$94 / hr (12.4M input tokens / 10 min)',
        diagnosis:
          'Bedrock Gateway endpoint bedrock-gw-01 absorbed a 470% spike in input token throughput with identical 180k-token context windows repeated every 1.4 seconds. Correlation engine detected missing per-principal rate limiting on the gateway stage, permitting a single compromised key to saturate allocated provisioned throughput.',
        steps: [
          'Enable WAF rate-based rule limiting Bedrock API Gateway callers to 30 req/min.',
          'Set hard daily token quota guardrails in CloudGuard FinOps policy engine.',
          'Audit prompt-caching headers to eliminate redundant full-context token billing.',
        ],
        cliPatch: `# [SIMULATED] 1-Click AWS CLI Remediation Patch
aws apigatewayv2 update-stage \\
  --api-id a1b2c3d4e5 \\
  --stage-name prod \\
  --default-route-settings '{"ThrottlingBurstLimit":25,"ThrottlingRateLimit":10}' \\
  --region us-east-1`,
      },
    },
    {
      id: 'INC-9384',
      severity: 'High',
      title: 'Cross-Region NAT Gateway Egress Anomaly',
      resourceId: 'nat-0f8e7d6c...',
      status: 'Auto-Remediated',
      nodeTarget: null,
      timestamp: '38 min ago',
      savingsValue: 780,
      report: {
        confidence: '96.2%',
        model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        blastRadius: 'Private Subnet → NAT Gateway → External S3 Endpoint',
        burnRate: '$0 / hr (Autonomously mitigated — saved $780)',
        diagnosis:
          'Autonomous Guard detected 418 GB of cross-region data egress traversing nat-0f8e7d6c... instead of the zero-cost S3 Gateway VPC Endpoint. CloudGuard automatically attached the missing route table entry and halted redundant NAT data processing charges before hourly billing rollover.',
        steps: [
          'Verify VPC Gateway Endpoint route association remains active for com.amazonaws.us-east-1.s3.',
          'Keep GuardDuty VPC Flow Log anomaly detectors enabled for egress baseline drift.',
        ],
        cliPatch: `# [SIMULATED] Applied Autonomous VPC Route Fix
aws ec2 create-vpc-endpoint \\
  --vpc-id vpc-0123456789abcdef0 \\
  --service-name com.amazonaws.us-east-1.s3 \\
  --route-table-ids rtb-0a1b2c3d4e5f6g7h8 \\
  --region us-east-1`,
      },
    },
    {
      id: 'INC-9371',
      severity: 'Medium',
      title: 'Orphaned EBS Provisioned IOPS Volume Pool',
      resourceId: 'vol-04b2a9d1...',
      status: 'Auto-Remediated',
      nodeTarget: null,
      timestamp: '1 hr ago',
      savingsValue: 420,
      report: {
        confidence: '93.5%',
        model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        blastRadius: 'EBS io2 Storage Pool → FinOps Monthly Forecast',
        burnRate: '$0 / hr (Archived to snapshot & detached)',
        diagnosis:
          'Unattached 4 TB io2 Block Express volumes provisioned at 32,000 IOPS were accruing continuous idle charges after a terminated CI benchmark job failed cleanup hooks. Autonomous FinOps lifecycle policy snapshotted metadata and removed the idle volumes.',
        steps: [
          'Enforce automated tag-based TTL reaper rules on ephemeral benchmark storage.',
          'Default non-production workloads to gp3 storage tiers.',
        ],
        cliPatch: `# [SIMULATED] Snapshot & Lifecycle Cleanup Reference
aws ec2 create-snapshot \\
  --volume-id vol-04b2a9d1c8e7f6012 \\
  --description "CloudGuard auto-archive orphaned io2 volume" \\
  --region us-east-1`,
      },
    },
  ];

  const SIMULATED_ATTACK_REPORT = {
    confidence: '99.9%',
    model: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
    blastRadius: 'IAM Key AKIAIOSFOD... → 6x EC2 GPU Nodes → Bedrock Token Loop',
    burnRate: '$1,125 / hr (+$4,500 immediate spike detected)',
    diagnosis:
      'Exposed IAM Access Key triggered recursive token loop combined with automated p4d.24xlarge cluster fan-out inside us-east-1. Within 45 seconds, simulated spend jumped by +$4,500 due to concurrent Bedrock InvokeModel flooding (1.9M tokens/sec peak) and unapproved GPU instance provisioning from an external command-and-control IP.',
    steps: [
      'Execute BOTH Emergency Kill-Switch actions immediately to sever IAM and EC2 attack paths.',
      'Invalidate active IAM sessions via aws:MultiFactorAuthPresent condition enforcement.',
      'Review CloudTrail digest integrity logs for unauthorized privilege-escalation attempts.',
    ],
    cliPatch: `# [SIMULATED] EMERGENCY BILL-ATTACK CONTAINMENT PATCH
aws iam update-access-key \\
  --access-key-id AKIAIOSFOD...EXAMPLE \\
  --status Inactive \\
  --user-name finops-inference-bot \\
  --region us-east-1

aws ec2 stop-instances \\
  --instance-ids i-0a1b2c3d4e5f6g7h8 \\
  --force \\
  --region us-east-1

aws budgets create-budget-action \\
  --account-id 123456789012 \\
  --budget-name MonthlyCap-1000 \\
  --action-type APPLY_IAM_POLICY`,
  };

  // Templates for live streaming CloudTrail & GuardDuty logs
  const LOG_TEMPLATES = [
    {
      tag: 'CLOUDTRAIL',
      build: () => ({
        eventSource: 'bedrock-runtime.amazonaws.com',
        eventName: 'InvokeModel',
        awsRegion: 'us-east-1',
        userIdentity: { type: 'IAMUser', accessKeyId: 'AKIAIOSFOD...MASKED' },
        requestParameters: { modelId: 'anthropic.claude-3-5-sonnet-v2', inputTokens: rand(12400, 96000) },
        costDeltaUSD: (rand(18, 145) / 100).toFixed(2),
      }),
    },
    {
      tag: 'CLOUDTRAIL',
      build: () => ({
        eventSource: 'ec2.amazonaws.com',
        eventName: 'DescribeInstances',
        awsRegion: 'us-east-1',
        sourceIPAddress: '10.0.14.' + rand(12, 240),
        responseElements: { monitoredNodes: 3, flaggedInstances: ['i-0a1b2c3d...'] },
      }),
    },
    {
      tag: 'GUARD_DUTY',
      build: () => ({
        findingType: 'UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration',
        severity: Number((rand(72, 96) / 10).toFixed(1)),
        region: 'us-east-1',
        accountId: '1234-5678-9012',
        remoteIp: `185.220.101.${rand(4, 249)}`,
        action: 'API_CALL_DETECTED',
      }),
    },
    {
      tag: 'GUARD_DUTY',
      build: () => ({
        findingType: 'Behavior:EC2/NetworkPortUnusual',
        severity: Number((rand(61, 88) / 10).toFixed(1)),
        resource: 'i-0a1b2c3d...',
        instanceType: 'p4d.24xlarge',
        gpuUtilizationPct: Number((rand(940, 998) / 10).toFixed(1)),
      }),
    },
    {
      tag: 'CRITICAL_SPIKE',
      build: () => ({
        alert: 'BUDGET_VELOCITY_EXCEEDED',
        budgetCapUSD: 1000,
        projectedBurnUSD: rand(1950, 6400),
        deltaPerMinUSD: rand(42, 185),
        vector: 'RECURSIVE_TOKEN_LOOP',
        recommendedAction: 'TRIGGER_EMERGENCY_KILLSWITCH',
      }),
    },
    {
      tag: 'CLOUDTRAIL',
      build: () => ({
        eventSource: 'sts.amazonaws.com',
        eventName: 'GetCallerIdentity',
        awsRegion: 'us-east-1',
        accountId: '1234-5678-9012',
        guardEngine: 'CLOUDGUARD_AUTONOMOUS_V2.4',
        integrityCheck: 'PASS',
      }),
    },
  ];

  const HEALTHY_LOG_TEMPLATES = [
    {
      tag: 'CLOUDTRAIL',
      build: () => ({
        eventSource: 'guardduty.amazonaws.com',
        eventName: 'ListFindings',
        awsRegion: 'us-east-1',
        activeCritical: 0,
        status: 'CLEAN_SCAN',
      }),
    },
    {
      tag: 'CLOUDTRAIL',
      build: () => ({
        eventSource: 'bedrock-runtime.amazonaws.com',
        eventName: 'GetModelInvocationLoggingConfiguration',
        awsRegion: 'us-east-1',
        policyState: 'EXPLICIT_DENY_ENFORCED',
      }),
    },
    {
      tag: 'REMEDIATED',
      build: () => ({
        guardEngine: 'AUTONOMOUS_SENTINEL',
        action: 'CONTINUOUS_COST_GUARD_ACTIVE',
        hourlyBurnRateUSD: (rand(40, 120) / 100).toFixed(2),
        compromisedKeys: 0,
      }),
    },
  ];

  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  window.CloudGuard.Data = {
    ACCOUNT_ID: '1234-5678-9012',
    REGION: 'us-east-1',
    BUDGET_CAP: 1000,
    INITIAL_SPEND: 1480,
    INITIAL_LOSS_PREVENTED: 1200,
    INITIAL_SERIES: [145, 190, 230, 310, 465, 790, 1480],
    getLast7DaysLabels,
    createInitialIncidents() {
      return JSON.parse(JSON.stringify(INITIAL_INCIDENTS));
    },
    SIMULATED_ATTACK_REPORT,
    LOG_TEMPLATES,
    HEALTHY_LOG_TEMPLATES,
  };
})();
