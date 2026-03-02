import type { ThreadCategory } from "@/types/db";

export const CATEGORIES: { key: ThreadCategory; label: string }[] = [
  { key: "travel", label: "Călătorii" },
  { key: "documents", label: "Documente" },
  { key: "housing", label: "Locuire" },
  { key: "jobs", label: "Locuri de muncă" },
  { key: "health", label: "Sănătate" },
  { key: "community", label: "Comunitate" },
  { key: "other", label: "Altele" }
];

export const DEFAULT_LANGUAGES = ["Română"];

export const UI = {
  appName: "Diaspora Hub",
  emptyThreads: "Nu există discuții încă. Fii primul.",
  emptyComments: "Nu există comentarii încă.",
  noConversations: "Nu ai conversații încă.",
  unauthorized: "Trebuie să fii autentificat(ă)."
};
