FROM eclipse-temurin:17-jre-alpine

# Рабочая папка внутри контейнера
WORKDIR /app

# Собранный JAR-файл из папки target в контейнер под именем app.jar
COPY target/practical-training-0.0.1-SNAPSHOT.jar app.jar

# Сообщаем, что контейнер будет слушать порт 8080
EXPOSE 8080

# Команда для запуска приложения при старте контейнера
ENTRYPOINT ["java", "-jar", "app.jar"]