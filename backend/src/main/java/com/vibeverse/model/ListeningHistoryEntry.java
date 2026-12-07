package com.vibeverse.model;

import java.time.LocalDateTime;

/**
 * Represents a persisted playback event joined with its Song details.
 */
public class ListeningHistoryEntry {

    private Integer historyId;
    private Song song;
    private LocalDateTime playedAt;

    public ListeningHistoryEntry() {
    }

    public ListeningHistoryEntry(Integer historyId, Song song, LocalDateTime playedAt) {
        this.historyId = historyId;
        this.song = song;
        this.playedAt = playedAt;
    }

    public Integer getHistoryId() {
        return historyId;
    }

    public void setHistoryId(Integer historyId) {
        this.historyId = historyId;
    }

    public Song getSong() {
        return song;
    }

    public void setSong(Song song) {
        this.song = song;
    }

    public LocalDateTime getPlayedAt() {
        return playedAt;
    }

    public void setPlayedAt(LocalDateTime playedAt) {
        this.playedAt = playedAt;
    }
}
