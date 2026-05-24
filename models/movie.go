package models

import "time"

type Movie struct {
	ID          uint      `json:"id" gorm:"primaryKey"`
	Title       string    `json:"title" gorm:"not null"`
	DirectorID  *uint     `json:"director_id"`
	Director    *Director `json:"director,omitempty" gorm:"foreignKey:DirectorID"`
	GenreID     *uint     `json:"genre_id"`
	Genre       *Genre    `json:"genre,omitempty" gorm:"foreignKey:GenreID"`
	ReleaseYear int       `json:"release_year"`
	Rating      float64   `json:"rating" gorm:"default:0.0"`
	Description string    `json:"description" gorm:"default:''"`
	Duration    int       `json:"duration" gorm:"default:0"`
	Language    string    `json:"language" gorm:"default:'English'"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type CreateMovieRequest struct {
	Title       string  `json:"title" binding:"required"`
	DirectorID  *uint   `json:"director_id"`
	GenreID     *uint   `json:"genre_id"`
	ReleaseYear int     `json:"release_year"`
	Rating      float64 `json:"rating"`
	Description string  `json:"description"`
	Duration    int     `json:"duration"`
	Language    string  `json:"language"`
}

type UpdateMovieRequest struct {
	Title       string  `json:"title"`
	DirectorID  *uint   `json:"director_id"`
	GenreID     *uint   `json:"genre_id"`
	ReleaseYear int     `json:"release_year"`
	Rating      float64 `json:"rating"`
	Description string  `json:"description"`
	Duration    int     `json:"duration"`
	Language    string  `json:"language"`
}
