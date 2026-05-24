package models

import "time"

type Director struct {
	ID        uint      `json:"id" gorm:"primaryKey"`
	Name      string    `json:"name" gorm:"not null"`
	Bio       string    `json:"bio" gorm:"default:''"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CreateDirectorRequest struct {
	Name string `json:"name" binding:"required"`
	Bio  string `json:"bio"`
}
