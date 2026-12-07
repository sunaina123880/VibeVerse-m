// =============================================================================
// VibeVerse - Main Application Controller & Page Renderers
// =============================================================================

const VibeApp = {
    state: {
        currentPage: 'home',
        songs: [],
        genres: [],
        playlists: [],
        favourites: [],
        overview: null,
        historyData: null,
        selectedHomeMood: 'Happy Vibes',
        homeMoodTracks: [],
        selectedDiscoverMood: 'Happy',
        discoverMoodTracks: [],
        favSearchQuery: ''
    },
    homeChart: null,

    async init() {
        VibePlayer.init();
        this.bindGlobalEvents();

        try {
            await this.reloadAllData();
            const currentPlayerState = await VibeApi.getCurrentPlayer();
            VibePlayer.syncFromBackend(currentPlayerState);
            await this.renderCurrentPage();
        } catch (err) {
            showToast(`Backend connection error: ${err.message}`, 'error');
        }
    },

    bindGlobalEvents() {
        document.querySelectorAll('.nav-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.navigateTo(btn.dataset.page);
                this.closeMobileSidebar();
            });
        });

        document.getElementById('openSidebarBtn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.add('open');
            document.getElementById('sidebarBackdrop').classList.add('open');
        });
        document.getElementById('closeSidebarBtn').addEventListener('click', () => this.closeMobileSidebar());
        document.getElementById('sidebarBackdrop').addEventListener('click', () => this.closeMobileSidebar());

        document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
        document.getElementById('modalOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'modalOverlay') closeModal();
        });

        document.getElementById('surpriseMeBtn').addEventListener('click', () => this.playSurprise());
        document.getElementById('topGoalPill').addEventListener('click', () => this.openDailyGoalModal());

        const globalSearch = document.getElementById('globalSearchInput');
        globalSearch.addEventListener('input', (e) => {
            VibeLibrary.searchQuery = e.target.value;
            if (this.state.currentPage !== 'library') {
                this.navigateTo('library');
            } else {
                VibeLibrary.refreshListOnly();
            }
        });
    },

    closeMobileSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarBackdrop').classList.remove('open');
    },

    async reloadAllData() {
        const [songs, genres, playlists, favourites, overview, historyData] = await Promise.all([
            VibeApi.getSongs('popular'),
            VibeApi.getGenres(),
            VibeApi.getPlaylists(),
            VibeApi.getFavourites(),
            VibeApi.getOverviewReport(),
            VibeApi.getPlaybackHistory()
        ]);
        this.state.songs = songs;
        this.state.genres = genres;
        this.state.playlists = playlists;
        this.state.favourites = favourites;
        this.state.overview = overview;
        this.state.historyData = historyData;
        this.updateTopAndSidebarMeta();
    },

    updateTopAndSidebarMeta() {
        const ov = this.state.overview;
        if (!ov) return;
        document.getElementById('sidebarUsername').textContent = ov.username || 'Music Lover';
        document.getElementById('sidebarPersonality').textContent = ov.listeningPersonality || 'Vibe Curator';

        const todayMin = ((ov.todayListeningSeconds || 0) / 60).toFixed(1);
        const goalMin = ov.dailyGoalMinutes || 15;
        document.getElementById('topGoalText').textContent = `Goal: ${todayMin}/${goalMin}m`;
        document.getElementById('topStreakText').textContent = `${ov.listeningStreakDays || 0}d streak`;
    },

    async navigateTo(page) {
        this.state.currentPage = page;
        document.querySelectorAll('.nav-item').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.page === page);
        });
        document.querySelectorAll('.page-view').forEach((sec) => {
            sec.classList.toggle('active', sec.id === `page-${page}`);
        });
        await this.renderCurrentPage();
    },

    async renderCurrentPage() {
        switch (this.state.currentPage) {
            case 'home':
                await this.renderHome();
                break;
            case 'discover':
                await this.renderDiscover();
                break;
            case 'library':
                await VibeLibrary.render();
                break;
            case 'playlists':
                await VibePlaylists.render();
                break;
            case 'favourites':
                await this.renderFavourites();
                break;
            case 'recent':
                await this.renderRecentlyPlayed();
                break;
            case 'player':
                VibePlayer.renderPlayerPage();
                break;
            case 'reports':
                await VibeReports.render();
                break;
            case 'about':
                await this.renderAbout();
                break;
            default:
                await this.renderHome();
        }
    },

    async refreshAfterPlayback() {
        await this.reloadAllData();
        if (['home', 'recent', 'player', 'reports', 'discover'].includes(this.state.currentPage)) {
            await this.renderCurrentPage();
        } else if (this.state.currentPage === 'library') {
            await VibeLibrary.refreshListOnly();
        }
    },

    async playSongById(songId, source = 'library') {
        const song = this.state.songs.find((s) => s.songId === songId) || await VibeApi.getSong(songId);
        const queue = source === 'favourites' ? this.state.favourites : this.state.songs;
        await VibePlayer.playSong(song, queue);
    },

    async playSurprise() {
        try {
            const randomSong = await VibeApi.getSurpriseSong();
            showToast(`Surprise Me picked "${randomSong.title}" by ${randomSong.artist}!`, 'success');
            await VibePlayer.playSong(randomSong, this.state.songs);
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    async toggleFavourite(songId) {
        const song = this.state.songs.find((s) => s.songId === songId);
        if (!song) return;
        try {
            if (song.favourite) {
                await VibeApi.removeFavourite(songId);
                showToast(`Removed "${song.title}" from Favourites`);
            } else {
                await VibeApi.addFavourite(songId);
                showToast(`Added "${song.title}" to Favourites`, 'success');
            }
            await this.reloadAllData();
            if (VibePlayer.currentSong?.songId === songId) {
                VibePlayer.currentSong = this.state.songs.find((s) => s.songId === songId) || VibePlayer.currentSong;
                VibePlayer.updateBottomBarTrackUI();
            }
            await this.renderCurrentPage();
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    // =========================================================================
    // 1. HOME DASHBOARD
    // =========================================================================
    async renderHome() {
        const container = document.getElementById('page-home');
        const ov = this.state.overview || {};
        const playlists = this.state.playlists || [];
        const recent = ov.recentlyPlayed || [];

        const [weekly, moodRecs] = await Promise.all([
            VibeApi.getWeeklyReport(),
            VibeApi.getMoodRecommendations(this.state.selectedHomeMood)
        ]);
        this.state.homeMoodTracks = moodRecs;

        const todaySec = ov.todayListeningSeconds || 0;
        const goalSec = (ov.dailyGoalMinutes || 15) * 60;
        const goalPct = Math.min(100, Math.round((todaySec / Math.max(1, goalSec)) * 100));

        const moods = [
            { name: 'Happy Vibes', emoji: '☀️', sub: 'Feel-good Pop & K-Pop' },
            { name: 'Focus Mode', emoji: '🎯', sub: 'Classical, Jazz & Lo-Fi' },
            { name: 'Chill & Relax', emoji: '🌊', sub: 'Warm Jazz & Ambient Pop' },
            { name: 'Workout Energy', emoji: '⚡', sub: 'High-BPM Rock & Hip-Hop' },
            { name: 'Midnight Melodies', emoji: '🌙', sub: 'Deep Late-Night Acoustic' },
            { name: 'Romantic Vibes', emoji: '💜', sub: 'Smooth R&B, Jazz & Ballads' }
        ];

        container.innerHTML = `
            <div class="hero-header">
                <div>
                    <h1>Good afternoon, Music Lover!</h1>
                    <p class="hero-subtitle">Your personal soundtrack starts here.</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button class="btn btn-primary" onclick="VibeLibrary.openSongModal()">
                        <i class="fa-solid fa-plus"></i> Add New Song
                    </button>
                    <button class="btn btn-outline" onclick="VibePlaylists.openCreatePlaylistModal()">
                        <i class="fa-solid fa-folder-plus"></i> Create Playlist
                    </button>
                    <button class="btn btn-outline" onclick="VibeApp.navigateTo('reports')">
                        <i class="fa-solid fa-chart-line"></i> View Reports
                    </button>
                    <button class="btn btn-glow" onclick="VibeApp.resumeListening()">
                        <i class="fa-solid fa-play"></i> Resume Listening
                    </button>
                </div>
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon violet"><i class="fa-solid fa-music"></i></div>
                    <div>
                        <div class="stat-value">${ov.totalSongs ?? 0}</div>
                        <div class="stat-label">Total Songs</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon blue"><i class="fa-solid fa-list-ul"></i></div>
                    <div>
                        <div class="stat-value">${ov.totalPlaylists ?? 0}</div>
                        <div class="stat-label">Total Playlists</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon emerald"><i class="fa-solid fa-headphones"></i></div>
                    <div>
                        <div class="stat-value">${ov.totalSongsPlayed ?? 0}</div>
                        <div class="stat-label">Total Songs Played</div>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon pink"><i class="fa-solid fa-heart"></i></div>
                    <div>
                        <div class="stat-value">${ov.totalFavourites ?? 0}</div>
                        <div class="stat-label">Favourite Songs</div>
                    </div>
                </div>
            </div>

            <div class="dashboard-grid">
                <div class="glass-card">
                    <div class="section-header" style="margin-top:0;">
                        <h2 class="section-title"><i class="fa-solid fa-clock-rotate-left"></i> Recently Played</h2>
                        <button class="btn btn-sm btn-outline" onclick="VibeApp.navigateTo('recent')">View All</button>
                    </div>
                    <div class="track-list">
                        ${recent.length === 0 ? `<div class="empty-state"><p>No recent plays yet.</p></div>` : recent.map((entry) => `
                            <div class="track-row">
                                <img src="${escapeHtml(entry.song.coverUrl)}" alt="${escapeHtml(entry.song.title)}" class="track-thumb">
                                <div class="track-info">
                                    <div class="track-title">${escapeHtml(entry.song.title)}</div>
                                    <div class="track-sub">${escapeHtml(entry.song.artist)} • ${formatTimestamp(entry.playedAt)}</div>
                                </div>
                                <span class="time-label">${formatDuration(entry.song.duration)}</span>
                                <button class="icon-btn" onclick="VibeApp.playSongById(${entry.song.songId})" title="Play">
                                    <i class="fa-solid fa-play"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="glass-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                    <div>
                        <div class="section-header" style="margin-top:0;">
                            <h2 class="section-title"><i class="fa-solid fa-chart-column"></i> Weekly Listening Activity</h2>
                            <span class="genre-badge">${escapeHtml(ov.listeningPersonality || 'Curator')}</span>
                        </div>
                        <div style="height:190px;position:relative;">
                            <canvas id="homeWeeklyChart"></canvas>
                        </div>
                    </div>
                    <div style="padding-top:10px;border-top:1px solid var(--border-subtle);">
                        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.84rem;">
                            <span><strong>Daily Music Goal:</strong> ${formatTotalMinutes(todaySec)} / ${ov.dailyGoalMinutes || 15}m</span>
                            <button class="btn btn-sm btn-outline" onclick="VibeApp.openDailyGoalModal()">Edit Goal</button>
                        </div>
                        <div class="goal-progress-track">
                            <div class="goal-progress-fill" style="width:${goalPct}%"></div>
                        </div>
                        <div style="font-size:0.76rem;color:var(--text-muted);display:flex;justify-content:space-between;">
                            <span>${goalPct}% of today's target</span>
                            <span><i class="fa-solid fa-fire" style="color:var(--amber);"></i> ${ov.listeningStreakDays || 0}-day streak</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-compact-disc"></i> Your Favourite Mixes</h2>
                <button class="btn btn-sm btn-outline" onclick="VibeApp.navigateTo('playlists')">Manage Playlists</button>
            </div>
            <div class="card-grid">
                ${playlists.map((pl) => `
                    <article class="song-card" style="cursor:pointer;" onclick="VibePlaylists.selectPlaylist(${pl.playlistId});VibeApp.navigateTo('playlists');">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(pl.coverUrl || '/assets/covers/default-cover.svg')}" alt="${escapeHtml(pl.playlistName)}">
                            <button class="card-play-overlay" onclick="event.stopPropagation();VibePlaylists.playPlaylist(${pl.playlistId}, false);" title="Play Playlist">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div>
                            <div class="song-card-title">${escapeHtml(pl.playlistName)}</div>
                            <div class="song-card-artist">${pl.songCount} songs • ${formatTotalMinutes(pl.totalDuration)}</div>
                        </div>
                    </article>
                `).join('')}
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-face-smile-beam"></i> Made For Your Mood</h2>
                <span style="font-size:0.84rem;color:var(--text-muted);">Showing tracks for: <strong>${escapeHtml(this.state.selectedHomeMood)}</strong></span>
            </div>
            <div class="mood-grid">
                ${moods.map((m) => `
                    <button class="mood-card ${this.state.selectedHomeMood === m.name ? 'active' : ''}" onclick="VibeApp.selectHomeMood('${escapeHtml(m.name)}')">
                        <span class="mood-emoji">${m.emoji}</span>
                        <div class="mood-title">${m.name}</div>
                        <div class="mood-sub">${m.sub}</div>
                    </button>
                `).join('')}
            </div>
            <div class="card-grid" style="margin-top:16px;">
                ${moodRecs.slice(0, 4).map((rec) => `
                    <article class="song-card">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(rec.song.coverUrl)}" alt="${escapeHtml(rec.song.title)}">
                            <button class="card-play-overlay" onclick="VibeApp.playSongById(${rec.song.songId})">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div>
                            <div class="song-card-title">${escapeHtml(rec.song.title)}</div>
                            <div class="song-card-artist">${escapeHtml(rec.song.artist)}</div>
                        </div>
                        <div class="reason-pill">${escapeHtml(rec.reason)}</div>
                    </article>
                `).join('')}
            </div>
        `;

        this.renderHomeChart(weekly);
    },

    renderHomeChart(weekly) {
        const canvas = document.getElementById('homeWeeklyChart');
        if (!canvas || typeof Chart === 'undefined') return;
        if (this.homeChart) this.homeChart.destroy();
        this.homeChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: weekly.map((d) => d.dayLabel),
                datasets: [{
                    label: 'Songs Played',
                    data: weekly.map((d) => d.plays),
                    backgroundColor: 'rgba(139, 92, 246, 0.78)',
                    borderColor: '#38BDF8',
                    borderWidth: 1,
                    borderRadius: 7
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: '#94A3B8' }, grid: { display: false } },
                    y: { beginAtZero: true, ticks: { color: '#94A3B8', precision: 0 }, grid: { color: 'rgba(148,163,184,0.12)' } }
                },
                plugins: { legend: { display: false } }
            }
        });
    },

    async selectHomeMood(moodName) {
        this.state.selectedHomeMood = moodName;
        await this.renderHome();
    },

    async resumeListening() {
        const last = this.state.historyData?.peekLastPlayed || this.state.songs[0];
        if (!last) {
            showToast('No songs in your library yet.', 'error');
            return;
        }
        await VibePlayer.playSong(last, this.state.songs);
    },

    openDailyGoalModal() {
        const current = this.state.overview?.dailyGoalMinutes || 15;
        openModal('Set Daily Listening Goal', `
            <form id="goalForm" class="form-grid">
                <div class="form-field full">
                    <label for="goalMinutesInput">Daily Target (minutes)</label>
                    <input id="goalMinutesInput" type="number" min="1" max="600" class="input" value="${current}" required>
                </div>
                <div class="form-field full form-actions">
                    <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">Save Goal</button>
                </div>
            </form>
        `);
        document.getElementById('goalForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const mins = Number(document.getElementById('goalMinutesInput').value);
            try {
                await VibeApi.updateDailyGoal(mins);
                closeModal();
                showToast(`Daily goal set to ${mins} minutes`, 'success');
                await this.reloadAllData();
                await this.renderCurrentPage();
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    },

    // =========================================================================
    // 2. DISCOVER PAGE
    // =========================================================================
    async renderDiscover() {
        const container = document.getElementById('page-discover');
        const [recommendations, moodRecs, recentSongs, topArtists] = await Promise.all([
            VibeApi.getRecommendations(),
            VibeApi.getMoodRecommendations(this.state.selectedDiscoverMood),
            VibeApi.getSongs('recent'),
            VibeApi.getTopArtistsReport(6)
        ]);

        const trending = [...this.state.songs].sort((a, b) => (b.playCount || 0) - (a.playCount || 0)).slice(0, 4);
        const moods = ['Happy', 'Sad', 'Energetic', 'Relaxed', 'Focused', 'Romantic'];

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Discover Music</h1>
                    <p>Rule-based Java recommendation engine, trending tracks, artists, and mood collections.</p>
                </div>
                <button class="btn btn-glow" onclick="VibeApp.playSurprise()">
                    <i class="fa-solid fa-shuffle"></i> Surprise Me
                </button>
            </div>

            <div class="section-header" style="margin-top:0;">
                <h2 class="section-title"><i class="fa-solid fa-wand-magic-sparkles"></i> Recommended For You</h2>
            </div>
            <div class="card-grid">
                ${recommendations.slice(0, 4).map((rec) => `
                    <article class="song-card">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(rec.song.coverUrl)}" alt="${escapeHtml(rec.song.title)}">
                            <button class="card-play-overlay" onclick="VibeApp.playSongById(${rec.song.songId})">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div>
                            <div class="song-card-title">${escapeHtml(rec.song.title)}</div>
                            <div class="song-card-artist">${escapeHtml(rec.song.artist)} • ${escapeHtml(rec.song.genre)}</div>
                        </div>
                        <div class="reason-pill">${escapeHtml(rec.reason)}</div>
                    </article>
                `).join('')}
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-face-laugh-beam"></i> Mood-Based Music Selector</h2>
            </div>
            <div class="chip-group" style="margin-bottom:14px;">
                ${moods.map((m) => `
                    <button class="chip ${this.state.selectedDiscoverMood === m ? 'active' : ''}" onclick="VibeApp.selectDiscoverMood('${m}')">
                        ${m}
                    </button>
                `).join('')}
            </div>
            <div class="card-grid">
                ${moodRecs.slice(0, 4).map((rec) => `
                    <article class="song-card">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(rec.song.coverUrl)}" alt="${escapeHtml(rec.song.title)}">
                            <button class="card-play-overlay" onclick="VibeApp.playSongById(${rec.song.songId})">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div>
                            <div class="song-card-title">${escapeHtml(rec.song.title)}</div>
                            <div class="song-card-artist">${escapeHtml(rec.song.artist)}</div>
                        </div>
                        <div class="song-card-footer">
                            <span class="genre-badge">${escapeHtml(rec.song.mood)}</span>
                            <span style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(rec.ruleTag)}</span>
                        </div>
                    </article>
                `).join('')}
            </div>

            <div class="dashboard-grid" style="margin-top:26px;">
                <div class="glass-card">
                    <h2 class="section-title" style="margin-bottom:12px;"><i class="fa-solid fa-fire"></i> Trending Songs</h2>
                    <div class="track-list">
                        ${trending.map((s, i) => `
                            <div class="track-row">
                                <span style="width:22px;font-weight:700;color:var(--neon-blue);">${i + 1}</span>
                                <img src="${escapeHtml(s.coverUrl)}" class="track-thumb" alt="">
                                <div class="track-info">
                                    <div class="track-title">${escapeHtml(s.title)}</div>
                                    <div class="track-sub">${escapeHtml(s.artist)} • ${s.playCount} plays</div>
                                </div>
                                <button class="icon-btn" onclick="VibeApp.playSongById(${s.songId})"><i class="fa-solid fa-play"></i></button>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="glass-card">
                    <h2 class="section-title" style="margin-bottom:12px;"><i class="fa-solid fa-microphone-lines"></i> Popular Artists</h2>
                    <div class="track-list">
                        ${topArtists.map((a) => `
                            <div class="track-row">
                                <div class="user-avatar" style="width:40px;height:40px;"><i class="fa-solid fa-user"></i></div>
                                <div class="track-info">
                                    <div class="track-title">${escapeHtml(a.artist)}</div>
                                    <div class="track-sub">${a.songCount} track(s) • ${a.totalPlays} total plays</div>
                                </div>
                                <button class="btn btn-sm btn-outline" onclick="VibeLibrary.searchQuery='${escapeHtml(a.artist)}';VibeApp.navigateTo('library');">Explore</button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-sparkles"></i> Recently Added Songs</h2>
            </div>
            <div class="card-grid">
                ${recentSongs.slice(0, 4).map((s) => `
                    <article class="song-card">
                        <div class="song-cover-wrap">
                            <img src="${escapeHtml(s.coverUrl)}" alt="${escapeHtml(s.title)}">
                            <button class="card-play-overlay" onclick="VibeApp.playSongById(${s.songId})">
                                <i class="fa-solid fa-play"></i>
                            </button>
                        </div>
                        <div class="song-card-title">${escapeHtml(s.title)}</div>
                        <div class="song-card-artist">${escapeHtml(s.artist)}</div>
                    </article>
                `).join('')}
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-layer-group"></i> Genre Collections (Enum)</h2>
            </div>
            <div class="mood-grid">
                ${this.state.genres.map((g) => `
                    <button class="mood-card" style="border-color:${g.accentColor}44;" onclick="VibeLibrary.setGenre('${g.name}');VibeApp.navigateTo('library');">
                        <div class="mood-title" style="color:${g.accentColor};">${escapeHtml(g.displayName)}</div>
                        <div class="mood-sub">${escapeHtml(g.description)}</div>
                    </button>
                `).join('')}
            </div>
        `;
    },

    async selectDiscoverMood(mood) {
        this.state.selectedDiscoverMood = mood;
        await this.renderDiscover();
    },

    // =========================================================================
    // 5. FAVOURITES PAGE
    // =========================================================================
    async renderFavourites() {
        const container = document.getElementById('page-favourites');
        const favs = await VibeApi.getFavourites(this.state.favSearchQuery);

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Favourite Songs</h1>
                    <p>Your starred tracks persisted in MySQL across restarts.</p>
                </div>
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                    <input id="favSearchInput" type="text" class="input" style="width:240px;" placeholder="Search favourites..." value="${escapeHtml(this.state.favSearchQuery)}">
                    <button class="btn btn-primary" onclick="VibeApp.playAllFavourites()" ${favs.length === 0 ? 'disabled' : ''}>
                        <i class="fa-solid fa-play"></i> Play Favourites
                    </button>
                </div>
            </div>

            ${favs.length === 0 ? `
                <div class="empty-state">
                    <i class="fa-solid fa-heart-crack"></i>
                    <h3>No favourite songs found</h3>
                    <p>Click the heart icon on any song in your Music Library to save it here.</p>
                </div>
            ` : `
                <div class="card-grid">
                    ${favs.map((song) => `
                        <article class="song-card">
                            <div class="song-cover-wrap">
                                <img src="${escapeHtml(song.coverUrl)}" alt="${escapeHtml(song.title)}">
                                <button class="card-play-overlay" onclick="VibeApp.playSongById(${song.songId}, 'favourites')">
                                    <i class="fa-solid fa-play"></i>
                                </button>
                            </div>
                            <div>
                                <div class="song-card-title">${escapeHtml(song.title)}</div>
                                <div class="song-card-artist">${escapeHtml(song.artist)} • ${escapeHtml(song.album)}</div>
                            </div>
                            <div class="song-card-footer">
                                <span class="genre-badge">${escapeHtml(song.genre)}</span>
                                <div class="table-actions">
                                    <button class="icon-btn" title="Add to Playlist" onclick="VibePlaylists.openAddToPlaylistModal(${song.songId})">
                                        <i class="fa-solid fa-folder-plus"></i>
                                    </button>
                                    <button class="icon-btn liked" title="Remove from Favourites" onclick="VibeApp.toggleFavourite(${song.songId})">
                                        <i class="fa-solid fa-heart"></i>
                                    </button>
                                </div>
                            </div>
                        </article>
                    `).join('')}
                </div>
            `}
        `;

        document.getElementById('favSearchInput').addEventListener('input', (e) => {
            this.state.favSearchQuery = e.target.value;
            this.renderFavourites();
        });
    },

    async playAllFavourites() {
        const favs = this.state.favourites;
        if (favs.length > 0) {
            await VibePlayer.playSong(favs[0], favs);
        }
    },

    // =========================================================================
    // 6. RECENTLY PLAYED & JAVA STACK<SONG>
    // =========================================================================
    async renderRecentlyPlayed() {
        const container = document.getElementById('page-recent');
        const history = await VibeApi.getPlaybackHistory();
        this.state.historyData = history;

        const entries = history.entries || [];
        const stackSongs = history.stackSongs || [];

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Recently Played</h1>
                    <p>Managed by Java's <code>Stack&lt;Song&gt;</code> in <code>PlaybackHistory.java</code> and persisted in MySQL.</p>
                </div>
                <button class="btn btn-danger" onclick="VibeApp.undoLastPlayed()" ${history.isEmpty ? 'disabled' : ''}>
                    <i class="fa-solid fa-rotate-left"></i> Undo Last Played (Stack Pop)
                </button>
            </div>

            <div class="dashboard-grid">
                <div class="glass-card">
                    <h2 class="section-title" style="margin-bottom:14px;">
                        <i class="fa-solid fa-clock-rotate-left"></i> Playback Timeline (${entries.length})
                    </h2>
                    ${entries.length === 0 ? `
                        <div class="empty-state">
                            <i class="fa-solid fa-clock"></i>
                            <h3>History is empty</h3>
                            <p>Play any song to push it onto the Stack and record its timestamp.</p>
                        </div>
                    ` : `
                        <div class="track-list">
                            ${entries.map((entry) => `
                                <div class="track-row">
                                    <img src="${escapeHtml(entry.song.coverUrl)}" class="track-thumb" alt="">
                                    <div class="track-info">
                                        <div class="track-title">${escapeHtml(entry.song.title)}</div>
                                        <div class="track-sub">${escapeHtml(entry.song.artist)} • ${escapeHtml(entry.song.album)}</div>
                                    </div>
                                    <div style="text-align:right;font-size:0.76rem;color:var(--text-muted);margin-right:8px;">
                                        <div>${formatTimestamp(entry.playedAt)}</div>
                                        <div>${entry.song.playCount} plays</div>
                                    </div>
                                    <button class="icon-btn" onclick="VibeApp.playSongById(${entry.song.songId})" title="Play Again">
                                        <i class="fa-solid fa-play"></i>
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>

                <div class="glass-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                        <h2 class="section-title"><i class="fa-solid fa-layer-group"></i> Java Stack&lt;Song&gt; Live View</h2>
                        <span class="genre-badge">Size: ${history.stackSize || 0}</span>
                    </div>
                    <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:12px;">
                        LIFO Order: Playing a song calls <code>pushSong()</code>; clicking Undo calls <code>popSong()</code>.
                    </p>
                    <div class="stack-visualizer">
                        ${stackSongs.length === 0 ? `<div class="empty-state"><p>Stack isEmpty() == true</p></div>` : stackSongs.slice(0, 10).map((s, idx) => `
                            <div class="stack-item ${idx === 0 ? 'top' : ''}">
                                <div>
                                    <div style="font-weight:600;font-size:0.88rem;">${escapeHtml(s.title)}</div>
                                    <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(s.artist)}</div>
                                </div>
                                ${idx === 0 ? '<span class="stack-badge">TOP (peek)</span>' : `<span style="font-size:0.74rem;color:var(--text-muted);">#${stackSongs.length - idx}</span>`}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    async undoLastPlayed() {
        try {
            const res = await VibeApi.undoLastPlayed();
            showToast(res.message || 'Popped last played song from Stack!', 'success');
            await this.reloadAllData();
            await this.renderRecentlyPlayed();
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    // =========================================================================
    // 9. ABOUT PROJECT PAGE
    // =========================================================================
    async renderAbout() {
        const container = document.getElementById('page-about');
        const about = await VibeApi.getAbout();

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>${escapeHtml(about.projectName)}</h1>
                    <p>${escapeHtml(about.projectType)} — ${escapeHtml(about.tagline)}</p>
                </div>
            </div>

            <div class="glass-card" style="margin-bottom:22px;">
                <h2 class="section-title"><i class="fa-solid fa-sitemap"></i> Layered System Architecture</h2>
                <p style="color:var(--text-muted);font-size:0.88rem;margin-top:6px;">
                    Clean separation of concerns across presentation, REST APIs, business logic, JDBC data access, and MySQL persistence:
                </p>
                <div class="arch-flow">
                    ${(about.architectureFlow || []).map((node, i) => `
                        <div class="arch-node">${escapeHtml(node)}</div>
                        ${i < about.architectureFlow.length - 1 ? '<i class="fa-solid fa-arrow-right arch-arrow"></i>' : ''}
                    `).join('')}
                </div>
                <div class="chip-group" style="margin-top:12px;">
                    ${(about.technologies || []).map((t) => `<span class="genre-badge">${escapeHtml(t)}</span>`).join('')}
                </div>
            </div>

            <div class="section-header">
                <h2 class="section-title"><i class="fa-brands fa-java"></i> Java Concepts in Action</h2>
            </div>
            <div class="charts-grid">
                ${(about.javaConcepts || []).map((item) => `
                    <div class="glass-card">
                        <h3 style="color:var(--neon-blue);margin-bottom:6px;">${escapeHtml(item.concept)}</h3>
                        <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:10px;word-break:break-all;">
                            <i class="fa-solid fa-file-code"></i> <code>${escapeHtml(item.file)}</code>
                        </div>
                        <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.55;">
                            ${escapeHtml(item.summary)}
                        </p>
                    </div>
                `).join('')}
            </div>
        `;
    }
};

document.addEventListener('DOMContentLoaded', () => VibeApp.init());
