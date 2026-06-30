package org.ssau.practicaltraining.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.ssau.practicaltraining.model.dto.MatchRequestDto;
import org.ssau.practicaltraining.model.dto.TournamentTableLineDto;
import org.ssau.practicaltraining.model.entity.*;
import org.ssau.practicaltraining.repository.LeagueRepository;
import org.ssau.practicaltraining.repository.MatchRepository;
import org.ssau.practicaltraining.repository.StadiumRepository;
import org.ssau.practicaltraining.repository.TeamRepository;
import org.ssau.practicaltraining.repository.UserRepository;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TournamentService {

    private final MatchRepository matchRepository;
    private final TeamRepository teamRepository;
    private final StadiumRepository stadiumRepository;
    private final LeagueRepository leagueRepository;
    private final UserRepository userRepository;

    public TournamentService(MatchRepository matchRepository,
                             TeamRepository teamRepository,
                             StadiumRepository stadiumRepository,
                             LeagueRepository leagueRepository,
                             UserRepository userRepository) {
        this.matchRepository = matchRepository;
        this.teamRepository = teamRepository;
        this.stadiumRepository = stadiumRepository;
        this.leagueRepository = leagueRepository;
        this.userRepository = userRepository;
    }

    public List<Team> getAllTeams() {
        return teamRepository.findAll();
    }

    public List<League> getAllLeagues() {
        return leagueRepository.findAll();
    }

    public List<Stadium> getAllStadiums() {
        return stadiumRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<TournamentTableLineDto> getTournamentTable(Long leagueId, LocalDate date) {
        List<Team> allTeams = teamRepository.findAll();

        Map<Long, TournamentTableLineDto> tableMap = allTeams.stream()
                .collect(Collectors.toMap(
                        Team::getId,
                        team -> TournamentTableLineDto.builder()
                                .teamName(team.getName())
                                .build()
                ));

        List<Match> matches = matchRepository.findByLeagueIdAndMatchDateLessThanEqual(leagueId, date);

        for (Match match : matches) {
            TournamentTableLineDto homeDto = tableMap.get(match.getHomeTeam().getId());
            TournamentTableLineDto awayDto = tableMap.get(match.getAwayTeam().getId());

            if (homeDto == null || awayDto == null) continue;

            int homeGoals = match.getHomeScore();
            int awayGoals = match.getAwayScore();

            if (homeGoals > awayGoals) {
                // Выиграли хозяева
                homeDto.updateStats(homeGoals, awayGoals, 3, "W");
                awayDto.updateStats(awayGoals, homeGoals, 0, "L");
            } else if (homeGoals < awayGoals) {
                // Выиграли гости
                homeDto.updateStats(homeGoals, awayGoals, 0, "L");
                awayDto.updateStats(awayGoals, homeGoals, 3, "W");
            } else {
                // Ничья
                homeDto.updateStats(homeGoals, awayGoals, 1, "D");
                awayDto.updateStats(awayGoals, homeGoals, 1, "D");
            }
        }

        return tableMap.values().stream()
                .sorted(Comparator.comparingInt(TournamentTableLineDto::getPoints).reversed()
                        .thenComparingInt(TournamentTableLineDto::getGoalDifference).reversed()
                        .thenComparingInt(TournamentTableLineDto::getGoalsScored).reversed())
                .collect(Collectors.toList());
    }


    @Transactional
    public Team createTeam(String name) {
        Team team = Team.builder().name(name).build();
        return teamRepository.save(team);
    }

    @Transactional
    public League createLeague(String name, String country) {
        League league = League.builder().name(name).country(country).build();
        return leagueRepository.save(league);
    }

    @Transactional
    public Stadium createStadium(Stadium stadium) {
        return stadiumRepository.save(stadium);
    }

    @Transactional
    public Match saveMatch(MatchRequestDto dto) {
        if (dto.getHomeTeamId().equals(dto.getAwayTeamId())) {
            throw new IllegalArgumentException("Команда не может играть сама с собой");
        }

        Stadium stadium = stadiumRepository.findById(dto.getStadiumId())
                .orElseThrow(() -> new IllegalArgumentException("Стадион не найден"));
        League league = leagueRepository.findById(dto.getLeagueId())
                .orElseThrow(() -> new IllegalArgumentException("Лига не найдена"));
        Team homeTeam = teamRepository.findById(dto.getHomeTeamId())
                .orElseThrow(() -> new IllegalArgumentException("Команда хозяев не найдена"));
        Team awayTeam = teamRepository.findById(dto.getAwayTeamId())
                .orElseThrow(() -> new IllegalArgumentException("Команда гостей не найдена"));

        Match match = Match.builder()
                .season(dto.getSeason())
                .matchDate(dto.getMatchDate())
                .stadium(stadium)
                .league(league)
                .homeTeam(homeTeam)
                .awayTeam(awayTeam)
                .homeScore(dto.getHomeScore())
                .awayScore(dto.getAwayScore())
                .build();

        return matchRepository.save(match);
    }


    @Transactional
    public League updateLeague(Long id, String name, String country) {
        League league = leagueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Лига с ID " + id + " не найдена"));
        if (name != null && !name.trim().isEmpty()) {
            league.setName(name);
        }
        if (country != null && !country.trim().isEmpty()) {
            league.setCountry(country);
        }
        return leagueRepository.save(league);
    }

    @Transactional
    public Team updateTeam(Long id, String name) {
        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Команда с ID " + id + " не найдена"));
        if (name != null && !name.trim().isEmpty()) {
            team.setName(name);
        }
        return teamRepository.save(team);
    }


    @Transactional
    public void deleteLeague(Long id) {
        leagueRepository.deleteById(id);
    }

    @Transactional
    public void deleteTeam(Long id) {
        teamRepository.deleteById(id);
    }

    @Transactional
    public void deleteStadium(Long id) {
        stadiumRepository.deleteById(id);
    }

    @Transactional
    public void deleteMatch(Long id) {
        matchRepository.deleteById(id);
    }
    private String hashPassword(String password) {
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(password.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (Exception e) {
            throw new RuntimeException("Ошибка при хэшировании пароля", e);
        }
    }

    @Transactional
    public User registerUser(String username, String password, String secretCode) {
        if (userRepository.findByUsername(username).isPresent()) {
            throw new IllegalArgumentException("Пользователь с таким юзернеймом уже существует!");
        }
        String assignedRole = "USER";
        if ("123123".equals(secretCode)) {
            assignedRole = "ADMIN";
        }

        User user = User.builder()
                .username(username)
                .passwordHash(hashPassword(password)) // Сохраняем безопасный хэш
                .role(assignedRole)
                .build();

        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public User loginUser(String username, String password) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Неверный логин или пароль!"));

        if (!user.getPasswordHash().equals(hashPassword(password))) {
            throw new IllegalArgumentException("Неверный логин или пароль!");
        }

        return user;
    }
}