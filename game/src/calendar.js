// Trellis & Trowel — Season calendar, multi-day weather forecast, market demand shifts,
// and seasonal botanical contracts that reward forward planning.

import { SEASONS, WEATHER_TYPES, WORLD } from './config.js';
import { CROP_BY_ID } from './crops.js';

/** 15-day seasonal schedule with meaningful weather arcs and market milestones. */
export const SEASON_SCHEDULE = [
  { day: 1, seasonId: 'spring', weather: 'sunny', event: 'Opening', demand: ['radish', 'carrot'], demandMult: 1.25 },
  { day: 2, seasonId: 'spring', weather: 'rain', event: 'Shower', demand: ['radish', 'marigold'], demandMult: 1.3 },
  { day: 3, seasonId: 'spring', weather: 'sunny', event: null, demand: ['radish', 'strawberry'], demandMult: 1.35 },
  { day: 4, seasonId: 'spring', weather: 'breeze', event: 'Bakers', demand: ['carrot', 'strawberry'], demandMult: 1.4 },
  { day: 5, seasonId: 'spring', weather: 'sunny', event: 'Market', demand: ['strawberry', 'marigold', 'carrot'], demandMult: 1.45 },

  { day: 6, seasonId: 'summer', weather: 'sunny', event: 'Dawn', demand: ['strawberry', 'tomato'], demandMult: 1.3 },
  { day: 7, seasonId: 'summer', weather: 'heatwave', event: 'Warm', demand: ['tomato', 'lavender'], demandMult: 1.35 },
  { day: 8, seasonId: 'summer', weather: 'rain', event: 'Rain', demand: ['tomato', 'strawberry'], demandMult: 1.35 },
  { day: 9, seasonId: 'summer', weather: 'heatwave', event: 'Bloom', demand: ['tomato', 'moonmelon', 'lavender'], demandMult: 1.45 },
  { day: 10, seasonId: 'summer', weather: 'sunny', event: 'Solstice', demand: ['moonmelon', 'tomato', 'lavender'], demandMult: 1.55 },

  { day: 11, seasonId: 'autumn', weather: 'breeze', event: 'Harvest', demand: ['carrot', 'lavender'], demandMult: 1.3 },
  { day: 12, seasonId: 'autumn', weather: 'rain', event: 'Mist', demand: ['radish', 'pumpkin'], demandMult: 1.35 },
  { day: 13, seasonId: 'autumn', weather: 'sunny', event: 'Cider', demand: ['pumpkin', 'lavender', 'marigold'], demandMult: 1.45 },
  { day: 14, seasonId: 'autumn', weather: 'frost', event: 'Frost', demand: ['pumpkin', 'carrot'], demandMult: 1.5 },
  { day: 15, seasonId: 'autumn', weather: 'sunny', event: 'Lantern', demand: ['pumpkin', 'lavender', 'carrot'], demandMult: 1.65 },
];

export const SEASON_CONTRACTS = [
  {
    id: 'spring-basket',
    seasonId: 'spring',
    title: 'Spring Market Crate',
    dueDay: 5,
    requirements: [
      { cropId: 'radish', count: 3 },
      { cropId: 'carrot', count: 2 },
    ],
    bonusCoins: 75,
    note: 'Crisp early roots for the Sprout Market.',
  },
  {
    id: 'summer-feast',
    seasonId: 'summer',
    title: 'Solstice Trellis Feast',
    dueDay: 10,
    requirements: [
      { cropId: 'tomato', count: 3 },
      { cropId: 'moonmelon', count: 1 },
    ],
    bonusCoins: 155,
    note: 'Sun-warmed tomatoes & honey melon for the Fair.',
  },
  {
    id: 'autumn-lantern',
    seasonId: 'autumn',
    title: 'Lantern Festival Harvest',
    dueDay: 15,
    requirements: [
      { cropId: 'pumpkin', count: 2 },
      { cropId: 'lavender', count: 2 },
    ],
    bonusCoins: 220,
    note: 'Prized pumpkins & fragrant bundles for closing night.',
  },
];

export function getSeasonForDay(day) {
  const clamped = Math.max(1, Math.min(WORLD.maxDays, day));
  return SEASONS.find((s) => clamped >= s.startDay && clamped <= s.endDay) ?? SEASONS[0];
}

export function getScheduleEntry(day) {
  const idx = (Math.max(1, day) - 1) % SEASON_SCHEDULE.length;
  return SEASON_SCHEDULE[idx];
}

export function getWeatherForDay(day) {
  const entry = getScheduleEntry(day);
  return WEATHER_TYPES[entry.weather] ?? WEATHER_TYPES.sunny;
}

/** Return the 5 days belonging to the current season for the on-screen Season Calendar strip. */
export function getSeasonCalendarStrip(currentDay) {
  const season = getSeasonForDay(currentDay);
  const days = [];
  for (let d = season.startDay; d <= season.endDay; d += 1) {
    const entry = getScheduleEntry(d);
    const weather = WEATHER_TYPES[entry.weather];
    days.push({
      day: d,
      dayInSeason: d - season.startDay + 1,
      weather,
      event: entry.event,
      isToday: d === currentDay,
      isPast: d < currentDay,
      isFestival: d === season.festivalDay,
    });
  }
  return { season, days };
}

/** Compute today's live market price for a harvested crop (including quality & seasonal demand). */
export function getCropMarketPrice(cropId, day, quality = 'standard') {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 0;
  const entry = getScheduleEntry(day);
  const demandBoost = entry.demand.includes(cropId) ? entry.demandMult : 1;
  const qualityMult = quality === 'gold' ? 1.45 : quality === 'silver' ? 1.2 : 1;
  return Math.round(crop.baseSell * demandBoost * qualityMult);
}
