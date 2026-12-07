package com.vibeverse.service;

import com.vibeverse.enums.Genre;
import com.vibeverse.history.PlaybackHistory;
import com.vibeverse.model.RecommendationItem;
import com.vibeverse.model.Song;
import com.vibeverse.repository.FavouriteRepository;
import com.vibeverse.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Rule-based Java Recommendation Engine powered by MySQL listening patterns,
 * favourite artists, and the PlaybackHistory Stack.
 */
@Service
public class RecommendationService {

    private final SongRepository songRepository;
    private final FavouriteRepository favouriteRepository;
    private final PlaybackHistory playbackHistory;

    private static final Map<String, List<Genre>> MOOD_GENRE_MAP = Map.of(
            "happy", List.of(Genre.POP, Genre.KPOP, Genre.ROCK),
            "sad", List.of(Genre.CLASSICAL, Genre.ROCK, Genre.HIPHOP),
            "energetic", List.of(Genre.ROCK, Genre.HIPHOP, Genre.KPOP),
            "relaxed", List.of(Genre.JAZZ, Genre.POP, Genre.KPOP),
            "focused", List.of(Genre.CLASSICAL, Genre.HIPHOP, Genre.JAZZ),
            "romantic", List.of(Genre.POP, Genre.JAZZ, Genre.CLASSICAL)
    );

    public RecommendationService(SongRepository songRepository,
                                 FavouriteRepository favouriteRepository,
                                 PlaybackHistory playbackHistory) {
        this.songRepository = songRepository;
        this.favouriteRepository = favouriteRepository;
        this.playbackHistory = playbackHistory;
    }

    public List<RecommendationItem> getPersonalizedRecommendations() {
        List<Song> allSongs = songRepository.findAll("popular");
        List<Song> favourites = favouriteRepository.findAll();
        List<Song> recentHistory = playbackHistory.getPlaybackHistory();

        if (allSongs.isEmpty()) {
            return List.of();
        }

        // Determine top genres weighted by actual play_count
        Map<Genre, Integer> genreScores = new EnumMap<>(Genre.class);
        for (Song s : allSongs) {
            genreScores.merge(s.getGenre(), Math.max(1, s.getPlayCount()), Integer::sum);
        }
        Genre topGenre = genreScores.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(Genre.POP);

        // Determine favourite artists
        Set<String> favouriteArtists = favourites.stream()
                .map(Song::getArtist)
                .collect(Collectors.toSet());

        // Recently played songs & genres from PlaybackHistory Stack
        Song lastPlayed = playbackHistory.peekLastPlayed();
        Set<Integer> veryRecentIds = recentHistory.stream()
                .limit(3)
                .map(Song::getSongId)
                .collect(Collectors.toSet());

        List<RecommendationItem> recommendations = new ArrayList<>();
        Set<Integer> chosenIds = new HashSet<>();

        // Rule 1: Songs from the most frequently listened genre (avoiding the top 3 most recently played if possible)
        for (Song s : allSongs) {
            if (recommendations.size() >= 3) break;
            if (s.getGenre() == topGenre && !veryRecentIds.contains(s.getSongId()) && chosenIds.add(s.getSongId())) {
                recommendations.add(new RecommendationItem(
                        s,
                        "Recommended because you frequently listen to " + topGenre.getDisplayName() + ".",
                        "Frequent Genre"
                ));
            }
        }

        // Rule 2: Songs by favourite artists
        for (Song s : allSongs) {
            if (recommendations.size() >= 5) break;
            if (favouriteArtists.contains(s.getArtist()) && chosenIds.add(s.getSongId())) {
                recommendations.add(new RecommendationItem(
                        s,
                        "Recommended because " + s.getArtist() + " is one of your favourite artists.",
                        "Favourite Artist"
                ));
            }
        }

        // Rule 3: Songs matching mood or genre of last played song in PlaybackHistory Stack
        if (lastPlayed != null) {
            for (Song s : allSongs) {
                if (recommendations.size() >= 7) break;
                if (!Objects.equals(s.getSongId(), lastPlayed.getSongId())
                        && (s.getMood().equalsIgnoreCase(lastPlayed.getMood()) || s.getGenre() == lastPlayed.getGenre())
                        && chosenIds.add(s.getSongId())) {
                    recommendations.add(new RecommendationItem(
                            s,
                            "Similar " + lastPlayed.getMood() + " vibe to \"" + lastPlayed.getTitle() + "\" you played recently.",
                            "Similar to Recent"
                    ));
                }
            }
        }

        // Rule 4: Fresh discovery tracks (lower play count or unplayed)
        List<Song> discoveryPool = new ArrayList<>(allSongs);
        discoveryPool.sort(Comparator.comparingInt(Song::getPlayCount));
        for (Song s : discoveryPool) {
            if (recommendations.size() >= 8) break;
            if (chosenIds.add(s.getSongId())) {
                recommendations.add(new RecommendationItem(
                        s,
                        "Hidden gem in " + s.getGenre().getDisplayName() + " to expand your universe.",
                        "Fresh Discovery"
                ));
            }
        }

        return recommendations;
    }

    public List<RecommendationItem> getMoodRecommendations(String mood) {
        String normalized = mood == null ? "happy" : mood.trim().toLowerCase();
        // Map dashboard mood aliases cleanly
        String queryMood = switch (normalized) {
            case "happy vibes" -> "Happy";
            case "focus mode" -> "Focused";
            case "chill & relax", "chill" -> "Relaxed";
            case "workout energy", "workout" -> "Energetic";
            case "midnight melodies", "midnight" -> "Sad";
            case "romantic vibes" -> "Romantic";
            default -> mood.trim();
        };

        List<Song> directMatches = songRepository.findByMood(queryMood);
        List<RecommendationItem> results = new ArrayList<>();
        Set<Integer> seen = new HashSet<>();

        for (Song s : directMatches) {
            if (seen.add(s.getSongId())) {
                results.add(new RecommendationItem(
                        s,
                        "Matched directly to your " + queryMood + " mood tag.",
                        queryMood + " Mood"
                ));
            }
        }

        // Also supplement with compatible genres for this mood
        List<Genre> compatibleGenres = MOOD_GENRE_MAP.getOrDefault(queryMood.toLowerCase(), List.of(Genre.POP));
        for (Genre genre : compatibleGenres) {
            for (Song s : songRepository.findByGenre(genre)) {
                if (results.size() >= 6) break;
                if (seen.add(s.getSongId())) {
                    results.add(new RecommendationItem(
                            s,
                            "Curated " + genre.getDisplayName() + " selection for a " + queryMood + " mood.",
                            genre.getDisplayName() + " Blend"
                    ));
                }
            }
        }
        return results;
    }
}
