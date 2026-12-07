package com.vibeverse.player;

import com.vibeverse.model.Song;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Standard AudioPlayer subclass extending MusicPlayer.
 * Provides standard 128 kbps stereo playback with balanced EQ.
 */
public class AudioPlayer extends MusicPlayer {

    private static final String BITRATE = "128 kbps Stereo";
    private static final String EQ_PRESET = "Balanced Standard";

    public AudioPlayer() {
        super();
    }

    @Override
    public String playSong() {
        if (currentSong == null) {
            this.playing = false;
            this.lastActionMessage = "[AudioPlayer] No song selected for standard playback.";
            return this.lastActionMessage;
        }
        this.playing = true;
        this.lastActionMessage = "[AudioPlayer - " + BITRATE + "] Playing \""
                + currentSong.getTitle() + "\" by " + currentSong.getArtist();
        return this.lastActionMessage;
    }

    @Override
    public String pauseSong() {
        this.playing = false;
        this.lastActionMessage = currentSong != null
                ? "[AudioPlayer] Paused \"" + currentSong.getTitle() + "\""
                : "[AudioPlayer] Playback paused";
        return this.lastActionMessage;
    }

    @Override
    public Song nextSong() {
        Song next = super.nextSong();
        if (next != null) {
            this.lastActionMessage = "[AudioPlayer] Skipped to next track: \"" + next.getTitle() + "\"";
        }
        return next;
    }

    @Override
    public Song previousSong() {
        Song prev = super.previousSong();
        if (prev != null) {
            this.lastActionMessage = "[AudioPlayer] Returned to previous track: \"" + prev.getTitle() + "\"";
        }
        return prev;
    }

    @Override
    public Map<String, Object> displayPlayerInfo() {
        Map<String, Object> info = new LinkedHashMap<>(super.displayPlayerInfo());
        info.put("playerClass", "AudioPlayer");
        info.put("mode", "STANDARD");
        info.put("displayName", "Standard AudioPlayer");
        info.put("audioQuality", BITRATE);
        info.put("equalizer", EQ_PRESET);
        info.put("spatialAudio", false);
        info.put("crossfadeSeconds", 0);
        info.put("features", new String[]{"Standard Stereo Stream", "Balanced Equalizer", "Gapless Queue"});
        return info;
    }
}
