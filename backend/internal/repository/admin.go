package repository

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"roadmates/backend/internal/apperrors"
	"roadmates/backend/internal/domain"
)

type Admin struct{ pool *pgxpool.Pool }

func NewAdmin(pool *pgxpool.Pool) *Admin { return &Admin{pool} }

func (r *Admin) Overview(ctx context.Context) (domain.AdminOverview, error) {
	var v domain.AdminOverview
	err := r.pool.QueryRow(ctx, `SELECT
 (SELECT count(*) FROM users),
 (SELECT count(*) FROM users WHERE is_active),
 (SELECT count(DISTINCT user_id) FROM user_roles WHERE role='driver'),
 (SELECT count(*) FROM driver_applications WHERE status='pending'),
 (SELECT count(*) FROM rides WHERE status='published'),
 (SELECT count(*) FROM rides WHERE status='completed')`).Scan(&v.Users, &v.ActiveUsers, &v.Drivers, &v.PendingApplications, &v.PublishedRides, &v.CompletedRides)
	return v, err
}

func (r *Admin) Users(ctx context.Context, query, role, active string, limit, offset int) ([]domain.AdminUser, bool, error) {
	rows, err := r.pool.Query(ctx, `SELECT u.id::text,u.email,u.first_name,u.last_name,u.phone,u.created_at,u.is_active,
 COALESCE(array_agg(ur.role ORDER BY ur.role) FILTER (WHERE ur.role IS NOT NULL),'{}'::text[])
 FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id
 WHERE ($1='' OR u.email ILIKE '%'||$1||'%' OR u.first_name ILIKE '%'||$1||'%' OR u.last_name ILIKE '%'||$1||'%' OR u.phone ILIKE '%'||$1||'%')
 AND ($2='' OR EXISTS(SELECT 1 FROM user_roles fx WHERE fx.user_id=u.id AND fx.role=$2))
 AND ($3='' OR u.is_active=($3='true'))
 GROUP BY u.id ORDER BY u.created_at DESC,u.id LIMIT $4 OFFSET $5`, query, role, active, limit+1, offset)
	if err != nil {
		return nil, false, err
	}
	defer rows.Close()
	items := make([]domain.AdminUser, 0)
	for rows.Next() {
		var u domain.AdminUser
		if err := rows.Scan(&u.ID, &u.Email, &u.FirstName, &u.LastName, &u.Phone, &u.CreatedAt, &u.IsActive, &u.Roles); err != nil {
			return nil, false, err
		}
		items = append(items, u)
	}
	if err := rows.Err(); err != nil {
		return nil, false, err
	}
	more := len(items) > limit
	if more {
		items = items[:limit]
	}
	return items, more, nil
}

func (r *Admin) SetUserActive(ctx context.Context, id, actor string, active bool) (domain.AdminUser, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return domain.AdminUser{}, err
	}
	defer tx.Rollback(ctx)
	var isAdmin bool
	err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=u.id AND role='admin') FROM users u WHERE u.id=$1 FOR UPDATE`, id).Scan(&isAdmin)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.AdminUser{}, apperrors.ErrNotFound
	}
	if err != nil {
		return domain.AdminUser{}, err
	}
	if id == actor {
		return domain.AdminUser{}, apperrors.ErrForbidden
	}
	if isAdmin && !active {
		if _, err = tx.Exec(ctx, `SELECT pg_advisory_xact_lock(78233109)`); err != nil {
			return domain.AdminUser{}, err
		}
		var activeAdmins int
		if err = tx.QueryRow(ctx, `SELECT count(*) FROM users u WHERE u.is_active AND EXISTS(SELECT 1 FROM user_roles WHERE user_id=u.id AND role='admin')`).Scan(&activeAdmins); err != nil {
			return domain.AdminUser{}, err
		}
		if activeAdmins <= 1 {
			return domain.AdminUser{}, apperrors.ErrLastAdmin
		}
	}
	if _, err = tx.Exec(ctx, `UPDATE users SET is_active=$2 WHERE id=$1`, id, active); err != nil {
		return domain.AdminUser{}, err
	}
	if !active {
		if _, err = tx.Exec(ctx, `UPDATE refresh_tokens SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1`, id); err != nil {
			return domain.AdminUser{}, err
		}
	}
	var u domain.AdminUser
	err = tx.QueryRow(ctx, `SELECT u.id::text,u.email,u.first_name,u.last_name,u.phone,u.created_at,u.is_active,
 COALESCE(array_agg(ur.role ORDER BY ur.role) FILTER (WHERE ur.role IS NOT NULL),'{}'::text[])
 FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.id WHERE u.id=$1 GROUP BY u.id`, id).Scan(&u.ID, &u.Email, &u.FirstName, &u.LastName, &u.Phone, &u.CreatedAt, &u.IsActive, &u.Roles)
	if err != nil {
		return domain.AdminUser{}, err
	}
	if err = tx.Commit(ctx); err != nil {
		return domain.AdminUser{}, err
	}
	return u, nil
}

func (r *Admin) Rides(ctx context.Context, status string, limit, offset int) ([]domain.Ride, bool, error) {
	rows, err := r.pool.Query(ctx, rideSelect+`WHERE ($1='' OR r.status=$1) ORDER BY r.departure_at DESC,r.id LIMIT $2 OFFSET $3`, status, limit+1, offset)
	if err != nil {
		return nil, false, err
	}
	defer rows.Close()
	items := make([]domain.Ride, 0)
	for rows.Next() {
		item, err := scanRide(rows)
		if err != nil {
			return nil, false, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, false, err
	}
	more := len(items) > limit
	if more {
		items = items[:limit]
	}
	return items, more, nil
}

func (r *Admin) CancelRide(ctx context.Context, id string) (domain.Ride, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return domain.Ride{}, err
	}
	defer tx.Rollback(ctx)
	var status string
	err = tx.QueryRow(ctx, `SELECT status FROM rides WHERE id=$1 FOR UPDATE`, id).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.Ride{}, apperrors.ErrNotFound
	}
	if err != nil {
		return domain.Ride{}, err
	}
	if status != "published" && status != "in_progress" {
		return domain.Ride{}, apperrors.ErrRideNotActive
	}
	if _, err = tx.Exec(ctx, `UPDATE rides SET status='cancelled' WHERE id=$1`, id); err != nil {
		return domain.Ride{}, err
	}
	item, err := scanRide(tx.QueryRow(ctx, rideSelect+`WHERE r.id=$1`, id))
	if err != nil {
		return domain.Ride{}, err
	}
	if err = tx.Commit(ctx); err != nil {
		return domain.Ride{}, err
	}
	return item, nil
}
