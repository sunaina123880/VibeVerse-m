package com.vibeverse.exception;

/**
 * Thrown when attempting to create a duplicate playlist name, favourite, or playlist entry.
 */
public class DuplicateResourceException extends RuntimeException {
    public DuplicateResourceException(String message) {
        super(message);
    }
}
