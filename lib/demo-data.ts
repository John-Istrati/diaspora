import type { City, Country } from "@/types/db";

export const demoCountries: Country[] = [
  { id: 1, name: "Germany", code: "DE" },
  { id: 2, name: "Spain", code: "ES" },
  { id: 3, name: "Italy", code: "IT" },
  { id: 4, name: "United Kingdom", code: "GB" },
  { id: 5, name: "Canada", code: "CA" }
];

export const demoCities: City[] = [
  { id: 101, country_id: 1, name: "Berlin", lat: 52.52, lng: 13.405 },
  { id: 102, country_id: 1, name: "Munich", lat: 48.1351, lng: 11.582 },
  { id: 201, country_id: 2, name: "Madrid", lat: 40.4168, lng: -3.7038 },
  { id: 202, country_id: 2, name: "Barcelona", lat: 41.3874, lng: 2.1686 },
  { id: 301, country_id: 3, name: "Rome", lat: 41.9028, lng: 12.4964 },
  { id: 401, country_id: 4, name: "London", lat: 51.5074, lng: -0.1278 },
  { id: 501, country_id: 5, name: "Toronto", lat: 43.6532, lng: -79.3832 }
];

export const demoDirectory = [
  {
    country_id: 1,
    country_name: "Germany",
    city_id: 101,
    city_name: "Berlin",
    registered_users_count: 42,
    active_threads_30d_count: 18,
    latest_activity_at: new Date().toISOString()
  },
  {
    country_id: 2,
    country_name: "Spain",
    city_id: 201,
    city_name: "Madrid",
    registered_users_count: 28,
    active_threads_30d_count: 12,
    latest_activity_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  },
  {
    country_id: 4,
    country_name: "United Kingdom",
    city_id: 401,
    city_name: "London",
    registered_users_count: 31,
    active_threads_30d_count: 15,
    latest_activity_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
  }
];

export const demoProfiles = [
  {
    id: "demo-ana",
    display_name: "Ana Popescu",
    is_verified: true,
    bio: "Stabilită în Berlin, ajut comunitatea cu acte și relocare.",
    languages: ["Română", "Engleză", "Germană"],
    country_id: 1,
    city_id: 101,
    created_at: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "demo-vlad",
    display_name: "Vlad Ionescu",
    is_verified: false,
    bio: "Mutat recent în Madrid, interesat de piața muncii.",
    languages: ["Română", "Spaniolă"],
    country_id: 2,
    city_id: 201,
    created_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString()
  }
];

export const demoThreads = [
  {
    id: 1,
    author_id: "demo-ana",
    location_country_id: 1,
    location_city_id: 101,
    interest_country_id: 2,
    category: "documents",
    title: "Cum obțin NIE în Spania din Germania?",
    body: "Sunt în Berlin și vreau să mă mut în Valencia. Ce pași recomandați pentru NIE?",
    tags: ["NIE", "acte", "relocare"],
    status: "open",
    is_pinned: false,
    created_at: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    last_activity_at: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    replies_count: 2
  },
  {
    id: 2,
    author_id: "demo-vlad",
    location_country_id: 2,
    location_city_id: 201,
    interest_country_id: 2,
    category: "jobs",
    title: "Joburi entry-level în Madrid pentru români",
    body: "Ce platforme folosiți pentru joburi entry-level și ce a funcționat?",
    tags: ["jobs", "Madrid"],
    status: "open",
    is_pinned: true,
    created_at: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    last_activity_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    replies_count: 1
  }
];

export const demoComments = [
  {
    id: 1,
    thread_id: 1,
    author_id: "demo-vlad",
    parent_comment_id: null,
    body: "Începe cu cita la consulat și vezi sloturile online dimineața.",
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 2,
    thread_id: 1,
    author_id: "demo-ana",
    parent_comment_id: 1,
    body: "Mulțumesc, exact asta căutam.",
    created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 3,
    thread_id: 1,
    author_id: "demo-vlad",
    parent_comment_id: null,
    body: "Ai grijă să ai traduceri legalizate pentru unele acte.",
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  }
];
