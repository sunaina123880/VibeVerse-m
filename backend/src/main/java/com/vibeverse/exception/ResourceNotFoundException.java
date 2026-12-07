package com.vibeverse.exception;

/**
 * Thrown when a requested song, playlist, or resource does not exist in MySQL.
 */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
