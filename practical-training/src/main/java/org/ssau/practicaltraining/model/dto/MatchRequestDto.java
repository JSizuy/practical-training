package org.ssau.practicaltraining.model.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchRequestDto {

    @NotBlank(message = "Сезон не должен быть пустым")
    private String season;

    @NotNull(message = "Дата матча обязательна")
    private LocalDate matchDate;

    @NotNull(message = "ID стадиона обязателен")
    private Long stadiumId;

    @NotNull(message = "ID лиги обязателен")
    private Long leagueId;

    @NotNull(message = "ID команды хозяев обязателен")
    private Long homeTeamId;

    @NotNull(message = "ID команды гостей обязателен")
    private Long awayTeamId;

    @NotNull(message = "Счет хозяев обязателен")
    @Min(value = 0, message = "Счет не может быть отрицательным")
    private Integer homeScore;

    @NotNull(message = "Счет гостей обязателен")
    @Min(value = 0, message = "Счет не может быть отрицательным")
    private Integer awayScore;
}