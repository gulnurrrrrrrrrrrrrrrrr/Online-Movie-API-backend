package activity_client

import (
	"encoding/json"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/go-resty/resty/v2"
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

type ActivityResponse struct {
	UserID     string     `json:"user_id"`
	Activities []Activity `json:"activities"`
	Count      int        `json:"count"`
}

type Stats struct {
	ActiveUsers24h  int            `json:"active_users_24h"`
	ActionCounts    map[string]int `json:"action_counts"`
	TotalActivities int            `json:"total_activities"`
}

var client *resty.Client

func init() {
	client = resty.New()

	activityServiceURL := os.Getenv("ACTIVITY_SERVICE_URL")
	if activityServiceURL == "" {
		activityServiceURL = "http://localhost:8081"
	}

	client.SetBaseURL(activityServiceURL)

	client.OnBeforeRequest(func(c *resty.Client, req *resty.Request) error {
		log.Printf("[Resty Activity Client] Request: %s %s", req.Method, req.URL)
		return nil
	})

	client.OnAfterResponse(func(c *resty.Client, resp *resty.Response) error {
		log.Printf("[Resty Activity Client] Response: %d - %s", resp.StatusCode(), resp.Request.URL)
		return nil
	})

	client.SetTimeout(5 * time.Second)
}

func RecordActivity(userID uint, username, action string, movieID uint, movieTitle string) error {
	activity := Activity{
		UserID:     userID,
		Username:   username,
		Action:     action,
		MovieID:    movieID,
		MovieTitle: movieTitle,
	}

	resp, err := client.R().
		SetHeader("Content-Type", "application/json").
		SetBody(activity).
		Post("/activity")

	if err != nil {
		log.Printf("Failed to record activity: %v", err)
		return err
	}

	if resp.StatusCode() != 201 {
		return fmt.Errorf("failed to record activity, status: %d", resp.StatusCode())
	}

	log.Printf("Activity recorded successfully: %s %s", username, action)
	return nil
}

func GetUserActivities(userID string) (*ActivityResponse, error) {
	resp, err := client.R().
		SetHeader("Accept", "application/json").
		Get(fmt.Sprintf("/user/%s/activities", userID))

	if err != nil {
		return nil, fmt.Errorf("failed to get user activities: %w", err)
	}

	if resp.StatusCode() != 200 {
		return nil, fmt.Errorf("unexpected status code: %d", resp.StatusCode())
	}

	var activities ActivityResponse
	if err := json.Unmarshal(resp.Body(), &activities); err != nil {
		return nil, fmt.Errorf("failed to parse response: %w", err)
	}

	return &activities, nil
}

func GetStats() (*Stats, error) {
	resp, err := client.R().
		SetHeader("Accept", "application/json").
		Get("/stats")

	if err != nil {
		return nil, fmt.Errorf("failed to get stats: %w", err)
	}

	if resp.StatusCode() != 200 {
		return nil, fmt.Errorf("unexpected status code: %d", resp.StatusCode())
	}

	var stats Stats
	if err := json.Unmarshal(resp.Body(), &stats); err != nil {
		return nil, fmt.Errorf("failed to parse stats: %w", err)
	}

	return &stats, nil
}

func HealthCheck() error {
	resp, err := client.R().
		SetHeader("Accept", "application/json").
		Get("/health")

	if err != nil {
		return fmt.Errorf("health check failed: %w", err)
	}

	if resp.StatusCode() != 200 {
		return fmt.Errorf("service unhealthy, status: %d", resp.StatusCode())
	}

	return nil
}
