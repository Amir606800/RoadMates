package service

import (
	"context"

	"roadmates/backend/internal/domain"
)

type AdminStore interface {
	Overview(context.Context) (domain.AdminOverview, error)
	Users(context.Context, string, string, string, int, int) ([]domain.AdminUser, bool, error)
	SetUserActive(context.Context, string, string, bool) (domain.AdminUser, error)
	Rides(context.Context, string, int, int) ([]domain.Ride, bool, error)
	CancelRide(context.Context, string) (domain.Ride, error)
}

type Admin struct {
	store AdminStore
	rides *Rides
}

func NewAdmin(store AdminStore, rides *Rides) *Admin { return &Admin{store: store, rides: rides} }
func (s *Admin) Overview(ctx context.Context) (domain.AdminOverview, error) {
	return s.store.Overview(ctx)
}
func (s *Admin) Users(ctx context.Context, q, role, active string, limit, offset int) ([]domain.AdminUser, bool, error) {
	return s.store.Users(ctx, q, role, active, limit, offset)
}
func (s *Admin) SetUserActive(ctx context.Context, id, actor string, active bool) (domain.AdminUser, error) {
	return s.store.SetUserActive(ctx, id, actor, active)
}
func (s *Admin) Rides(ctx context.Context, status string, limit, offset int) ([]domain.Ride, bool, error) {
	return s.store.Rides(ctx, status, limit, offset)
}
func (s *Admin) CancelRide(ctx context.Context, id string) (domain.Ride, error) {
	ride, err := s.store.CancelRide(ctx, id)
	if err == nil {
		s.rides.InvalidatePublicSearch(ctx)
	}
	return ride, err
}
