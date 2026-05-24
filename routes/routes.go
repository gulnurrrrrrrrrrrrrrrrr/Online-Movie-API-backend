package routes

import (
	"movie-database-api/auth"
	"movie-database-api/handlers"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.Engine) {
	// Public auth routes
	r.POST("/register", handlers.Register)
	r.POST("/login", handlers.Login)

	// Protected API routes
	api := r.Group("/api")
	api.Use(auth.AuthMiddleware())
	{
		// Movies (6 endpoints)
		api.GET("/movies", handlers.GetMovies)
		api.POST("/movies", handlers.CreateMovie)
		api.GET("/movies/search", handlers.SearchMovies)
		api.GET("/movies/:id", handlers.GetMovieByID)
		api.PUT("/movies/:id", handlers.UpdateMovie)
		api.DELETE("/movies/:id", handlers.DeleteMovie)

		// Reviews (2 endpoints)
		api.GET("/movies/:id/reviews", handlers.GetReviews)
		api.POST("/movies/:id/reviews", handlers.CreateReview)

		// Directors (2 endpoints)
		api.GET("/directors", handlers.GetDirectors)
		api.POST("/directors", handlers.CreateDirector)

		// Genres (2 endpoints)
		api.GET("/genres", handlers.GetGenres)
		api.POST("/genres", handlers.CreateGenre)

		// Watchlist (3 endpoints)
		api.GET("/watchlist", handlers.GetWatchlist)
		api.POST("/watchlist/:movieID", handlers.AddToWatchlist)
		api.DELETE("/watchlist/:movieID", handlers.RemoveFromWatchlist)

		// Activity / Microservice (3 endpoints)
		api.GET("/activities", handlers.GetActivities)
		api.GET("/stats", handlers.GetActivityStats)
		api.GET("/activity-service-health", handlers.ActivityServiceHealth)

		// User profile (1 endpoint) — итого 20
		api.GET("/profile", handlers.GetProfile)
	}
}
