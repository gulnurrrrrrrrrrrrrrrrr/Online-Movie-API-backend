package handlers

import (
	"net/http"

	"movie-database-api/activity_client"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
)

func GetGenres(c *gin.Context) {
	var genres []models.Genre
	result := config.DB.Find(&genres)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch genres"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": genres, "count": len(genres)})
}

func CreateGenre(c *gin.Context) {
	var req models.CreateGenreRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var existing models.Genre
	if result := config.DB.Where("name = ?", req.Name).First(&existing); result.Error == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Genre already exists"})
		return
	}

	genre := models.Genre{Name: req.Name}

	if result := config.DB.Create(&genre); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create genre"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "created_genre", 0, genre.Name)
		}
	}

	c.JSON(http.StatusCreated, gin.H{"data": genre})
}
