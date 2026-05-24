package main

import (
	"log"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

type Activity struct {
	ID         uint      `json:"id"`
	UserID     uint      `json:"user_id"`
	Username   string    `json:"username"`
	Action     string    `json:"action"`
	MovieID    uint      `json:"movie_id,omitempty"`
	MovieTitle string    `json:"movie_title,omitempty"`
	Timestamp  time.Time `json:"timestamp"`
}

var activities []Activity

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	r := gin.Default()

	r.Use(func(c *gin.Context) {
		log.Printf("[UserActivityService] %s %s", c.Request.Method, c.Request.URL.Path)
		c.Next()
	})

	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "healthy",
			"service": "user-activity-service",
		})
	})

	r.GET("/user/:userId/activities", func(c *gin.Context) {
		userId := c.Param("userId")

		var userActivities []Activity
		for _, act := range activities {
			if time.Since(act.Timestamp) <= 24*time.Hour { // За последние 24 часа
				if userId == "all" || toUint(userId) == act.UserID {
					userActivities = append(userActivities, act)
				}
			}
		}

		c.JSON(200, gin.H{
			"user_id":    userId,
			"activities": userActivities,
			"count":      len(userActivities),
		})
	})

	r.POST("/activity", func(c *gin.Context) {
		var newActivity Activity
		if err := c.ShouldBindJSON(&newActivity); err != nil {
			c.JSON(400, gin.H{"error": err.Error()})
			return
		}

		newActivity.ID = uint(len(activities) + 1)
		newActivity.Timestamp = time.Now()
		activities = append(activities, newActivity)

		log.Printf("New activity recorded: User %s %s", newActivity.Username, newActivity.Action)

		c.JSON(201, gin.H{
			"activity": newActivity,
			"message":  "Activity recorded successfully",
		})
	})

	r.GET("/stats", func(c *gin.Context) {
		uniqueUsers := make(map[uint]bool)
		actionCounts := make(map[string]int)

		for _, act := range activities {
			if time.Since(act.Timestamp) <= 24*time.Hour {
				uniqueUsers[act.UserID] = true
				actionCounts[act.Action]++
			}
		}

		c.JSON(200, gin.H{
			"active_users_24h": len(uniqueUsers),
			"action_counts":    actionCounts,
			"total_activities": len(activities),
		})
	})

	port := os.Getenv("ACTIVITY_SERVICE_PORT")
	if port == "" {
		port = "8081"
	}

	log.Printf("User Activity Service starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start User Activity Service: %v", err)
	}
}

func toUint(s string) uint {
	var id uint
	for _, c := range s {
		if c >= '0' && c <= '9' {
			id = id*10 + uint(c-'0')
		}
	}
	return id
}
