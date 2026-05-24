package handlers

import (
	"fmt"
	"net/http"

	"movie-database-api/activity_client"

	"github.com/gin-gonic/gin"
)

func GetActivities(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User ID not found"})
		return
	}

	userIDStr := fmt.Sprintf("%d", userID.(uint))

	activities, err := activity_client.GetUserActivities(userIDStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "Failed to fetch activities",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, activities)
}

func GetActivityStats(c *gin.Context) {
	stats, err := activity_client.GetStats()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error":   "Failed to fetch stats",
			"details": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, stats)
}

func ActivityServiceHealth(c *gin.Context) {
	if err := activity_client.HealthCheck(); err != nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"status": "unhealthy",
			"error":  err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":  "healthy",
		"service": "user-activity-service",
	})
}
