package com.vibeverse.player;

import com.vibeverse.model.Song;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Parent class representing a generic VibeVerse music player.
 * Subclasses (AudioPlayer and PremiumPlayer) override playback methods to
 * demonstrate inheritance and runtime polymorphism (dynamic method dispatch).
 */
public class MusicPlayer {

    protected Song currentSong;
    protected boolean playing;
    protected List<Song> queue = new ArrayList<>();
    protected int currentIndex = -1;
    protected String lastActionMessage = "Player initialized";

    public MusicPlayer() {
    }

    public void setQueue(List<Song> songs, int startIndex) {
        this.queue = songs != null ? new ArrayList<>(songs) : new ArrayList<>();
        if (this.queue.isEmpty()) {
            this.currentIndex = -1;
            this.currentSong = null;
        } else {
            this.currentIndex = Math.max(0, Math.min(startIndex, this.queue.size() - 1));
            this.currentSong = this.queue.get(this.currentIndex);
        }
    }

    public void setCurrentSong(Song song) {
        this.currentSong = song;
        if (song != null && !queue.isEmpty()) {
            for (int i = 0; i < queue.size(); i++) {
                if (queue.get(i).getSongId() != null && queue.get(i).getSongId().equals(song.getSongId())) {
                    this.currentIndex = i;
                    break;
                }
            }
        }
    }

    /**
     * Starts or resumes playback of the current song.
     */
    public String playSong() {
        if (currentSong == null) {
            this.playing = false;
            this.lastActionMessage = "No track loaded in MusicPlayer";
            return this.lastActionMessage;
        }
        this.playing = true;
        this.lastActionMessage = "MusicPlayer playing: " + currentSong.getTitle() + " by " + currentSong.getArtist();
        return this.lastActionMessage;
    }

    /**
     * Convenience overload to load a specific song and dispatch polymorphic playSong().
     */
    public String playSong(Song song) {
        setCurrentSong(song);
        return playSong();
    }

    /**
     * Pauses current playback.
     */
    public String pauseSong() {
        this.playing = false;
        this.lastActionMessage = currentSong != null
                ? "MusicPlayer paused: " + currentSong.getTitle()
                : "MusicPlayer paused";
        return this.lastActionMessage;
    }

    /**
     * Advances to the next song in the playback queue.
     */
    public Song nextSong() {
        if (queue.isEmpty()) {
            return currentSong;
        }
        currentIndex = (currentIndex + 1) % queue.size();
        currentSong = queue.get(currentIndex);
        playSong();
        return currentSong;
    }

    /**
     * Moves to the previous song in the playback queue.
     */
    public Song previousSong() {
        if (queue.isEmpty()) {
            return currentSong;
        }
        currentIndex = (currentIndex - 1 + queue.size()) % queue.size();
        currentSong = queue.get(currentIndex);
        playSong();
        return currentSong;
    }

    /**
     * Returns structured metadata describing the active player implementation.
     */
    public Map<String, Object> displayPlayerInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("playerClass", this.getClass().getSimpleName());
        info.put("mode", "BASE");
        info.put("audioQuality", "Standard PCM");
        info.put("equalizer", "Flat");
        info.put("spatialAudio", false);
        info.put("crossfadeSeconds", 0);
        info.put("playing", playing);
        info.put("currentSong", currentSong);
        info.put("lastActionMessage", lastActionMessage);
        return info;
    }

    public Song getCurrentSong() {
        return currentSong;
    }

    public boolean isPlaying() {
        return playing;
    }

    public List<Song> getQueue() {
        return queue;
    }

    public int getCurrentIndex() {
        return currentIndex;
    }

    public String getLastActionMessage() {
        return lastActionMessage;
    }
}
