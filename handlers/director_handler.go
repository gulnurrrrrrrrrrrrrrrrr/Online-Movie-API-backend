package handlers

import (
	"net/http"

	"movie-database-api/activity_client"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
)

func GetDirectors(c *gin.Context) {
	var directors []models.Director
	result := config.DB.Find(&directors)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch directors"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"data": directors, "count": len(directors)})
}

func CreateDirector(c *gin.Context) {
	var req models.CreateDirectorRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	director := models.Director{
		Name: req.Name,
		Bio:  req.Bio,
	}

	if result := config.DB.Create(&director); result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create director"})
		return
	}

	if userID, exists := c.Get("userID"); exists {
		if username, exists := c.Get("username"); exists {
			go activity_client.RecordActivity(userID.(uint), username.(string), "created_director", 0, director.Name)
		}
	}

	c.JSON(http.StatusCreated, gin.H{"data": director})
}
