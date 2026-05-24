FROM golang:1.23-alpine AS builder

WORKDIR /app

# Устанавливаем git (нужен для go mod tidy)
RUN apk add --no-cache git

COPY go.mod ./
COPY main.go ./

# Генерируем go.sum и скачиваем зависимости
RUN go mod tidy && go mod download

RUN CGO_ENABLED=0 GOOS=linux go build -o activity-service .

FROM alpine:latest
RUN apk --no-cache add ca-certificates tzdata
WORKDIR /app
COPY --from=builder /app/activity-service .
EXPOSE 8081
CMD ["./activity-service"]
