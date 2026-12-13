package domain

import "time"

type AdminOverview struct {
	Users, ActiveUsers, Drivers, PendingApplications, PublishedRides, CompletedRides int
}

type AdminUser struct {
	ID, Email, FirstName, LastName, Phone string
	CreatedAt                             time.Time
	IsActive                              bool
	Roles                                 []string
}
