package com.vibeverse.player;

import com.vibeverse.model.Song;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Enhanced PremiumPlayer subclass extending MusicPlayer.
 * Demonstrates runtime polymorphism with Hi-Fi lossless audio, spatial 3D sound,
 * dynamic mood-aware EQ, and smooth crossfade transitions.
 */
public class PremiumPlayer extends MusicPlayer {

    private static final String BITRATE = "320 kbps Hi-Fi Lossless";
    private static final int CROSSFADE_SECONDS = 4;

    public PremiumPlayer() {
        super();
    }

    private String resolveDynamicEq() {
        if (currentSong == null || currentSong.getGenre() == null) {
            return "Studio Reference AI";
        }
        return switch (currentSong.getGenre()) {
            case POP, KPOP -> "Crystal Vocal & Synth Boost";
            case ROCK -> "Electric Punch & Guitar Clarity";
            case CLASSICAL -> "Concert Hall Acoustics";
            case JAZZ -> "Warm Tube & Brass Stage";
            case HIPHOP -> "Deep Sub-Bass & Crisp Hi-Hat";
        };
    }

    @Override
    public String playSong() {
        if (currentSong == null) {
            this.playing = false;
            this.lastActionMessage = "[PremiumPlayer Hi-Fi] Queue empty. Select a track to activate Spatial Audio.";
            return this.lastActionMessage;
        }
        this.playing = true;
        this.lastActionMessage = "[PremiumPlayer - " + BITRATE + " | EQ: " + resolveDynamicEq()
                + "] Playing \"" + currentSong.getTitle() + "\" with Spatial 3D Audio";
        return this.lastActionMessage;
    }

    @Override
    public String pauseSong() {
        this.playing = false;
        this.lastActionMessage = currentSong != null
                ? "[PremiumPlayer Hi-Fi] Soft-faded and paused \"" + currentSong.getTitle() + "\""
                : "[PremiumPlayer Hi-Fi] Playback paused";
        return this.lastActionMessage;
    }

    @Override
    public Song nextSong() {
        Song next = super.nextSong();
        if (next != null) {
            this.lastActionMessage = "[PremiumPlayer Hi-Fi] Crossfaded (" + CROSSFADE_SECONDS
                    + "s) to \"" + next.getTitle() + "\" [" + resolveDynamicEq() + "]";
        }
        return next;
    }

    @Override
    public Song previousSong() {
        Song prev = super.previousSong();
        if (prev != null) {
            this.lastActionMessage = "[PremiumPlayer Hi-Fi] Rewound cleanly to \"" + prev.getTitle() + "\"";
        }
        return prev;
    }

    @Override
    public Map<String, Object> displayPlayerInfo() {
        Map<String, Object> info = new LinkedHashMap<>(super.displayPlayerInfo());
        info.put("playerClass", "PremiumPlayer");
        info.put("mode", "PREMIUM");
        info.put("displayName", "Premium Hi-Fi Player");
        info.put("audioQuality", BITRATE);
        info.put("equalizer", resolveDynamicEq());
        info.put("spatialAudio", true);
        info.put("crossfadeSeconds", CROSSFADE_SECONDS);
        info.put("features", new String[]{
                "320 kbps Hi-Fi Lossless Audio",
                "Spatial 3D Surround Stage",
                "Genre-Adaptive Dynamic EQ",
                "4s Smooth Crossfade"
        });
        return info;
    }
}
