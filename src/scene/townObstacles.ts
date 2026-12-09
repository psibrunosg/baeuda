import { HOSPITAL_TOWN_OBSTACLES } from './hospitalLayout';
import { MUSEUM_TOWN_OBSTACLES } from './museumLayout';
import { NEWS_TOWN_OBSTACLES } from './newsStudioLayout';
import { OFFICE_TOWN_OBSTACLES } from './officeStudioLayout';
import { HOTEL_TOWN_OBSTACLES } from './hotelLayout';
import { OBSERVATORY_TOWN_OBSTACLES } from './observatoryLayout';
import { RESTAURANT_TOWN_OBSTACLES } from './restaurantLayout';
import { CINEMA_TOWN_OBSTACLES } from './cinemaLayout';
import { HARBOR_TOWN_OBSTACLES } from './harborLayout';
import { CASTLE_TOWN_OBSTACLES } from './castleLayout';
import { PIER_TOWN_OBSTACLES } from './amusementLayout';
import { HALL_TOWN_OBSTACLES } from './townHallLayout';
import { STATION_TOWN_OBSTACLES } from './stationLayout';
import { SUPERMARKET_TOWN_OBSTACLES } from './supermarketLayout';
import { CITY_SERVICES_TOWN_OBSTACLES } from './cityServicesLayout';
import { LAKE_TOWN_OBSTACLES } from './lakesideLayout';
import { CIVIC_TOWN_OBSTACLES } from './civicStationLayout';
import { SPORTS_TOWN_OBSTACLES } from './sportsParkLayout';
import { lotBox, type Aabb } from './worldNavigation';

/** Static 2D AABB obstacles of the town (buildings, houses, lake, street furniture). Shared by the player's collision and the NPCs' navigation. */
export const TOWN_OBSTACLES: readonly Aabb[] = [
  // Z1: Centro & Gastronomia / Saúde
  lotBox(-3.6, -3.5, 1.3, 1.0), // Fruit Market
  lotBox(0.0, -3.6, 1.5, 1.2), // Corner Café
  lotBox(3.8, -3.5, 1.4, 1.05), // Artisan Bakery
  lotBox(-3.6, 3.4, 1.4, 1.05), // Pizzeria
  lotBox(0.0, 3.4, 1.4, 1.05), // Pharmacy
  lotBox(3.8, 3.4, 1.4, 1.05), // Pet Shop
  lotBox(0.0, 8.8, 1.45, 1.0), // Post & Bank
  lotBox(-11.8, 8.8, 1.5, 1.0), // Baeuda Academy (school)
  // Z2: Bairro Residencial & Cultura (West)
  lotBox(-15.2, -8.2, 1.25, 1.0), // Casa do Leo
  lotBox(-12.2, -8.2, 1.25, 1.0), // Casa da Ana
  lotBox(-9.2, -8.2, 1.25, 1.0), // Casa do Padeiro
  lotBox(-13.8, -3.5, 1.4, 1.05), // Bookshop
  lotBox(-9.8, -3.5, 1.4, 1.05), // Clothing Store
  lotBox(-13.8, 3.4, 1.25, 1.0), // Casa do Músico
  lotBox(-9.8, 3.4, 1.25, 1.0), // Casa da Família
  // Z3: Parque & Lago + Torre do Relógio
  lotBox(0.0, -12.2, 1.45, 1.1), // Clocktower
  lotBox(4.2, -8.2, 2.9, 1.9), // Park Lake
  // Z4: Serviços (East of River)
  lotBox(13.5, -3.5, 1.4, 1.05), // Barber Shop
  lotBox(16.6, -3.5, 1.4, 1.05), // Tech & Phone
  lotBox(13.5, 3.4, 1.4, 1.05), // Tire Shop
  lotBox(16.6, 3.4, 1.4, 1.05), // Construction Site
  ...STATION_TOWN_OBSTACLES,
  ...SUPERMARKET_TOWN_OBSTACLES,
  ...HOSPITAL_TOWN_OBSTACLES,
  ...MUSEUM_TOWN_OBSTACLES,
  ...HOTEL_TOWN_OBSTACLES,
  ...OBSERVATORY_TOWN_OBSTACLES,
  ...HALL_TOWN_OBSTACLES,
  ...NEWS_TOWN_OBSTACLES,
  ...OFFICE_TOWN_OBSTACLES,
  ...CITY_SERVICES_TOWN_OBSTACLES,
  ...LAKE_TOWN_OBSTACLES,
  ...CIVIC_TOWN_OBSTACLES,
  ...RESTAURANT_TOWN_OBSTACLES,
  ...SPORTS_TOWN_OBSTACLES,
  ...CINEMA_TOWN_OBSTACLES,
  ...HARBOR_TOWN_OBSTACLES,
  ...CASTLE_TOWN_OBSTACLES,
  ...PIER_TOWN_OBSTACLES,
  lotBox(-17.1, 9.9, 0.75, 1.8), // Car park bays (left and right of the aisle; see parkingLogic.ts)
  lotBox(-14.1, 9.9, 0.75, 1.8),
  // Z5: Street Furniture along South Promenade
  lotBox(-4.0, 9.2, 0.95, 0.55), // Bus Stop Shelter
  lotBox(4.2, 9.3, 0.7, 0.4), // Seaside Bench
  lotBox(4.2, 8.15, 0.85, 0.52), // Retro Parked Car
];

export function isWaterBlocked(x: number, z: number): boolean {
  // East River channel (X: 9.45..11.75) open only on Bridge 1 (Z: -1.4..0.4) and Bridge 2 (Z: 5.6..7.4)
  if (x > 9.45 && x < 11.75 && z > -8.5) {
    const onBridge1 = z >= -1.4 && z <= 0.4;
    const onBridge2 = z >= 5.6 && z <= 7.4;
    if (!onBridge1 && !onBridge2) return true;
  }
  // South Sea (Z > 12.2) open only on the Wooden Pier (X: -1.15..1.15, Z <= 15.0)
  if (z > 12.2) {
    const onPier = x >= -1.15 && x <= 1.15 && z <= 15.0;
    if (!onPier) return true;
  }
  return false;
}
