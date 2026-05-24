FROM golang:1.23-alpine

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY user-activity-service/ ./

RUN go build -o activity-service .

EXPOSE 8081

CMD ["./activity-service"]