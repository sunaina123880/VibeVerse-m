package com.vibeverse.history;

import com.vibeverse.model.Song;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Stack;

/**
 * Manages playback history using Java's LIFO Stack<Song> collection.
 * Supports pushing newly played songs, peeking the most recent song,
 * popping to undo the last played track, and restoring state from MySQL on startup.
 */
@Component
public class PlaybackHistory {

    private final Stack<Song> historyStack = new Stack<>();

    /**
     * Pushes a played song onto the top of the Stack.
     */
    public synchronized void pushSong(Song song) {
        if (song == null) {
            return;
        }
        historyStack.push(song);
    }

    /**
     * Pops and returns the most recently played song from the top of the Stack.
     * Returns null if the stack is empty.
     */
    public synchronized Song popSong() {
        if (historyStack.isEmpty()) {
            return null;
        }
        return historyStack.pop();
    }

    /**
     * Peeks at the last played song without removing it from the Stack.
     */
    public synchronized Song peekLastPlayed() {
        if (historyStack.isEmpty()) {
            return null;
        }
        return historyStack.peek();
    }

    /**
     * Returns a list view of the Stack ordered from most recently played (top) to oldest (bottom).
     */
    public synchronized List<Song> getPlaybackHistory() {
        List<Song> recentFirst = new ArrayList<>(historyStack);
        Collections.reverse(recentFirst);
        return recentFirst;
    }

    /**
     * Returns true if no songs are currently recorded in the Stack.
     */
    public synchronized boolean isEmpty() {
        return historyStack.isEmpty();
    }

    /**
     * Returns the current number of entries on the Stack.
     */
    public synchronized int size() {
        return historyStack.size();
    }

    /**
     * Clears and reloads the Stack from chronological MySQL history (oldest -> newest)
     * so the most recently played song sits on top of the Stack.
     */
    public synchronized void restoreFromDatabase(List<Song> chronologicalSongs) {
        historyStack.clear();
        if (chronologicalSongs != null) {
            for (Song song : chronologicalSongs) {
                historyStack.push(song);
            }
        }
    }
}
