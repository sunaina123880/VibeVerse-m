package com.vibeverse.service;

import com.vibeverse.exception.ResourceNotFoundException;
import com.vibeverse.history.PlaybackHistory;
import com.vibeverse.model.ListeningHistoryEntry;
import com.vibeverse.model.Song;
import com.vibeverse.player.AudioPlayer;
import com.vibeverse.player.MusicPlayer;
import com.vibeverse.player.PremiumPlayer;
import com.vibeverse.repository.HistoryRepository;
import com.vibeverse.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Coordinates music playback using runtime polymorphism (MusicPlayer -> AudioPlayer / PremiumPlayer),
 * the Java Stack<Song> PlaybackHistory, and MySQL persistence.
 */
@Service
public class PlayerService {

    private final SongRepository songRepository;
    private final HistoryRepository historyRepository;
    private final PlaybackHistory playbackHistory;

    /**
     * Parent-class reference demonstrating runtime polymorphism:
     * swapped dynamically between new AudioPlayer() and new PremiumPlayer().
     */
    private MusicPlayer activePlayer = new PremiumPlayer();

    public PlayerService(SongRepository songRepository,
                         HistoryRepository historyRepository,
                         PlaybackHistory playbackHistory) {
        this.songRepository = songRepository;
        this.historyRepository = historyRepository;
        this.playbackHistory = playbackHistory;
    }

    /**
     * Plays a song by ID:
     * 1. Refreshes queue if needed
     * 2. Invokes polymorphic activePlayer.playSong(song)
     * 3. Increments play_count in MySQL
     * 4. Records listening_history in MySQL
     * 5. Pushes song onto Java Stack<Song> in PlaybackHistory
     */
    public synchronized Map<String, Object> playSong(int songId) {
        Song song = songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found with id: " + songId));

        if (activePlayer.getQueue().isEmpty()) {
            activePlayer.setQueue(songRepository.findAll(""), 0);
        }

        // Dynamic method dispatch based on whether activePlayer is AudioPlayer or PremiumPlayer
        String actionMessage = activePlayer.playSong(song);

        songRepository.incrementPlayCount(songId);
        historyRepository.recordPlay(songId);

        Song updatedSong = songRepository.findById(songId).orElse(song);
        activePlayer.setCurrentSong(updatedSong);
        playbackHistory.pushSong(updatedSong);

        Map<String, Object> response = new LinkedHashMap<>(activePlayer.displayPlayerInfo());
        response.put("actionMessage", actionMessage);
        response.put("stackSize", playbackHistory.size());
        response.put("lastPlayed", playbackHistory.peekLastPlayed());
        return response;
    }

    public synchronized Map<String, Object> pauseSong() {
        String actionMessage = activePlayer.pauseSong();
        Map<String, Object> response = new LinkedHashMap<>(activePlayer.displayPlayerInfo());
        response.put("actionMessage", actionMessage);
        response.put("stackSize", playbackHistory.size());
        return response;
    }

    public synchronized Map<String, Object> nextSong() {
        if (activePlayer.getQueue().isEmpty()) {
            activePlayer.setQueue(songRepository.findAll(""), 0);
        }
        Song next = activePlayer.nextSong();
        if (next != null) {
            return playSong(next.getSongId());
        }
        return getCurrentState();
    }

    public synchronized Map<String, Object> previousSong() {
        if (activePlayer.getQueue().isEmpty()) {
            activePlayer.setQueue(songRepository.findAll(""), 0);
        }
        Song prev = activePlayer.previousSong();
        if (prev != null) {
            return playSong(prev.getSongId());
        }
        return getCurrentState();
    }

    /**
     * Switches between Standard AudioPlayer and PremiumPlayer at runtime,
     * preserving the current song and queue while demonstrating runtime polymorphism.
     */
    public synchronized Map<String, Object> switchPlayerMode(String mode) {
        Song current = activePlayer.getCurrentSong();
        boolean wasPlaying = activePlayer.isPlaying();
        List<Song> existingQueue = activePlayer.getQueue();
        int idx = activePlayer.getCurrentIndex();

        // Runtime polymorphism via parent MusicPlayer reference
        MusicPlayer newPlayer;
        if ("STANDARD".equalsIgnoreCase(mode) || "AUDIO".equalsIgnoreCase(mode)) {
            newPlayer = new AudioPlayer();
        } else if ("PREMIUM".equalsIgnoreCase(mode) || "HIFI".equalsIgnoreCase(mode)) {
            newPlayer = new PremiumPlayer();
        } else {
            throw new IllegalArgumentException("Unsupported player mode: " + mode + ". Use STANDARD or PREMIUM.");
        }

        newPlayer.setQueue(existingQueue, Math.max(0, idx));
        if (current != null) {
            newPlayer.setCurrentSong(current);
            if (wasPlaying) {
                newPlayer.playSong();
            }
        }
        this.activePlayer = newPlayer;
        return getCurrentState();
    }

    public synchronized Map<String, Object> getCurrentState() {
        if (activePlayer.getCurrentSong() == null && !playbackHistory.isEmpty()) {
            activePlayer.setCurrentSong(playbackHistory.peekLastPlayed());
        }
        Map<String, Object> info = new LinkedHashMap<>(activePlayer.displayPlayerInfo());
        info.put("stackSize", playbackHistory.size());
        info.put("lastPlayed", playbackHistory.peekLastPlayed());
        return info;
    }

    public synchronized Map<String, Object> getHistoryData() {
        List<ListeningHistoryEntry> dbEntries = historyRepository.findRecentEntries(50);
        List<Song> stackView = playbackHistory.getPlaybackHistory();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("stackSize", playbackHistory.size());
        payload.put("isEmpty", playbackHistory.isEmpty());
        payload.put("peekLastPlayed", playbackHistory.peekLastPlayed());
        payload.put("stackSongs", stackView);
        payload.put("entries", dbEntries);
        return payload;
    }

    /**
     * Pops the most recently played song from the Java Stack<Song> and removes the
     * matching latest entry from MySQL listening_history.
     */
    public synchronized Map<String, Object> undoLastPlayed() {
        if (playbackHistory.isEmpty()) {
            throw new IllegalStateException("Playback history Stack is already empty. Nothing to undo.");
        }

        Song removedSong = playbackHistory.popSong();
        Optional<Integer> latestHistoryId = historyRepository.findLatestHistoryId();
        latestHistoryId.ifPresent(historyRepository::deleteById);
        if (removedSong != null && removedSong.getSongId() != null) {
            songRepository.decrementPlayCount(removedSong.getSongId());
        }

        Song newTop = playbackHistory.peekLastPlayed();
        if (newTop != null) {
            activePlayer.setCurrentSong(newTop);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("removedSong", removedSong);
        result.put("newTopSong", newTop);
        result.put("remainingStackSize", playbackHistory.size());
        result.put("message", "Popped \"" + removedSong.getTitle() + "\" from PlaybackHistory Stack.");
        return result;
    }
}
