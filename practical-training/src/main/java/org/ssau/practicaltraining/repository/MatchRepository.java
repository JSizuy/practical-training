package org.ssau.practicaltraining.repository;

import org.ssau.practicaltraining.model.entity.Match;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface MatchRepository extends JpaRepository<Match, Long> {

    List<Match> findByLeagueIdAndMatchDateLessThanEqual(Long leagueId, LocalDate date);
}
