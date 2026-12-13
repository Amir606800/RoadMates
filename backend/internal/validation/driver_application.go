package validation

import (
	"regexp"
	"unicode"
	"unicode/utf8"
)

var pinPattern = regexp.MustCompile(`^[A-Z0-9]{7}$`)
var platePattern = regexp.MustCompile(`^[0-9]{2}-[A-Z]{2}-[0-9]{3}$`)

func PIN(value string) bool   { return pinPattern.MatchString(value) }
func Plate(value string) bool { return platePattern.MatchString(value) }

func VehicleType(value string) bool { return value == "car" || value == "van" || value == "motorcycle" }

var carMakes = map[string]struct{}{
	"Acura": {}, "Alfa Romeo": {}, "Aston Martin": {}, "Audi": {}, "BAIC": {}, "Bentley": {}, "BMW": {}, "BYD": {}, "Cadillac": {}, "Changan": {}, "Chery": {}, "Chevrolet": {}, "Chrysler": {}, "Citroën": {}, "Dacia": {}, "Daewoo": {}, "Daihatsu": {}, "Dodge": {}, "Dongfeng": {}, "Ducati": {}, "Ferrari": {}, "Fiat": {}, "Ford": {}, "Geely": {}, "Genesis": {}, "GMC": {}, "Great Wall": {}, "Harley-Davidson": {}, "Haval": {}, "Honda": {}, "Hyundai": {}, "Infiniti": {}, "Isuzu": {}, "JAC": {}, "Jaguar": {}, "Jeep": {}, "Kawasaki": {}, "Kia": {}, "KTM": {}, "Lamborghini": {}, "Land Rover": {}, "Lexus": {}, "Lincoln": {}, "Maserati": {}, "Mazda": {}, "Mercedes-Benz": {}, "Mini": {}, "Mitsubishi": {}, "Nissan": {}, "Opel": {}, "Peugeot": {}, "Porsche": {}, "Renault": {}, "Rolls-Royce": {}, "Royal Enfield": {}, "Skoda": {}, "Subaru": {}, "Suzuki": {}, "Tesla": {}, "Toyota": {}, "Triumph": {}, "Vespa": {}, "Volkswagen": {}, "Volvo": {}, "Yamaha": {}, "Other": {},
}

func CarMake(value string) bool { _, ok := carMakes[value]; return ok }

func VehicleSeats(vehicleType string, seats int) bool {
	switch vehicleType {
	case "car":
		return seats >= 1 && seats <= 5
	case "van":
		return seats >= 1 && seats <= 8
	case "motorcycle":
		return seats >= 1 && seats <= 2
	default:
		return false
	}
}
func Text(value string, max int, allowNewline bool) bool {
	if !utf8.ValidString(value) || utf8.RuneCountInString(value) > max {
		return false
	}
	for _, c := range value {
		if unicode.IsControl(c) && !(allowNewline && c == '\n') {
			return false
		}
	}
	return true
}
