// =============================================================================
// VibeVerse - Music Reports & Analytics (Chart.js + Live MySQL Queries)
// =============================================================================

const VibeReports = {
    charts: {},

    destroyCharts() {
        Object.values(this.charts).forEach((chart) => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this.charts = {};
    },

    async render() {
        const container = document.getElementById('page-reports');
        this.destroyCharts();

        const [overview, genres, weekly, topSongs, topArtists] = await Promise.all([
            VibeApi.getOverviewReport(),
            VibeApi.getGenreReport(),
            VibeApi.getWeeklyReport(),
            VibeApi.getTopSongsReport(8),
            VibeApi.getTopArtistsReport(6)
        ]);

        const hasPlays = (overview.totalSongsPlayed || 0) > 0;

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Music Reports &amp; Analytics</h1>
                    <p>Live MySQL reporting powered by <code>MusicReportService.java</code> and Chart.js.</p>
                </div>
                <button class="btn btn-outline btn-sm" onclick="VibeReports.render()">
                    <i class="fa-solid fa-rotate"></i> Refresh Analytics
                </button>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon violet"><i class="fa-solid fa-play"></i></div>
                    <div>
                        <div class="stat-value">${overview.totalSongsPlayed || 0}</div>
                        <div class="stat-label">Total Songs Played</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon blue"><i class="fa-solid fa-hourglass-half"></i></div>
                    <div>
                        <div class="stat-value">${formatTotalMinutes(overview.totalListeningSeconds || 0)}</div>
                        <div class="stat-label">Total Listening Time</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon pink"><i class="fa-solid fa-crown"></i></div>
                    <div>
                        <div class="stat-value" style="font-size:1.1rem;">${escapeHtml(overview.mostPlayedSong?.title || 'N/A')}</div>
                        <div class="stat-label">Most Played Song (${overview.mostPlayedSong?.playCount || 0} plays)</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon emerald"><i class="fa-solid fa-guitar"></i></div>
                    <div>
                        <div class="stat-value">${escapeHtml(overview.favouriteGenre?.displayName || 'N/A')}</div>
                        <div class="stat-label">Favourite Genre • Most Active: ${escapeHtml(overview.mostActiveListeningDay || 'N/A')}</div>
                    </div>
                </div>
            </div>

            <div class="glass-card" style="margin-bottom:22px;">
                <h3 class="section-title" style="margin-bottom:12px;">
                    <i class="fa-solid fa-lightbulb"></i> Dynamic Listening Insights
                </h3>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;">
                    ${(overview.insights || []).map((insight) => `
                        <div class="reason-pill" style="padding:10px 14px;font-size:0.86rem;">
                            <i class="fa-solid fa-sparkles" style="margin-right:6px;"></i>${escapeHtml(insight)}
                        </div>
                    `).join('')}
                </div>
            </div>

            ${!hasPlays ? `
                <div class="empty-state">
                    <i class="fa-solid fa-chart-simple"></i>
                    <h3>Not enough listening history yet</h3>
                    <p>Play a few songs in your Music Library to populate real-time analytics charts.</p>
                </div>
            ` : `
                <div class="charts-grid">
                    <div class="chart-card">
                        <h3 class="section-title"><i class="fa-solid fa-chart-pie"></i> Genre Distribution</h3>
                        <div class="chart-canvas-wrap"><canvas id="chartGenreDist"></canvas></div>
                    </div>
                    <div class="chart-card">
                        <h3 class="section-title"><i class="fa-solid fa-chart-column"></i> Weekly Listening Activity</h3>
                        <div class="chart-canvas-wrap"><canvas id="chartWeeklyActivity"></canvas></div>
                    </div>
                    <div class="chart-card">
                        <h3 class="section-title"><i class="fa-solid fa-ranking-star"></i> Most Played Songs</h3>
                        <div class="chart-canvas-wrap"><canvas id="chartTopSongs"></canvas></div>
                    </div>
                    <div class="chart-card">
                        <h3 class="section-title"><i class="fa-solid fa-user-astronaut"></i> Artist Popularity</h3>
                        <div class="chart-canvas-wrap"><canvas id="chartTopArtists"></canvas></div>
                    </div>
                    <div class="chart-card wide">
                        <h3 class="section-title"><i class="fa-solid fa-chart-line"></i> Listening Trends (Duration in Seconds)</h3>
                        <div class="chart-canvas-wrap"><canvas id="chartListeningTrends"></canvas></div>
                    </div>
                </div>
            `}
        `;

        if (hasPlays && typeof Chart !== 'undefined') {
            this.buildCharts(genres, weekly, topSongs, topArtists);
        }
    },

    buildCharts(genres, weekly, topSongs, topArtists) {
        const textColor = '#CBD5E1';
        const gridColor = 'rgba(148, 163, 184, 0.12)';
        const palette = ['#7C3AED', '#38BDF8', '#EC4899', '#10B981', '#F59E0B', '#6366F1'];

        // 1. Genre Distribution (Doughnut)
        this.charts.genre = new Chart(document.getElementById('chartGenreDist'), {
            type: 'doughnut',
            data: {
                labels: genres.map((g) => g.displayName),
                datasets: [{
                    data: genres.map((g) => g.totalPlays),
                    backgroundColor: genres.map((g, i) => g.color || palette[i % palette.length]),
                    borderColor: '#12111D',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
            }
        });

        // 2. Weekly Listening Activity (Bar)
        this.charts.weekly = new Chart(document.getElementById('chartWeeklyActivity'), {
            type: 'bar',
            data: {
                labels: weekly.map((d) => d.dayLabel),
                datasets: [{
                    label: 'Plays',
                    data: weekly.map((d) => d.plays),
                    backgroundColor: 'rgba(124, 58, 237, 0.78)',
                    borderColor: '#A855F7',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: textColor }, grid: { display: false } },
                    y: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } }
                },
                plugins: { legend: { display: false } }
            }
        });

        // 3. Most Played Songs (Horizontal Bar)
        this.charts.topSongs = new Chart(document.getElementById('chartTopSongs'), {
            type: 'bar',
            data: {
                labels: topSongs.map((s) => s.title.length > 20 ? `${s.title.slice(0, 18)}...` : s.title),
                datasets: [{
                    label: 'Play Count',
                    data: topSongs.map((s) => s.playCount),
                    backgroundColor: 'rgba(56, 189, 248, 0.78)',
                    borderColor: '#38BDF8',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { beginAtZero: true, ticks: { color: textColor, precision: 0 }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor }, grid: { display: false } }
                },
                plugins: { legend: { display: false } }
            }
        });

        // 4. Artist Popularity (Pie)
        this.charts.artists = new Chart(document.getElementById('chartTopArtists'), {
            type: 'pie',
            data: {
                labels: topArtists.map((a) => a.artist),
                datasets: [{
                    data: topArtists.map((a) => a.totalPlays),
                    backgroundColor: palette,
                    borderColor: '#12111D',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: textColor } } }
            }
        });

        // 5. Listening Trends (Line)
        this.charts.trends = new Chart(document.getElementById('chartListeningTrends'), {
            type: 'line',
            data: {
                labels: weekly.map((d) => `${d.dayLabel} (${d.date.slice(5)})`),
                datasets: [{
                    label: 'Listening Duration (seconds)',
                    data: weekly.map((d) => d.durationSeconds),
                    borderColor: '#38BDF8',
                    backgroundColor: 'rgba(56, 189, 248, 0.18)',
                    fill: true,
                    tension: 0.36,
                    pointBackgroundColor: '#A855F7',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: textColor }, grid: { color: gridColor } },
                    y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
                },
                plugins: { legend: { labels: { color: textColor } } }
            }
        });
    }
};
