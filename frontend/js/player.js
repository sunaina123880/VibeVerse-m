// =============================================================================
// VibeVerse - Persistent HTML5 Audio Player & Polymorphic Backend Sync
// =============================================================================

const VibePlayer = {
    audio: null,
    queue: [],
    currentIndex: -1,
    currentSong: null,
    isPlaying: false,
    isShuffle: false,
    repeatMode: 'off', // 'off' | 'playlist' | 'song'
    playerInfo: null,

    init() {
        this.audio = document.getElementById('htmlAudio');
        this.audio.volume = 0.85;

        document.getElementById('bpPlayPauseBtn').addEventListener('click', () => this.togglePlayPause());
        document.getElementById('bpNextBtn').addEventListener('click', () => this.next());
        document.getElementById('bpPrevBtn').addEventListener('click', () => this.previous());
        document.getElementById('bpShuffleBtn').addEventListener('click', () => this.toggleShuffle());
        document.getElementById('bpRepeatBtn').addEventListener('click', () => this.cycleRepeat());
        document.getElementById('bpMuteBtn').addEventListener('click', () => this.toggleMute());
        document.getElementById('bpFavBtn').addEventListener('click', () => this.toggleCurrentFavourite());
        document.getElementById('bpModeBadge').addEventListener('click', () => this.togglePolymorphicMode());
        document.getElementById('bpExpandBtn').addEventListener('click', () => VibeApp.navigateTo('player'));

        document.getElementById('audioErrorSkipBtn').addEventListener('click', () => {
            this.hideAudioError();
            this.next();
        });
        document.getElementById('audioErrorDismissBtn').addEventListener('click', () => this.hideAudioError());

        const progressBar = document.getElementById('bpProgressBar');
        progressBar.addEventListener('input', (e) => {
            if (this.audio.duration && !Number.isNaN(this.audio.duration)) {
                this.audio.currentTime = (Number(e.target.value) / 100) * this.audio.duration;
            }
        });

        const volumeSlider = document.getElementById('bpVolumeSlider');
        volumeSlider.addEventListener('input', (e) => {
            this.audio.volume = Number(e.target.value);
            this.audio.muted = this.audio.volume === 0;
            this.updateVolumeIcon();
        });

        this.audio.addEventListener('timeupdate', () => this.syncProgressUI());
        this.audio.addEventListener('loadedmetadata', () => this.syncProgressUI());
        this.audio.addEventListener('ended', () => this.handleTrackEnded());
        this.audio.addEventListener('error', () => {
            if (this.currentSong) {
                this.isPlaying = false;
                this.updateButtonsUI();
                this.showAudioError(`Unable to play "${this.currentSong.title}". Check the audio URL or skip to the next song.`);
            }
        });
    },

    setQueue(songs, startIndex = 0) {
        if (!Array.isArray(songs) || songs.length === 0) return;
        this.queue = [...songs];
        this.currentIndex = Math.max(0, Math.min(startIndex, this.queue.length - 1));
    },

    async playSong(song, customQueue = null) {
        if (!song) return;
        this.hideAudioError();

        if (Array.isArray(customQueue) && customQueue.length > 0) {
            const idx = customQueue.findIndex((s) => s.songId === song.songId);
            this.setQueue(customQueue, idx >= 0 ? idx : 0);
        } else if (this.queue.length === 0) {
            this.setQueue(VibeApp.state.songs, VibeApp.state.songs.findIndex((s) => s.songId === song.songId));
        } else {
            const existingIdx = this.queue.findIndex((s) => s.songId === song.songId);
            if (existingIdx >= 0) {
                this.currentIndex = existingIdx;
            } else {
                this.queue.push(song);
                this.currentIndex = this.queue.length - 1;
            }
        }

        this.currentSong = song;
        this.updateBottomBarTrackUI();

        this.audio.src = song.audioUrl;
        try {
            await this.audio.play();
            this.isPlaying = true;
        } catch (err) {
            // Browser autoplay restriction or invalid URL fallback
            this.isPlaying = false;
            if (err && err.name !== 'AbortError') {
                this.showAudioError(`Playback issue for "${song.title}": ${err.message}`);
            }
        }

        try {
            const playerState = await VibeApi.playSong(song.songId);
            this.playerInfo = playerState;
            if (playerState.currentSong) {
                this.currentSong = playerState.currentSong;
            }
            this.updateBottomBarTrackUI();
            this.updateButtonsUI();
            await VibeApp.refreshAfterPlayback();
        } catch (apiErr) {
            showToast(apiErr.message, 'error');
        }
    },

    async togglePlayPause() {
        if (!this.currentSong) {
            if (VibeApp.state.songs.length > 0) {
                await this.playSong(VibeApp.state.songs[0], VibeApp.state.songs);
            } else {
                showToast('No songs available to play.', 'error');
            }
            return;
        }

        if (this.isPlaying) {
            this.audio.pause();
            this.isPlaying = false;
            try {
                this.playerInfo = await VibeApi.pauseSong();
            } catch (_) { /* ignore */ }
            this.updateButtonsUI();
            this.renderPlayerPageIfActive();
        } else {
            if (!this.audio.src) {
                await this.playSong(this.currentSong, this.queue);
                return;
            }
            try {
                await this.audio.play();
                this.isPlaying = true;
                this.updateButtonsUI();
                this.renderPlayerPageIfActive();
            } catch (err) {
                this.showAudioError(`Cannot resume "${this.currentSong.title}": ${err.message}`);
            }
        }
    },

    async next() {
        if (this.queue.length === 0) {
            this.queue = [...VibeApp.state.songs];
        }
        if (this.queue.length === 0) return;

        let nextIdx;
        if (this.isShuffle && this.queue.length > 1) {
            do {
                nextIdx = Math.floor(Math.random() * this.queue.length);
            } while (nextIdx === this.currentIndex);
        } else {
            nextIdx = (this.currentIndex + 1) % this.queue.length;
        }
        this.currentIndex = nextIdx;
        await this.playSong(this.queue[nextIdx], this.queue);
    },

    async previous() {
        if (this.audio.currentTime > 3) {
            this.audio.currentTime = 0;
            return;
        }
        if (this.queue.length === 0) {
            this.queue = [...VibeApp.state.songs];
        }
        if (this.queue.length === 0) return;

        const prevIdx = (this.currentIndex - 1 + this.queue.length) % this.queue.length;
        this.currentIndex = prevIdx;
        await this.playSong(this.queue[prevIdx], this.queue);
    },

    async handleTrackEnded() {
        if (this.repeatMode === 'song') {
            this.audio.currentTime = 0;
            await this.audio.play();
            return;
        }
        if (this.repeatMode === 'playlist' || this.currentIndex < this.queue.length - 1 || this.isShuffle) {
            await this.next();
        } else {
            this.isPlaying = false;
            this.updateButtonsUI();
            this.renderPlayerPageIfActive();
        }
    },

    toggleShuffle() {
        this.isShuffle = !this.isShuffle;
        document.getElementById('bpShuffleBtn').classList.toggle('toggle-on', this.isShuffle);
        showToast(this.isShuffle ? 'Shuffle enabled' : 'Shuffle disabled');
        this.renderPlayerPageIfActive();
    },

    cycleRepeat() {
        const modes = ['off', 'playlist', 'song'];
        const nextMode = modes[(modes.indexOf(this.repeatMode) + 1) % modes.length];
        this.repeatMode = nextMode;
        const btn = document.getElementById('bpRepeatBtn');
        btn.classList.toggle('toggle-on', nextMode !== 'off');
        btn.title = `Repeat Mode: ${nextMode.toUpperCase()}`;
        btn.innerHTML = nextMode === 'song'
            ? '<i class="fa-solid fa-repeat"></i><sup style="font-size:9px;margin-left:1px;">1</sup>'
            : '<i class="fa-solid fa-repeat"></i>';
        showToast(`Repeat: ${nextMode === 'off' ? 'Off' : nextMode === 'playlist' ? 'Playlist' : 'Current Song'}`);
        this.renderPlayerPageIfActive();
    },

    toggleMute() {
        this.audio.muted = !this.audio.muted;
        this.updateVolumeIcon();
    },

    updateVolumeIcon() {
        const icon = document.querySelector('#bpMuteBtn i');
        if (!icon) return;
        if (this.audio.muted || this.audio.volume === 0) {
            icon.className = 'fa-solid fa-volume-xmark';
        } else if (this.audio.volume < 0.5) {
            icon.className = 'fa-solid fa-volume-low';
        } else {
            icon.className = 'fa-solid fa-volume-high';
        }
    },

    async toggleCurrentFavourite() {
        if (!this.currentSong) return;
        await VibeApp.toggleFavourite(this.currentSong.songId);
        const updated = VibeApp.state.songs.find((s) => s.songId === this.currentSong.songId);
        if (updated) {
            this.currentSong = updated;
            this.updateBottomBarTrackUI();
            this.renderPlayerPageIfActive();
        }
    },

    async togglePolymorphicMode(explicitMode = null) {
        const currentMode = this.playerInfo?.mode || 'PREMIUM';
        const targetMode = explicitMode || (currentMode === 'PREMIUM' ? 'STANDARD' : 'PREMIUM');
        try {
            this.playerInfo = await VibeApi.switchPlayerMode(targetMode);
            this.updateButtonsUI();
            this.renderPlayerPageIfActive();
            showToast(`Switched runtime player to ${this.playerInfo.playerClass} (${this.playerInfo.audioQuality})`, 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    },

    syncFromBackend(info) {
        this.playerInfo = info;
        if (info && info.currentSong && !this.currentSong) {
            this.currentSong = info.currentSong;
            this.audio.src = info.currentSong.audioUrl;
        }
        this.updateBottomBarTrackUI();
        this.updateButtonsUI();
    },

    updateBottomBarTrackUI() {
        const cover = document.getElementById('bpCover');
        const title = document.getElementById('bpTitle');
        const artist = document.getElementById('bpArtist');
        const favBtn = document.getElementById('bpFavBtn');
        const durEl = document.getElementById('bpDuration');

        if (!this.currentSong) {
            cover.src = '/assets/covers/default-cover.svg';
            title.textContent = 'Select a track to play';
            artist.textContent = 'VibeVerse Audio Engine';
            durEl.textContent = '0:00';
            return;
        }

        cover.src = this.currentSong.coverUrl || '/assets/covers/default-cover.svg';
        title.textContent = this.currentSong.title;
        artist.textContent = `${this.currentSong.artist} • ${this.currentSong.album}`;
        durEl.textContent = formatDuration(this.currentSong.duration);

        const isFav = Boolean(this.currentSong.favourite);
        favBtn.classList.toggle('liked', isFav);
        favBtn.innerHTML = isFav
            ? '<i class="fa-solid fa-heart"></i>'
            : '<i class="fa-regular fa-heart"></i>';
    },

    updateButtonsUI() {
        const playBtn = document.getElementById('bpPlayPauseBtn');
        playBtn.innerHTML = this.isPlaying
            ? '<i class="fa-solid fa-pause"></i>'
            : '<i class="fa-solid fa-play"></i>';

        const mode = this.playerInfo?.mode || 'PREMIUM';
        const modeBadge = document.getElementById('bpModeBadge');
        modeBadge.innerHTML = mode === 'PREMIUM'
            ? '<i class="fa-solid fa-wand-magic-sparkles"></i><span>PremiumPlayer Hi-Fi</span>'
            : '<i class="fa-solid fa-headphones"></i><span>AudioPlayer Std</span>';
    },

    syncProgressUI() {
        const current = this.audio.currentTime || 0;
        const duration = (this.audio.duration && !Number.isNaN(this.audio.duration))
            ? this.audio.duration
            : (this.currentSong ? this.currentSong.duration : 0);

        document.getElementById('bpCurrentTime').textContent = formatDuration(current);
        document.getElementById('bpDuration').textContent = formatDuration(duration);
        const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;
        document.getElementById('bpProgressBar').value = pct;

        const stageCurrent = document.getElementById('stageCurrentTime');
        const stageProgress = document.getElementById('stageProgressBar');
        if (stageCurrent) stageCurrent.textContent = formatDuration(current);
        if (stageProgress) stageProgress.value = pct;
    },

    showAudioError(msg) {
        document.getElementById('audioErrorMsg').textContent = msg;
        document.getElementById('audioErrorBanner').classList.remove('hidden');
    },

    hideAudioError() {
        document.getElementById('audioErrorBanner').classList.add('hidden');
    },

    renderPlayerPageIfActive() {
        if (VibeApp.state.currentPage === 'player') {
            this.renderPlayerPage();
        }
    },

    renderPlayerPage() {
        const container = document.getElementById('page-player');
        const song = this.currentSong || VibeApp.state.songs[0] || null;
        const info = this.playerInfo || {
            playerClass: 'PremiumPlayer',
            mode: 'PREMIUM',
            audioQuality: '320 kbps Hi-Fi Lossless',
            equalizer: 'Studio Reference AI',
            spatialAudio: true,
            crossfadeSeconds: 4,
            lastActionMessage: 'Ready to play'
        };
        const queue = this.queue.length > 0 ? this.queue : VibeApp.state.songs;

        container.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Immersive Music Player</h1>
                    <p>Powered by HTML5 Audio API &amp; Java Runtime Polymorphism (<code>MusicPlayer</code>)</p>
                </div>
                <div class="chip-group">
                    <button class="chip ${info.mode === 'STANDARD' ? 'active' : ''}" onclick="VibePlayer.togglePolymorphicMode('STANDARD')">
                        <i class="fa-solid fa-headphones"></i> AudioPlayer (Standard)
                    </button>
                    <button class="chip ${info.mode === 'PREMIUM' ? 'active' : ''}" onclick="VibePlayer.togglePolymorphicMode('PREMIUM')">
                        <i class="fa-solid fa-wand-magic-sparkles"></i> PremiumPlayer (Hi-Fi)
                    </button>
                </div>
            </div>

            <div class="player-showcase">
                <div class="now-playing-stage">
                    <img src="${escapeHtml(song ? song.coverUrl : '/assets/covers/default-cover.svg')}"
                         alt="Now Playing Cover"
                         class="stage-cover ${this.isPlaying ? 'spinning' : ''}">
                    <div class="eq-bars ${this.isPlaying ? 'active' : ''}">
                        <span></span><span></span><span></span><span></span><span></span>
                    </div>
                    <h2 style="font-size:1.45rem;margin-top:6px;">${escapeHtml(song ? song.title : 'No Track Loaded')}</h2>
                    <p style="color:var(--text-secondary);margin-bottom:14px;">
                        ${song ? `${escapeHtml(song.artist)} — ${escapeHtml(song.album)}` : 'Choose any song from the queue'}
                    </p>
                    <div class="player-progress-row" style="margin-bottom:14px;">
                        <span id="stageCurrentTime" class="time-label">${formatDuration(this.audio.currentTime)}</span>
                        <input id="stageProgressBar" type="range" min="0" max="100" value="${document.getElementById('bpProgressBar').value}" step="0.1" class="range-slider">
                        <span class="time-label">${formatDuration(song ? song.duration : 0)}</span>
                    </div>
                    <div class="player-buttons" style="gap:16px;">
                        <button class="icon-btn ${this.isShuffle ? 'toggle-on' : ''}" onclick="VibePlayer.toggleShuffle()" title="Shuffle">
                            <i class="fa-solid fa-shuffle"></i>
                        </button>
                        <button class="icon-btn" onclick="VibePlayer.previous()" title="Previous">
                            <i class="fa-solid fa-backward-step"></i>
                        </button>
                        <button class="play-circle-btn" style="width:52px;height:52px;font-size:1.15rem;" onclick="VibePlayer.togglePlayPause()">
                            <i class="fa-solid ${this.isPlaying ? 'fa-pause' : 'fa-play'}"></i>
                        </button>
                        <button class="icon-btn" onclick="VibePlayer.next()" title="Next">
                            <i class="fa-solid fa-forward-step"></i>
                        </button>
                        <button class="icon-btn ${this.repeatMode !== 'off' ? 'toggle-on' : ''}" onclick="VibePlayer.cycleRepeat()" title="Repeat">
                            <i class="fa-solid fa-repeat"></i>
                        </button>
                    </div>

                    <div class="polymorphism-box">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <strong style="color:var(--neon-blue);font-size:0.86rem;">
                                <i class="fa-solid fa-code-branch"></i> Dynamic Dispatch: ${escapeHtml(info.playerClass)}
                            </strong>
                            <span class="genre-badge">${escapeHtml(info.mode)}</span>
                        </div>
                        <div style="font-size:0.82rem;color:var(--text-muted);display:grid;gap:4px;">
                            <div><strong>Audio Quality:</strong> ${escapeHtml(info.audioQuality)}</div>
                            <div><strong>Equalizer:</strong> ${escapeHtml(info.equalizer)}</div>
                            <div><strong>Spatial 3D Audio:</strong> ${info.spatialAudio ? 'Enabled' : 'Disabled'} | <strong>Crossfade:</strong> ${info.crossfadeSeconds || 0}s</div>
                            <div><strong>Backend Output:</strong> ${escapeHtml(info.lastActionMessage || '')}</div>
                        </div>
                    </div>
                </div>

                <div class="glass-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                        <h3 class="section-title"><i class="fa-solid fa-bars-staggered"></i> Up Next Queue (${queue.length})</h3>
                        <button class="btn btn-sm btn-outline" onclick="VibeApp.playSurprise()">
                            <i class="fa-solid fa-shuffle"></i> Surprise Me
                        </button>
                    </div>
                    <div class="track-list" style="max-height:470px;overflow-y:auto;">
                        ${queue.map((qSong, idx) => {
                            const active = this.currentSong && this.currentSong.songId === qSong.songId;
                            return `
                                <div class="track-row ${active ? 'playing' : ''}">
                                    <span style="width:22px;color:var(--text-muted);font-size:0.8rem;">${idx + 1}</span>
                                    <img src="${escapeHtml(qSong.coverUrl)}" alt="${escapeHtml(qSong.title)}" class="track-thumb">
                                    <div class="track-info">
                                        <div class="track-title">${escapeHtml(qSong.title)}</div>
                                        <div class="track-sub">${escapeHtml(qSong.artist)} • ${escapeHtml(qSong.genre)}</div>
                                    </div>
                                    <span class="time-label">${formatDuration(qSong.duration)}</span>
                                    <button class="icon-btn" onclick="VibeApp.playSongById(${qSong.songId}, 'queue')" title="Play">
                                        <i class="fa-solid ${active && this.isPlaying ? 'fa-volume-high' : 'fa-play'}"></i>
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;

        const stageSlider = document.getElementById('stageProgressBar');
        if (stageSlider) {
            stageSlider.addEventListener('input', (e) => {
                if (this.audio.duration && !Number.isNaN(this.audio.duration)) {
                    this.audio.currentTime = (Number(e.target.value) / 100) * this.audio.duration;
                }
            });
        }
    }
};
