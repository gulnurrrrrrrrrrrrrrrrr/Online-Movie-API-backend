package handlers

import (
	"net/http"

	"movie-database-api/activity_client"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
)

func GetReviews(c *gin.Context) {
	movieID := c.Param("id")

	var movie models.Movie
	if result := config.DB.First(&movie, movieID); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	var reviews []models.Review
	result := config.DB.Preload("User").
		Where("movie_id = ?", movieID).
		Find(&reviews)

	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch reviews"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "viewed_reviews", movie.ID, movie.Title)
		}
	}

	c.JSON(http.StatusOK, gin.H{"data": reviews, "count": len(reviews)})
}

func CreateReview(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	movieID := c.Param("id")

	var movie models.Movie
	if result := config.DB.First(&movie, movieID); result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Movie not found"})
		return
	}

	var existing models.Review
	if result := config.DB.Where("user_id = ? AND movie_id = ?", userID, movieID).First(&existing); result.Error == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "You have already reviewed this movie"})
		return
	}

	var req models.CreateReviewRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	review := models.Review{
		UserID:  userID.(uint),
		MovieID: movie.ID,
		Rating:  req.Rating,
		Comment: req.Comment,
	}

	if result := config.DB.Create(&review); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create review"})
		return
	}

	config.DB.Preload("User").First(&review, review.ID)

	if username, exists := c.Get("username"); exists {
		go activity_client.RecordActivity(userID.(uint), username.(string), "created_review", movie.ID, movie.Title)
	}

	c.JSON(http.StatusCreated, gin.H{"data": review})
}
