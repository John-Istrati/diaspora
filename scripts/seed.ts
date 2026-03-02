import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRole) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(supabaseUrl, serviceRole);

const seed = {
  DE: {
    name: "Germany",
    cities: ["Berlin", "Munich", "Frankfurt", "Hamburg", "Cologne"]
  },
  ES: {
    name: "Spain",
    cities: ["Madrid", "Barcelona", "Valencia", "Seville", "Malaga"]
  },
  IT: {
    name: "Italy",
    cities: ["Rome", "Milan", "Turin", "Bologna", "Naples"]
  },
  GB: {
    name: "United Kingdom",
    cities: ["London", "Manchester", "Birmingham", "Liverpool", "Leeds"]
  },
  CA: {
    name: "Canada",
    cities: ["Toronto", "Montreal", "Vancouver", "Calgary", "Ottawa"]
  }
} as const;

async function run() {
  for (const [code, payload] of Object.entries(seed)) {
    const { data: country, error: countryError } = await supabase
      .from("countries")
      .upsert({ name: payload.name, code }, { onConflict: "code" })
      .select("id")
      .single();

    if (countryError || !country) {
      throw countryError ?? new Error(`Country upsert failed for ${code}`);
    }

    const cityRows = payload.cities.map((city) => ({
      country_id: country.id,
      name: city,
      lat: null,
      lng: null
    }));

    const { error: cityError } = await supabase
      .from("cities")
      .upsert(cityRows, { onConflict: "country_id,name" });

    if (cityError) {
      throw cityError;
    }
  }

  console.log("Seed completed.");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
