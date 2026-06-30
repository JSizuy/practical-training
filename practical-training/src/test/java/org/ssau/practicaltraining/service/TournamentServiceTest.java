package org.ssau.practicaltraining.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.ssau.practicaltraining.model.dto.TournamentTableLineDto;
import org.ssau.practicaltraining.model.entity.League;
import org.ssau.practicaltraining.model.entity.Match;
import org.ssau.practicaltraining.model.entity.Stadium;
import org.ssau.practicaltraining.model.entity.Team;
import org.ssau.practicaltraining.repository.MatchRepository;
import org.ssau.practicaltraining.repository.TeamRepository;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TournamentServiceTest {

    @Mock
    private MatchRepository matchRepository;

    @Mock
    private TeamRepository teamRepository;

    @InjectMocks
    private TournamentService tournamentService;

    private Team team1;
    private Team team2;
    private League league;
    private Stadium stadium;

    @BeforeEach
    void setUp() {
        team1 = Team.builder().id(1L).name("Крылья Советов").build();
        team2 = Team.builder().id(2L).name("Спартак").build();
        league = League.builder().id(1L).name("РПЛ").build();
        stadium = Stadium.builder().id(1L).name("Самара Арена").city("Самара").build();
    }

    @Test
    void getTournamentTable_ShouldCalculatePointsCorrectly() {
        LocalDate targetDate = LocalDate.of(2026, 6, 26);

        when(teamRepository.findAll()).thenReturn(Arrays.asList(team1, team2));

        Match playedMatch = Match.builder()
                .id(1L)
                .season("2025/2026")
                .matchDate(LocalDate.of(2026, 6, 25)) // матч сыгран ДО целевой даты
                .league(league)
                .stadium(stadium)
                .homeTeam(team1)
                .awayTeam(team2)
                .homeScore(2)
                .awayScore(1)
                .build();

        when(matchRepository.findByLeagueIdAndMatchDateLessThanEqual(1L, targetDate))
                .thenReturn(Arrays.asList(playedMatch));

        List<TournamentTableLineDto> table = tournamentService.getTournamentTable(1L, targetDate);

        assertNotNull(table);
        assertEquals(2, table.size(), "В таблице должно быть 2 команды");

        TournamentTableLineDto firstPlace = table.get(0);
        assertEquals("Крылья Советов", firstPlace.getTeamName());
        assertEquals(1, firstPlace.getGamesPlayed());
        assertEquals(3, firstPlace.getPoints(), "За победу должно быть начислено 3 очка");
        assertEquals(2, firstPlace.getGoalsScored());
        assertEquals(1, firstPlace.getGoalsConceded());

        TournamentTableLineDto secondPlace = table.get(1);
        assertEquals("Спартак", secondPlace.getTeamName());
        assertEquals(1, secondPlace.getGamesPlayed());
        assertEquals(0, secondPlace.getPoints(), "За поражение должно быть 0 очков");
    }

    @Test
    void getTournamentTable_ShouldIgnoreFutureMatches() {
        LocalDate targetDate = LocalDate.of(2026, 6, 24); // запрашиваем таблицу на 24 число

        when(teamRepository.findAll()).thenReturn(Arrays.asList(team1, team2));

        when(matchRepository.findByLeagueIdAndMatchDateLessThanEqual(1L, targetDate))
                .thenReturn(List.of());

        List<TournamentTableLineDto> table = tournamentService.getTournamentTable(1L, targetDate);

        assertEquals(2, table.size());
        assertEquals(0, table.get(0).getPoints(), "Очки не должны начисляться за будущие матчи");
        assertEquals(0, table.get(1).getPoints());
        assertEquals(0, table.get(0).getGamesPlayed());
    }
}