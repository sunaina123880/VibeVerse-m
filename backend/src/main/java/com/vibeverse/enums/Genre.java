package com.vibeverse.enums;

/**
 * Enumeration representing the supported musical genres in VibeVerse.
 * Stored as uppercase strings in MySQL and converted back to enum values in JDBC repositories.
 */
public enum Genre {
    POP("Pop", "#EC4899", "Upbeat hooks, synth melodies, and chart-ready energy"),
    ROCK("Rock", "#EF4444", "Electric guitars, driving drums, and raw anthems"),
    CLASSICAL("Classical", "#3B82F6", "Timeless orchestral, piano, and chamber compositions"),
    JAZZ("Jazz", "#F59E0B", "Warm brass, improvisation, and smoky late-night chords"),
    HIPHOP("Hip-Hop", "#8B5CF6", "Heavy grooves, rhythmic beats, and lo-fi textures"),
    KPOP("K-Pop", "#06B6D4", "High-energy choreography beats and shimmering production");

    private final String displayName;
    private final String accentColor;
    private final String description;

    Genre(String displayName, String accentColor, String description) {
        this.displayName = displayName;
        this.accentColor = accentColor;
        this.description = description;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getAccentColor() {
        return accentColor;
    }

    public String getDescription() {
        return description;
    }

    /**
     * Safely parses a database string or user input into a Genre enum value.
     */
    public static Genre fromString(String value) {
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalArgumentException("Genre must not be empty");
        }
        String normalized = value.trim().toUpperCase().replace("-", "").replace(" ", "");
        for (Genre g : values()) {
            if (g.name().equalsIgnoreCase(normalized)) {
                return g;
            }
        }
        throw new IllegalArgumentException("Unsupported genre: " + value + ". Allowed values: POP, ROCK, CLASSICAL, JAZZ, HIPHOP, KPOP");
    }
}
