package v1

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"

	"roadmates/backend/internal/apperrors"
	"roadmates/backend/internal/auth"
	"roadmates/backend/internal/domain"
	"roadmates/backend/internal/httpjson"
	"roadmates/backend/internal/service"
	"roadmates/backend/internal/validation"
)

type adminHandlers struct{ service *service.Admin }

type adminOverviewResponse struct {
	Users               int `json:"users"`
	ActiveUsers         int `json:"active_users"`
	Drivers             int `json:"drivers"`
	PendingApplications int `json:"pending_applications"`
	PublishedRides      int `json:"published_rides"`
	CompletedRides      int `json:"completed_rides"`
}
type adminUserResponse struct {
	ID        string    `json:"id"`
	Email     string    `json:"email"`
	FirstName string    `json:"first_name"`
	LastName  string    `json:"last_name"`
	Phone     string    `json:"phone"`
	CreatedAt time.Time `json:"created_at"`
	IsActive  bool      `json:"is_active"`
	Roles     []string  `json:"roles"`
}
type adminPageResponse struct {
	Limit   int  `json:"limit"`
	Offset  int  `json:"offset"`
	HasMore bool `json:"has_more"`
}
type adminUserListResponse struct {
	Users      []adminUserResponse `json:"users"`
	Pagination adminPageResponse   `json:"pagination"`
}
type adminRideListResponse struct {
	Rides      []RideResponse    `json:"rides"`
	Pagination adminPageResponse `json:"pagination"`
}
type setUserActiveRequest struct {
	Active *bool `json:"active"`
}

func adminUserResponseOf(user domain.AdminUser) adminUserResponse {
	return adminUserResponse{ID: user.ID, Email: user.Email, FirstName: user.FirstName, LastName: user.LastName, Phone: user.Phone, CreatedAt: user.CreatedAt, IsActive: user.IsActive, Roles: user.Roles}
}

func adminPage(r *http.Request) (int, int, bool) {
	limit, offset := 50, 0
	var err error
	if raw := r.URL.Query().Get("limit"); raw != "" {
		limit, err = strconv.Atoi(raw)
		if err != nil || limit < 1 || limit > 100 {
			return 0, 0, false
		}
	}
	if raw := r.URL.Query().Get("offset"); raw != "" {
		offset, err = strconv.Atoi(raw)
		if err != nil || offset < 0 || offset > 100000 {
			return 0, 0, false
		}
	}
	return limit, offset, true
}

func (h adminHandlers) overview(w http.ResponseWriter, r *http.Request) {
	v, err := h.service.Overview(r.Context())
	if err != nil {
		apperrors.Write(w, r, err)
		return
	}
	httpjson.Write(w, http.StatusOK, adminOverviewResponse{v.Users, v.ActiveUsers, v.Drivers, v.PendingApplications, v.PublishedRides, v.CompletedRides})
}

func (h adminHandlers) users(w http.ResponseWriter, r *http.Request) {
	limit, offset, ok := adminPage(r)
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	role := strings.TrimSpace(r.URL.Query().Get("role"))
	active := strings.TrimSpace(r.URL.Query().Get("active"))
	if !ok || !validation.Text(q, 100, false) || (role != "" && role != "client" && role != "driver" && role != "admin") || (active != "" && active != "true" && active != "false") {
		apperrors.Write(w, r, apperrors.ErrInvalidInput)
		return
	}
	users, more, err := h.service.Users(r.Context(), q, role, active, limit, offset)
	if err != nil {
		apperrors.Write(w, r, err)
		return
	}
	result := make([]adminUserResponse, 0, len(users))
	for _, u := range users {
		result = append(result, adminUserResponseOf(u))
	}
	httpjson.Write(w, http.StatusOK, adminUserListResponse{result, adminPageResponse{limit, offset, more}})
}

func (h adminHandlers) updateUser(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if uuid.Validate(id) != nil {
		apperrors.Write(w, r, apperrors.ErrInvalidInput)
		return
	}
	var input setUserActiveRequest
	if err := decodeBody(w, r, &input); err != nil || input.Active == nil {
		apperrors.Write(w, r, apperrors.ErrInvalidInput)
		return
	}
	user, err := h.service.SetUserActive(r.Context(), id, auth.Current(r.Context()).UserID, *input.Active)
	if err != nil {
		apperrors.Write(w, r, err)
		return
	}
	httpjson.Write(w, http.StatusOK, adminUserResponseOf(user))
}

func (h adminHandlers) rides(w http.ResponseWriter, r *http.Request) {
	limit, offset, ok := adminPage(r)
	status := strings.TrimSpace(r.URL.Query().Get("status"))
	if !ok || (status != "" && status != "published" && status != "in_progress" && status != "completed" && status != "cancelled") {
		apperrors.Write(w, r, apperrors.ErrInvalidInput)
		return
	}
	rides, more, err := h.service.Rides(r.Context(), status, limit, offset)
	if err != nil {
		apperrors.Write(w, r, err)
		return
	}
	result := make([]RideResponse, 0, len(rides))
	for _, ride := range rides {
		result = append(result, rideResponse(ride))
	}
	httpjson.Write(w, http.StatusOK, adminRideListResponse{result, adminPageResponse{limit, offset, more}})
}

func (h adminHandlers) cancelRide(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if uuid.Validate(id) != nil {
		apperrors.Write(w, r, apperrors.ErrInvalidInput)
		return
	}
	ride, err := h.service.CancelRide(r.Context(), id)
	if err != nil {
		apperrors.Write(w, r, err)
		return
	}
	httpjson.Write(w, http.StatusOK, rideResponse(ride))
}
