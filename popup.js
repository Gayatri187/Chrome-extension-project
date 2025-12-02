// Loads and displays analytics from activity log
function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString();
}

function renderTable(log) {
  const tbody = document.querySelector('#activity-table tbody');
  tbody.innerHTML = '';
  log.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${formatTime(item.time)}</td><td>${item.type}</td><td>${item.title}</td><td>${item.url}</td>`;
    tbody.appendChild(tr);
  });
}

function renderSummary(log) {
  const summary = document.getElementById('summary');
  const total = log.length;
  const created = log.filter(a => a.type === 'Tab Created').length;
  const closed = log.filter(a => a.type === 'Tab Closed').length;
  const updated = log.filter(a => a.type === 'Tab Updated').length;
  summary.innerHTML = `
    <p>Total Activities: <b>${total}</b></p>
    <p>Tabs Created: <b>${created}</b></p>
    <p>Tabs Closed: <b>${closed}</b></p>
    <p>Tabs Updated: <b>${updated}</b></p>
  `;
}

function renderChart(log) {
  const ctx = document.getElementById('chart').getContext('2d');
  const data = {
    labels: ['Created', 'Closed', 'Updated', 'Activated'],
    datasets: [{
      label: 'Tab Activities',
      data: [
        log.filter(a => a.type === 'Tab Created').length,
        log.filter(a => a.type === 'Tab Closed').length,
        log.filter(a => a.type === 'Tab Updated').length,
        log.filter(a => a.type === 'Tab Activated').length
      ],
      backgroundColor: ['#4caf50', '#f44336', '#2196f3', '#ff9800']
    }]
  };
  new Chart(ctx, {
    type: 'bar',
    data,
    options: { responsive: false, plugins: { legend: { display: false } } }
  });
}

function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

function renderVisitedChart(log) {
  const domainCounts = {};
  log.forEach(item => {
    if (item.url) {
      const domain = getDomain(item.url);
      if (domain) {
        domainCounts[domain] = (domainCounts[domain] || 0) + 1;
      }
    }
  });
  const sorted = Object.entries(domainCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ctx = document.getElementById('visitedChart').getContext('2d');
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: sorted.map(([domain]) => domain),
      datasets: [{
        data: sorted.map(([, count]) => count),
        backgroundColor: ['#2196f3', '#4caf50', '#ff9800', '#f44336', '#9c27b0']
      }]
    },
    options: { responsive: false, plugins: { legend: { position: 'bottom' } } }
  });
}

chrome.storage.local.get(['activityLog'], result => {
  const log = result.activityLog || [];
  renderTable(log);
  renderSummary(log);
  renderChart(log);
  renderVisitedChart(log);
  renderTimelineChart(log);
  renderReportSummary(log);
});

function renderReportSummary(log) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const weekAgoStr = weekAgo.toISOString().slice(0, 10);
  const daily = log.filter(item => item.time.slice(0, 10) === today);
  const weekly = log.filter(item => item.time.slice(0, 10) >= weekAgoStr);
  const dailyTabs = daily.filter(a => a.type === 'Tab Created').length;
  const weeklyTabs = weekly.filter(a => a.type === 'Tab Created').length;
  const dailySites = new Set(daily.map(a => getDomain(a.url))).size;
  const weeklySites = new Set(weekly.map(a => getDomain(a.url))).size;
  document.getElementById('report-summary').innerHTML = `
    <p><b>Today:</b> Tabs Opened: ${dailyTabs}, Unique Sites: ${dailySites}</p>
    <p><b>Last 7 Days:</b> Tabs Opened: ${weeklyTabs}, Unique Sites: ${weeklySites}</p>
  `;
}

function renderTimelineChart(log) {
  // Group activities by hour
  const hours = Array(24).fill(0);
  log.forEach(item => {
    const d = new Date(item.time);
    hours[d.getHours()]++;
  });
  const ctx = document.getElementById('timelineChart').getContext('2d');
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: Array.from({length: 24}, (_, i) => `${i}:00`),
      datasets: [{
        label: 'Activities per Hour',
        data: hours,
        borderColor: '#2196f3',
        backgroundColor: 'rgba(33,150,243,0.1)',
        fill: true
      }]
    },
    options: { responsive: false, plugins: { legend: { position: 'bottom' } } }
  });
}
