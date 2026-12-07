package com.vibeverse.model;

/**
 * Wraps a recommended Song with a human-readable explanation of why it was chosen.
 */
public class RecommendationItem {

    private Song song;
    private String reason;
    private String ruleTag;

    public RecommendationItem() {
    }

    public RecommendationItem(Song song, String reason, String ruleTag) {
        this.song = song;
        this.reason = reason;
        this.ruleTag = ruleTag;
    }

    public Song getSong() {
        return song;
    }

    public void setSong(Song song) {
        this.song = song;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getRuleTag() {
        return ruleTag;
    }

    public void setRuleTag(String ruleTag) {
        this.ruleTag = ruleTag;
    }
}
