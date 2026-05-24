package handlers

import (
	"net/http"
	"strconv"

	"movie-database-api/activity_client"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
)

func GetWatchlist(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var watchlist []models.Watchlist
	result := config.DB.Preload("Movie.Director").Preload("Movie.Genre").
		Where("user_id = ?", userID).
		Find(&watchlist)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch watchlist"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": watchlist, "count": len(watchlist)})
}

func AddToWatchlist(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	movieIDStr := c.Param("movieID")
	movieID, err := strconv.ParseUint(movieIDStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid movie ID"})
		return
	}

	var movie models.Movie
	if result := config.DB.First(&movie, movieID); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	var existing models.Watchlist
	if result := config.DB.Where("user_id = ? AND movie_id = ?", userID, movieID).First(&existing); result.Error == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "Movie already in watchlist"})
		return
	}

	entry := models.Watchlist{
		UserID:  userID.(uint),
		MovieID: uint(movieID),
	}

	if result := config.DB.Create(&entry); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to add to watchlist"})
		return
	}

	if username, exists := c.Get("username"); exists {
		go activity_client.RecordActivity(userID.(uint), username.(string), "added_to_watchlist", movie.ID, movie.Title)
	}

	config.DB.Preload("Movie").First(&entry, entry.ID)
	c.JSON(http.StatusCreated, gin.H{"data": entry, "message": "Movie added to watchlist"})
}

func RemoveFromWatchlist(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	movieIDStr := c.Param("movieID")
	movieID, err := strconv.ParseUint(movieIDStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid movie ID"})
		return
	}

	var entry models.Watchlist
	result := config.DB.Where("user_id = ? AND movie_id = ?", userID, movieID).First(&entry)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found in watchlist"})
		return
	}

	var movie models.Movie
	config.DB.First(&movie, movieID)

	if username, exists := c.Get("username"); exists {
		go activity_client.RecordActivity(userID.(uint), username.(string), "removed_from_watchlist", movie.ID, movie.Title)
	}

	config.DB.Delete(&entry)
	c.JSON(http.StatusOK, gin.H{"message": "Movie removed from watchlist"})
}
