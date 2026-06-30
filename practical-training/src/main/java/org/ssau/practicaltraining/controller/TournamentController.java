package org.ssau.practicaltraining.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.ssau.practicaltraining.model.dto.MatchRequestDto;
import org.ssau.practicaltraining.model.dto.TournamentTableLineDto;
import org.ssau.practicaltraining.model.entity.League;
import org.ssau.practicaltraining.model.entity.Match;
import org.ssau.practicaltraining.model.entity.Stadium;
import org.ssau.practicaltraining.model.entity.Team;
import org.ssau.practicaltraining.model.entity.User;
import org.ssau.practicaltraining.service.TournamentService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class TournamentController {

    private final TournamentService tournamentService;

    // 1. Расчет турнирной таблицы
    @GetMapping("/tournament-table")
    public ResponseEntity<List<TournamentTableLineDto>> getTournamentTable(
            @RequestParam Long leagueId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(tournamentService.getTournamentTable(leagueId, date));
    }

    // 2. Получение списков (Справочники для фронтенда)
    @GetMapping("/leagues")
    public ResponseEntity<List<League>> getAllLeagues() {
        return ResponseEntity.ok(tournamentService.getAllLeagues());
    }

    @GetMapping("/teams")
    public ResponseEntity<List<Team>> getAllTeams() {
        return ResponseEntity.ok(tournamentService.getAllTeams());
    }

    @GetMapping("/stadiums")
    public ResponseEntity<List<Stadium>> getAllStadiums() {
        return ResponseEntity.ok(tournamentService.getAllStadiums());
    }

    // 3. Операции создания (CREATE)
    @PostMapping("/leagues")
    public ResponseEntity<League> createLeague(@RequestParam String name, @RequestParam(required = false) String country) {
        return ResponseEntity.ok(tournamentService.createLeague(name, country));
    }

    @PostMapping("/teams")
    public ResponseEntity<Team> createTeam(@RequestParam String name) {
        return ResponseEntity.ok(tournamentService.createTeam(name));
    }

    @PostMapping("/stadiums")
    public ResponseEntity<Stadium> createStadium(@RequestBody Stadium stadium) {
        // ИСПРАВЛЕНО: Теперь передаем ровно 1 объект из тела запроса, как и просит сервис!
        return ResponseEntity.ok(tournamentService.createStadium(stadium));
    }

    @PostMapping("/matches")
    public ResponseEntity<Match> saveMatch(@RequestBody MatchRequestDto dto) {
        return ResponseEntity.ok(tournamentService.saveMatch(dto));
    }

    @PutMapping("/leagues/{id}")
    public ResponseEntity<League> updateLeague(
            @PathVariable Long id,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String country) {
        return ResponseEntity.ok(tournamentService.updateLeague(id, name, country));
    }

    @PutMapping("/teams/{id}")
    public ResponseEntity<Team> updateTeam(@PathVariable Long id, @RequestParam String name) {
        return ResponseEntity.ok(tournamentService.updateTeam(id, name));
    }

    @DeleteMapping("/leagues/{id}")
    public ResponseEntity<Void> deleteLeague(@PathVariable Long id) {
        tournamentService.deleteLeague(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/teams/{id}")
    public ResponseEntity<Void> deleteTeam(@PathVariable Long id) {
        tournamentService.deleteTeam(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/stadiums/{id}")
    public ResponseEntity<Void> deleteStadium(@PathVariable Long id) {
        tournamentService.deleteStadium(id);
        return ResponseEntity.noContent().build();
    }
    @PostMapping("/auth/register")
    public ResponseEntity<?> register(
            @RequestParam String username,
            @RequestParam String password,
            @RequestParam(required = false) String secretCode) {
        try {
            User user = tournamentService.registerUser(username, password, secretCode);
            return ResponseEntity.ok(user);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestParam String username, @RequestParam String password) {
        try {
            User user = tournamentService.loginUser(username, password);
            return ResponseEntity.ok(user);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}