/* ==========================================================================
   CLOUDGUARD FINOPS — Chart.js 7-Day AWS Cost Telemetry & Bill-Attack Graph
   ========================================================================== */
(function () {
  window.CloudGuard = window.CloudGuard || {};

  let chartInstance = null;

  function buildGradient(ctx, isAttack) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 290);
    if (isAttack) {
      gradient.addColorStop(0, 'rgba(255, 0, 85, 0.42)');
      gradient.addColorStop(0.55, 'rgba(189, 0, 255, 0.14)');
      gradient.addColorStop(1, 'rgba(5, 8, 17, 0.0)');
    } else {
      gradient.addColorStop(0, 'rgba(0, 243, 255, 0.34)');
      gradient.addColorStop(0.6, 'rgba(0, 243, 255, 0.08)');
      gradient.addColorStop(1, 'rgba(5, 8, 17, 0.0)');
    }
    return gradient;
  }

  // Custom Chart.js plugin for neon line glow
  const neonGlowPlugin = {
    id: 'neonGlow',
    beforeDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
    },
    beforeDatasetDraw(chart, args) {
      const { ctx } = chart;
      if (args.index === 0) {
        const isAttack = Boolean(chart.$isAttackMode);
        ctx.save();
        ctx.shadowColor = isAttack ? 'rgba(255, 0, 85, 0.85)' : 'rgba(0, 243, 255, 0.85)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
      }
    },
    afterDatasetDraw(chart, args) {
      if (args.index === 0) {
        chart.ctx.restore();
      }
    },
  };

  window.CloudGuard.TelemetryChart = {
    init(canvasId, labels, initialValues, budgetCap) {
      const canvas = document.getElementById(canvasId);
      if (!canvas || typeof Chart === 'undefined') return null;

      const ctx = canvas.getContext('2d');
      const budgetLine = labels.map(() => budgetCap);

      chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: labels.slice(),
          datasets: [
            {
              label: 'Daily AWS Spend (USD)',
              data: initialValues.slice(),
              borderColor: '#00f3ff',
              borderWidth: 3,
              backgroundColor: buildGradient(ctx, false),
              fill: true,
              tension: 0.38,
              pointRadius: 4,
              pointHoverRadius: 7,
              pointBackgroundColor: '#050811',
              pointBorderColor: '#00f3ff',
              pointBorderWidth: 2.5,
              pointHoverBackgroundColor: '#00f3ff',
              pointHoverBorderColor: '#ffffff',
            },
            {
              label: `Budget Cap ($${budgetCap.toLocaleString()})`,
              data: budgetLine,
              borderColor: '#ffe600',
              borderWidth: 2,
              borderDash: [8, 6],
              fill: false,
              tension: 0,
              pointRadius: 0,
              pointHoverRadius: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false,
          },
          animation: {
            duration: 650,
            easing: 'easeOutQuart',
          },
          plugins: {
            legend: {
              display: true,
              position: 'top',
              align: 'end',
              labels: {
                color: '#a8c2e0',
                font: {
                  family: "'Fira Code', monospace",
                  size: 11,
                },
                boxWidth: 16,
                boxHeight: 2,
                usePointStyle: false,
              },
            },
            tooltip: {
              backgroundColor: 'rgba(5, 8, 17, 0.94)',
              titleColor: '#00f3ff',
              bodyColor: '#e6f4ff',
              borderColor: 'rgba(0, 243, 255, 0.55)',
              borderWidth: 1,
              padding: 12,
              titleFont: { family: "'Orbitron', sans-serif", size: 11 },
              bodyFont: { family: "'Fira Code', monospace", size: 12 },
              callbacks: {
                label(context) {
                  const val = Number(context.parsed.y || 0);
                  if (context.datasetIndex === 0) {
                    const over = val > budgetCap ? `  [+$${(val - budgetCap).toLocaleString()} OVER]` : '';
                    return ` Spend: $${val.toLocaleString()}${over}`;
                  }
                  return ` Cap:   $${val.toLocaleString()}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: {
                color: 'rgba(0, 243, 255, 0.06)',
                drawBorder: false,
              },
              ticks: {
                color: '#7f97b8',
                font: {
                  family: "'Fira Code', monospace",
                  size: 11,
                },
              },
            },
            y: {
              beginAtZero: true,
              suggestedMax: 1800,
              grid: {
                color: 'rgba(0, 243, 255, 0.08)',
                drawBorder: false,
              },
              ticks: {
                color: '#7f97b8',
                font: {
                  family: "'Fira Code', monospace",
                  size: 11,
                },
                callback(value) {
                  return '$' + Number(value).toLocaleString();
                },
              },
            },
          },
        },
        plugins: [neonGlowPlugin],
      });

      chartInstance.$isAttackMode = false;
      return chartInstance;
    },

    update(values, isAttackMode) {
      if (!chartInstance) return;
      const ctx = chartInstance.ctx;
      const ds = chartInstance.data.datasets[0];

      ds.data = values.slice();
      chartInstance.$isAttackMode = Boolean(isAttackMode);

      if (isAttackMode) {
        ds.borderColor = '#ff0055';
        ds.pointBorderColor = '#ff0055';
        ds.pointHoverBackgroundColor = '#ff0055';
        ds.backgroundColor = buildGradient(ctx, true);
        chartInstance.options.plugins.tooltip.borderColor = 'rgba(255, 0, 85, 0.7)';
        chartInstance.options.plugins.tooltip.titleColor = '#ff4d88';
      } else {
        ds.borderColor = '#00f3ff';
        ds.pointBorderColor = '#00f3ff';
        ds.pointHoverBackgroundColor = '#00f3ff';
        ds.backgroundColor = buildGradient(ctx, false);
        chartInstance.options.plugins.tooltip.borderColor = 'rgba(0, 243, 255, 0.55)';
        chartInstance.options.plugins.tooltip.titleColor = '#00f3ff';
      }

      const maxVal = Math.max(...values, window.CloudGuard.Data.BUDGET_CAP);
      chartInstance.options.scales.y.suggestedMax = Math.ceil((maxVal * 1.15) / 200) * 200;

      chartInstance.update();
    },

    getChart() {
      return chartInstance;
    },
  };
})();
