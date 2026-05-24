include .env
export

DB_DSN := postgres://$(DB_USER):$(DB_PASSWORD)@$(DB_HOST):$(DB_PORT)/$(DB_NAME)?sslmode=$(DB_SSLMODE)
MIGRATIONS_PATH := db/migrations

.PHONY: migrate-up migrate-down migrate-down-all migrate-create migrate-version migrate-force run build

migrate-up:
	migrate -path $(MIGRATIONS_PATH) -database "$(DB_DSN)" up

migrate-down:
	migrate -path $(MIGRATIONS_PATH) -database "$(DB_DSN)" down 1

migrate-down-all:
	migrate -path $(MIGRATIONS_PATH) -database "$(DB_DSN)" down

migrate-create:
	migrate create -ext sql -dir $(MIGRATIONS_PATH) -seq $(name)

migrate-version:
	migrate -path $(MIGRATIONS_PATH) -database "$(DB_DSN)" version

migrate-force:
	migrate -path $(MIGRATIONS_PATH) -database "$(DB_DSN)" force $(version)

run:
	go run main.go

build:
	go build -o bin/movieapi main.go
