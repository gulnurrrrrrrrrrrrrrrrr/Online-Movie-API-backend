package models

import "time"

type Watchlist struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	UserID    uint      `json:"user_id" gorm:"not null"`
	MovieID   uint      `json:"movie_id" gorm:"not null"`
	Movie     *Movie    `json:"movie,omitempty" gorm:"foreignKey:MovieID"`
	CreatedAt time.Time `json:"created_at"`
}
