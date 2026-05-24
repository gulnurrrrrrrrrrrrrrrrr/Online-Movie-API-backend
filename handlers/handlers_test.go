package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"movie-database-api/auth"
	"movie-database-api/config"
	"movie-database-api/models"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// setupTestDB инициализирует in-memory SQLite (без CGO) для тестов
func setupTestDB(t *testing.T) {
	t.Helper()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Fatalf("failed to open test DB: %v", err)
	}
	err = db.AutoMigrate(
		&models.User{},
		&models.Director{},
		&models.Genre{},
		&models.Movie{},
		&models.Watchlist{},
		&models.Review{},
	)
	if err != nil {
		t.Fatalf("failed to migrate test DB: %v", err)
	}
	config.DB = db
}

// authHeader возвращает валидный Bearer токен
func authHeader(userID uint, username string) string {
	token, _ := auth.GenerateToken(userID, username)
	return "Bearer " + token
}

// seedUser создаёт пользователя в тестовой БД
func seedUser(t *testing.T, username string) models.User {
	t.Helper()
	user := models.User{
		Username:  username,
		Password:  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
		Role:      "user",
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}
	config.DB.Create(&user)
	return user
}

// ─── Test 1: Register — успешная регистрация возвращает 201 и токен ──────────
func TestRegister_Success(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/register", Register)

	body := `{"username":"alice","password":"secret123"}`
	req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Errorf("expected 201, got %d — body: %s", w.Code, w.Body.String())
	}
	var resp map[string]interface{}
	json.NewDecoder(w.Body).Decode(&resp)
	if resp["token"] == nil {
		t.Error("expected token in response")
	}
}

// ─── Test 2: Register — дублирующийся username возвращает 409 ────────────────
func TestRegister_DuplicateUsername(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	seedUser(t, "alice")

	r := gin.New()
	r.POST("/register", Register)

	body := `{"username":"alice","password":"anotherpass"}`
	req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Errorf("expected 409, got %d", w.Code)
	}
}

// ─── Test 3: Register — отсутствует password → 400 ───────────────────────────
func TestRegister_MissingPassword(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/register", Register)

	body := `{"username":"bob"}`
	req := httptest.NewRequest(http.MethodPost, "/register", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

// ─── Test 4: Login — неверный пароль → 401 ───────────────────────────────────
func TestLogin_WrongPassword(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	seedUser(t, "carol")

	r := gin.New()
	r.POST("/login", Login)

	body := `{"username":"carol","password":"wrongpassword"}`
	req := httptest.NewRequest(http.MethodPost, "/login", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401, got %d", w.Code)
	}
}

// ─── Test 5: GetMovies — возвращает список и правильный count ────────────────
func TestGetMovies_ReturnsAll(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	config.DB.Create(&models.Movie{Title: "Inception", ReleaseYear: 2010})
	config.DB.Create(&models.Movie{Title: "Interstellar", ReleaseYear: 2014})

	r := gin.New()
	r.GET("/api/movies", func(c *gin.Context) {
		c.Set("userID", uint(1))
		c.Set("username", "testuser")
		GetMovies(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/movies", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d", w.Code)
	}
	var resp map[string]interface{}
	json.NewDecoder(w.Body).Decode(&resp)
	if resp["count"].(float64) != 2 {
		t.Errorf("expected count=2, got %v", resp["count"])
	}
}

// ─── Test 6: CreateMovie — без title → 400 ───────────────────────────────────
func TestCreateMovie_MissingTitle(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.POST("/api/movies", func(c *gin.Context) {
		c.Set("userID", uint(1))
		c.Set("username", "testuser")
		CreateMovie(c)
	})

	body := `{"release_year":2020,"rating":7.5}`
	req := httptest.NewRequest(http.MethodPost, "/api/movies", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d — body: %s", w.Code, w.Body.String())
	}
}

// ─── Test 7: GetMovieByID — несуществующий ID → 404 ──────────────────────────
func TestGetMovieByID_NotFound(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/api/movies/:id", func(c *gin.Context) {
		c.Set("userID", uint(1))
		c.Set("username", "testuser")
		GetMovieByID(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/movies/9999", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Errorf("expected 404, got %d", w.Code)
	}
}

// ─── Test 8: SearchMovies — без ?q= → 400 ────────────────────────────────────
func TestSearchMovies_MissingQuery(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/api/movies/search", func(c *gin.Context) {
		c.Set("userID", uint(1))
		c.Set("username", "testuser")
		SearchMovies(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/movies/search", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d", w.Code)
	}
}

// ─── Test 9: CreateReview — rating > 10 → 400 ────────────────────────────────
func TestCreateReview_InvalidRating(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	config.DB.Create(&models.Movie{Title: "Test Film", ReleaseYear: 2000})

	r := gin.New()
	r.POST("/api/movies/:id/reviews", func(c *gin.Context) {
		c.Set("userID", uint(1))
		c.Set("username", "testuser")
		CreateReview(c)
	})

	body := `{"rating":15,"comment":"amazing"}`
	req := httptest.NewRequest(http.MethodPost, "/api/movies/1/reviews", bytes.NewBufferString(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Errorf("expected 400, got %d — body: %s", w.Code, w.Body.String())
	}
}

// ─── Test 10: GetProfile — возвращает данные текущего пользователя ───────────
func TestGetProfile_Success(t *testing.T) {
	setupTestDB(t)
	gin.SetMode(gin.TestMode)
	user := seedUser(t, "dave")

	r := gin.New()
	r.GET("/api/profile", func(c *gin.Context) {
		c.Set("userID", user.ID)
		c.Set("username", user.Username)
		GetProfile(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/profile", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("expected 200, got %d — body: %s", w.Code, w.Body.String())
	}
	var resp map[string]interface{}
	json.NewDecoder(w.Body).Decode(&resp)
	data := resp["data"].(map[string]interface{})
	if data["username"] != "dave" {
		t.Errorf("expected username 'dave', got %v", data["username"])
	}
}
