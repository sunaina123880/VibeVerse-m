package com.vibeverse.model;

import com.vibeverse.enums.Genre;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/**
 * Represents a music track stored in the VibeVerse MySQL database.
 */
public class Song {

    private Integer songId;

    @NotBlank(message = "Song title is required")
    @Size(max = 150, message = "Title must not exceed 150 characters")
    private String title;

    @NotBlank(message = "Artist name is required")
    @Size(max = 120, message = "Artist must not exceed 120 characters")
    private String artist;

    @NotBlank(message = "Album name is required")
    @Size(max = 120, message = "Album must not exceed 120 characters")
    private String album;

    @NotNull(message = "Genre is required")
    private Genre genre;

    @NotNull(message = "Duration is required")
    @Min(value = 1, message = "Duration must be at least 1 second")
    private Integer duration;

    @NotBlank(message = "Album cover URL is required")
    @Size(max = 500, message = "Cover URL must not exceed 500 characters")
    private String coverUrl;

    @NotBlank(message = "Audio URL is required")
    @Size(max = 500, message = "Audio URL must not exceed 500 characters")
    private String audioUrl;

    @NotBlank(message = "Mood is required")
    @Size(max = 40, message = "Mood must not exceed 40 characters")
    private String mood;

    private Integer playCount = 0;
    private LocalDateTime createdAt;
    private boolean favourite;

    public Song() {
    }

    public Song(Integer songId, String title, String artist, String album, Genre genre,
                Integer duration, String coverUrl, String audioUrl, String mood,
                Integer playCount, LocalDateTime createdAt) {
        this.songId = songId;
        this.title = title;
        this.artist = artist;
        this.album = album;
        this.genre = genre;
        this.duration = duration;
        this.coverUrl = coverUrl;
        this.audioUrl = audioUrl;
        this.mood = mood;
        this.playCount = playCount;
        this.createdAt = createdAt;
    }

    public Integer getSongId() {
        return songId;
    }

    public void setSongId(Integer songId) {
        this.songId = songId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getArtist() {
        return artist;
    }

    public void setArtist(String artist) {
        this.artist = artist;
    }

    public String getAlbum() {
        return album;
    }

    public void setAlbum(String album) {
        this.album = album;
    }

    public Genre getGenre() {
        return genre;
    }

    public void setGenre(Genre genre) {
        this.genre = genre;
    }

    public Integer getDuration() {
        return duration;
    }

    public void setDuration(Integer duration) {
        this.duration = duration;
    }

    public String getCoverUrl() {
        return coverUrl;
    }

    public void setCoverUrl(String coverUrl) {
        this.coverUrl = coverUrl;
    }

    public String getAudioUrl() {
        return audioUrl;
    }

    public void setAudioUrl(String audioUrl) {
        this.audioUrl = audioUrl;
    }

    public String getMood() {
        return mood;
    }

    public void setMood(String mood) {
        this.mood = mood;
    }

    public Integer getPlayCount() {
        return playCount;
    }

    public void setPlayCount(Integer playCount) {
        this.playCount = playCount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public boolean isFavourite() {
        return favourite;
    }

    public void setFavourite(boolean favourite) {
        this.favourite = favourite;
    }
}
