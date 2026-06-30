package org.ssau.practicaltraining.model.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentTableLineDto {
    private String teamName;
    private int gamesPlayed;
    private int wins;
    private int draws;
    private int losses;
    private int goalsScored;
    private int goalsConceded;
    private int goalDifference;
    private int points;

    public void updateStats(int scored, int conceded, int pointsToAdd, String outcome) {
        this.gamesPlayed++;
        this.goalsScored += scored;
        this.goalsConceded += conceded;
        this.goalDifference = this.goalsScored - this.goalsConceded;
        this.points += pointsToAdd;

        switch (outcome) {
            case "W" -> this.wins++;
            case "D" -> this.draws++;
            case "L" -> this.losses++;
        }
    }
}