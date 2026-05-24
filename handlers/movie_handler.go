package handlers

import (
	"net/http"

	"movie-database-api/activity_client"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
)

func GetMovies(c *gin.Context) {
	var movies []models.Movie
	result := config.DB.Preload("Director").Preload("Genre").Find(&movies)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch movies"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "viewed_movies_list", 0, "")
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": movies, "count": len(movies)})
}

func GetMovieByID(c *gin.Context) {
	id := c.Param("id")
	var movie models.Movie
	result := config.DB.Preload("Director").Preload("Genre").First(&movie, id)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "viewed_movie", movie.ID, movie.Title)
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": movie})
}

func CreateMovie(c *gin.Context) {
	var req models.CreateMovieRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	language := req.Language
	if language == "" {
		language = "English"
	}

	movie := models.Movie{
		Title:       req.Title,
		DirectorID:  req.DirectorID,
		GenreID:     req.GenreID,
		ReleaseYear: req.ReleaseYear,
		Rating:      req.Rating,
		Description: req.Description,
		Duration:    req.Duration,
		Language:    language,
	}

	if result := config.DB.Create(&movie); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create movie"})
		return
	}

	config.DB.Preload("Director").Preload("Genre").First(&movie, movie.ID)

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "created_movie", movie.ID, movie.Title)
		}
	}

	c.JSON(http.StatusCreated, gin.H{"data": movie})
}

func UpdateMovie(c *gin.Context) {
	id := c.Param("id")
	var movie models.Movie
	if result := config.DB.First(&movie, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	var req models.UpdateMovieRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updates := map[string]interface{}{}
	if req.Title != "" {
		updates["title"] = req.Title
	}
	if req.DirectorID != nil {
		updates["director_id"] = req.DirectorID
	}
	if req.GenreID != nil {
		updates["genre_id"] = req.GenreID
	}
	if req.ReleaseYear != 0 {
		updates["release_year"] = req.ReleaseYear
	}
	if req.Rating != 0 {
		updates["rating"] = req.Rating
	}
	if req.Description != "" {
		updates["description"] = req.Description
	}
	if req.Duration != 0 {
		updates["duration"] = req.Duration
	}
	if req.Language != "" {
		updates["language"] = req.Language
	}

	config.DB.Model(&movie).Updates(updates)
	config.DB.Preload("Director").Preload("Genre").First(&movie, movie.ID)

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "updated_movie", movie.ID, movie.Title)
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": movie})
}

func DeleteMovie(c *gin.Context) {
	id := c.Param("id")
	var movie models.Movie
	if result := config.DB.First(&movie, id); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "deleted_movie", movie.ID, movie.Title)
		}
	}

	config.DB.Delete(&movie)
	c.JSON(http.StatusOK, gin.H{"message": "Movie deleted successfully"})
}

func SearchMovies(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Query parameter 'q' is required"})
		return
	}

	var movies []models.Movie
	result := config.DB.Preload("Director").Preload("Genre").
		Where("title ILIKE ?", "%"+query+"%").
		Find(&movies)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to search movies"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "searched_movies", 0, query)
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": movies, "count": len(movies)})
}
