import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

type CountrySeed = {
  code: string;
  name: string;
  cities: string[];
};

type Persona = {
  slug: string;
  displayName: string;
  bio: string;
  languages: string[];
  countryCode: "DE" | "IT" | "US";
  cityName: string;
};

type SeedIdentity = Persona & {
  id: string;
  email: string;
  password: string;
  avatarUrl: string;
  countryId: number;
  cityId: number;
  createdAt: string;
};

type ThreadSeed = {
  id: number;
  ownerId: string;
  createdAt: string;
  lastActivityAt: string;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY"
  );
}

const admin = createClient(supabaseUrl, serviceRoleKey);

const MARKER_TAG = "seed-community-v1";
const DEFAULT_PASSWORD = "DiasporaHub!2026";

const countrySeeds: CountrySeed[] = [
  {
    code: "DE",
    name: "Germany",
    cities: ["Berlin", "Munich", "Frankfurt", "Hamburg", "Cologne"]
  },
  {
    code: "IT",
    name: "Italy",
    cities: ["Rome", "Milan", "Turin", "Bologna", "Naples"]
  },
  {
    code: "US",
    name: "United States",
    cities: ["New York", "Chicago", "Los Angeles", "Miami", "Seattle"]
  }
];

const personas: Persona[] = [
  {
    slug: "de-ana",
    displayName: "Ana Rusu",
    bio: "Locuiesc în Berlin din 2019. Ajut cu acte, Anmeldung, mutare și integrare pentru familii noi.",
    languages: ["Română", "Germană", "Engleză"],
    countryCode: "DE",
    cityName: "Berlin"
  },
  {
    slug: "de-victor",
    displayName: "Victor Cebotari",
    bio: "În Munich de peste 7 ani. Lucrez în IT și ofer sfaturi practice pentru chirie și joburi tech.",
    languages: ["Română", "Germană", "Engleză"],
    countryCode: "DE",
    cityName: "Munich"
  },
  {
    slug: "de-doina",
    displayName: "Doina Melnic",
    bio: "Stabilită în Frankfurt. Pot ghida pe zona de documente, asigurare medicală și înscrieri locale.",
    languages: ["Română", "Germană"],
    countryCode: "DE",
    cityName: "Frankfurt"
  },
  {
    slug: "de-sergiu",
    displayName: "Sergiu Popa",
    bio: "Hamburg e baza mea de 6+ ani. Cunosc foarte bine piața de joburi logistice și transport.",
    languages: ["Română", "Germană", "Rusă"],
    countryCode: "DE",
    cityName: "Hamburg"
  },
  {
    slug: "de-lilia",
    displayName: "Lilia Grosu",
    bio: "În Cologne din 2018. Mă implic în comunitate și evenimente pentru noii veniți.",
    languages: ["Română", "Germană", "Engleză"],
    countryCode: "DE",
    cityName: "Cologne"
  },
  {
    slug: "de-nicu",
    displayName: "Nicu Bodrug",
    bio: "Berlin, antreprenor mic business. Ajut cu pași practici pentru deschiderea activității.",
    languages: ["Română", "Germană"],
    countryCode: "DE",
    cityName: "Berlin"
  },
  {
    slug: "de-irina",
    displayName: "Irina Moraru",
    bio: "Munich, HR specialist. Pot oferi feedback pe CV și pe procesul de interviu în Germania.",
    languages: ["Română", "Germană", "Engleză"],
    countryCode: "DE",
    cityName: "Munich"
  },
  {
    slug: "it-alex",
    displayName: "Alex Buga",
    bio: "Stau în Rome din 2020. Cunosc bine traseul pentru documente, codice fiscale și rezidență.",
    languages: ["Română", "Italiană", "Engleză"],
    countryCode: "IT",
    cityName: "Rome"
  },
  {
    slug: "it-marina",
    displayName: "Marina Bejan",
    bio: "Milan, domeniul retail. Ofer suport pentru chirie, contracte și navigarea birocrației locale.",
    languages: ["Română", "Italiană"],
    countryCode: "IT",
    cityName: "Milan"
  },
  {
    slug: "it-vasile",
    displayName: "Vasile Munteanu",
    bio: "În Bologna de 8 ani. Conectez moldoveni pentru comunitate și recomandări de servicii.",
    languages: ["Română", "Italiană", "Rusă"],
    countryCode: "IT",
    cityName: "Bologna"
  },
  {
    slug: "us-elena",
    displayName: "Elena Frunză",
    bio: "New York, relocation coach pentru familii. Pot ajuta cu adaptare și servicii locale.",
    languages: ["Română", "Engleză"],
    countryCode: "US",
    cityName: "New York"
  },
  {
    slug: "us-gheorghe",
    displayName: "Gheorghe Caraman",
    bio: "Chicago, lucrez în construcții. Ofer sfaturi pentru început, acte și certificări locale.",
    languages: ["Română", "Engleză"],
    countryCode: "US",
    cityName: "Chicago"
  },
  {
    slug: "us-oxana",
    displayName: "Oxana Sîrbu",
    bio: "Miami, activă în comunitatea moldovenească. Ajut cu rețele locale și orientare rapidă.",
    languages: ["Română", "Engleză", "Spaniolă"],
    countryCode: "US",
    cityName: "Miami"
  }
];

const categories = ["travel", "documents", "housing", "jobs", "health", "community", "other"] as const;

const titleTemplates = [
  "Sfaturi actualizate pentru început în {city}",
  "Cum găsesc rapid informațiile corecte despre acte în {city}?",
  "Checklist util pentru românii nou-veniți în {city}",
  "Resurse validate de comunitate pentru {city}",
  "Întrebări frecvente despre viața în {city}"
];

const bodyTemplates = [
  "Salut comunitate! Las aici pașii care m-au ajutat în primele luni în {city}. Dacă aveți update-uri noi pentru 2026, completați în comentarii ca să păstrăm threadul util.",
  "Am centralizat câteva recomandări pentru cei care ajung în {city}: acte locale, transport, grupuri utile și contacte verificate. Ce a funcționat la voi cel mai bine?",
  "Propun să ținem acest thread ca ghid practic pentru {city}. Orice experiență reală despre documente, chirie, joburi sau medic de familie este binevenită.",
  "Pentru cei care pleacă din {fromCountry} spre {interestCountry}, haideți să adunăm sfaturi concrete și actualizate. Scrieți pașii care v-au economisit timp în {city}."
];

const commentTemplates = [
  "Confirm, pașii din postare sunt buni. Eu am reușit mai rapid după ce am programat online din timp.",
  "Foarte util threadul. Pentru chirie, recomand să pregătiți documentele înainte de prima vizionare.",
  "La mine a funcționat să cer lista exactă de acte pe email înainte de programare.",
  "Adaug și eu: în orașul meu comunitatea locală de români m-a ajutat mult cu recomandări.",
  "Bun rezumat. Pentru cine caută job, profilul CV în format local face diferența.",
  "Mulțumesc pentru info. Am aplicat acești pași și chiar au redus timpul de așteptare.",
  "Țineți cont și de asigurare medicală; e bine să fie clarificată din primele săptămâni."
];

function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function addDays(dateIso: string, days: number) {
  return new Date(new Date(dateIso).getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

function avatarUrl(displayName: string) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName)}`;
}

function seededIndex(seed: number, modulo: number) {
  return ((seed * 37 + 17) % modulo + modulo) % modulo;
}

async function findUserByEmail(client: SupabaseClient, email: string): Promise<User | null> {
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (!data.users.length) break;
  }
  return null;
}

async function ensureCountriesAndCities() {
  const countryIdByCode = new Map<string, number>();

  for (const country of countrySeeds) {
    const { data, error } = await admin
      .from("countries")
      .upsert({ code: country.code, name: country.name }, { onConflict: "code" })
      .select("id,code")
      .single();

    if (error || !data) {
      throw error ?? new Error(`Could not upsert country ${country.code}`);
    }

    countryIdByCode.set(country.code, data.id);

    const cityRows = country.cities.map((city) => ({
      country_id: data.id,
      name: city,
      lat: null,
      lng: null
    }));

    const { error: cityError } = await admin
      .from("cities")
      .upsert(cityRows, { onConflict: "country_id,name" });

    if (cityError) throw cityError;
  }

  const { data: cityRows, error: cityLoadError } = await admin
    .from("cities")
    .select("id,country_id,name")
    .in("country_id", Array.from(countryIdByCode.values()));

  if (cityLoadError || !cityRows) throw cityLoadError ?? new Error("Could not load cities");

  const cityIdByCountryAndName = new Map<string, number>();
  for (const row of cityRows) {
    cityIdByCountryAndName.set(`${row.country_id}:${row.name}`, row.id);
  }

  return {
    countryIdByCode,
    cityIdByCountryAndName
  };
}

async function ensureUsersAndProfiles() {
  const { countryIdByCode, cityIdByCountryAndName } = await ensureCountriesAndCities();
  const identities: SeedIdentity[] = [];
  let hasAvatarColumn = true;

  const avatarProbe = await admin.from("profiles").select("avatar_url").limit(1);
  if (avatarProbe.error && /avatar_url|column/i.test(avatarProbe.error.message)) {
    hasAvatarColumn = false;
    console.warn(
      "Warning: column public.profiles.avatar_url is missing. Run migration 202603010004_profiles_avatar.sql for profile photos."
    );
  }

  for (let i = 0; i < personas.length; i += 1) {
    const persona = personas[i];
    const email = `community.${persona.slug}@diasporahub.local`;
    const password = DEFAULT_PASSWORD;

    let user: User | null = null;

    const createResult = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        display_name: persona.displayName
      }
    });

    if (createResult.error) {
      const isAlreadyThere = /already|registered|exists/i.test(createResult.error.message);
      if (!isAlreadyThere) {
        throw createResult.error;
      }

      user = await findUserByEmail(admin, email);
      if (!user) {
        throw new Error(`User exists but could not be loaded: ${email}`);
      }
    } else {
      user = createResult.data.user;
    }

    if (!user) {
      throw new Error(`Could not resolve user: ${email}`);
    }

    const { error: updateUserError } = await admin.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
      user_metadata: {
        display_name: persona.displayName
      }
    });

    if (updateUserError) throw updateUserError;

    const countryId = countryIdByCode.get(persona.countryCode);
    if (!countryId) throw new Error(`Missing country id for ${persona.countryCode}`);

    const cityId = cityIdByCountryAndName.get(`${countryId}:${persona.cityName}`);
    if (!cityId) throw new Error(`Missing city id for ${persona.cityName}`);

    const createdAt = daysAgo(220 + (i % 29)).toISOString();

    const profilePayload: Record<string, unknown> = {
      id: user.id,
      display_name: persona.displayName,
      bio: persona.bio,
      country_id: countryId,
      city_id: cityId,
      languages: persona.languages,
      is_verified: true,
      role: "user",
      created_at: createdAt,
      updated_at: addDays(createdAt, 7)
    };

    if (hasAvatarColumn) {
      profilePayload.avatar_url = avatarUrl(persona.displayName);
    }

    const { error: profileError } = await admin
      .from("profiles")
      .upsert(profilePayload, { onConflict: "id" });

    if (profileError) throw profileError;

    identities.push({
      ...persona,
      id: user.id,
      email,
      password,
      avatarUrl: String(profilePayload.avatar_url ?? ""),
      countryId,
      cityId,
      createdAt
    });
  }

  return identities;
}

async function clearPreviousMockData() {
  const { data: existingThreads, error: existingError } = await admin
    .from("threads")
    .select("id")
    .contains("tags", [MARKER_TAG]);

  if (existingError) throw existingError;
  if (!existingThreads?.length) return;

  const threadIds = existingThreads.map((item) => item.id);
  const { error: deleteThreadsError } = await admin.from("threads").delete().in("id", threadIds);
  if (deleteThreadsError) throw deleteThreadsError;
}

async function loginAs(identity: SeedIdentity) {
  const client = createClient(supabaseUrl!, anonKey!);
  const { error } = await client.auth.signInWithPassword({
    email: identity.email,
    password: identity.password
  });

  if (error) {
    throw new Error(`Sign in failed for ${identity.email}: ${error.message}`);
  }

  return client;
}

function chooseInterestCountry(currentCountryId: number, allCountryIds: number[], seed: number) {
  let selected = allCountryIds[seededIndex(seed, allCountryIds.length)];
  if (selected === currentCountryId) {
    selected = allCountryIds[(seededIndex(seed + 3, allCountryIds.length) + 1) % allCountryIds.length];
  }
  return selected;
}

async function seedThreadsAndComments(identities: SeedIdentity[]) {
  const userClients = new Map<string, SupabaseClient>();
  for (const identity of identities) {
    userClients.set(identity.id, await loginAs(identity));
  }

  const { data: countryRows, error: countryError } = await admin
    .from("countries")
    .select("id")
    .in("code", ["DE", "IT", "US", "ES", "GB", "CA"]);

  if (countryError || !countryRows?.length) {
    throw countryError ?? new Error("Could not load countries for interest targets");
  }

  const allCountryIds = countryRows.map((row) => row.id);
  const seededThreads: ThreadSeed[] = [];

  for (let i = 0; i < identities.length; i += 1) {
    const identity = identities[i];
    const client = userClients.get(identity.id);
    if (!client) throw new Error(`Missing client for ${identity.email}`);

    const threadCount = 1 + (i % 3);

    for (let t = 0; t < threadCount; t += 1) {
      const category = categories[(i + t) % categories.length];
      const interestCountryId = chooseInterestCountry(identity.countryId, allCountryIds, i + t + 11);
      const titleTemplate = titleTemplates[(i + t) % titleTemplates.length];
      const bodyTemplate = bodyTemplates[(i + t) % bodyTemplates.length];

      const threadCreatedAt = addDays(identity.createdAt, 12 + t * 11 + (i % 5));

      const title = titleTemplate.replaceAll("{city}", identity.cityName);
      const body = bodyTemplate
        .replaceAll("{city}", identity.cityName)
        .replaceAll("{fromCountry}", identity.countryCode)
        .replaceAll("{interestCountry}", String(interestCountryId));

      const { data: thread, error: threadError } = await client
        .from("threads")
        .insert({
          author_id: identity.id,
          location_country_id: identity.countryId,
          location_city_id: identity.cityId,
          interest_country_id: interestCountryId,
          category,
          title,
          body,
          tags: [MARKER_TAG, identity.countryCode.toLowerCase(), identity.cityName.toLowerCase()],
          status: "open",
          is_pinned: false,
          created_at: threadCreatedAt,
          updated_at: threadCreatedAt,
          last_activity_at: threadCreatedAt
        })
        .select("id")
        .single();

      if (threadError || !thread) {
        throw threadError ?? new Error(`Thread insert failed for ${identity.email}`);
      }

      seededThreads.push({
        id: thread.id,
        ownerId: identity.id,
        createdAt: threadCreatedAt,
        lastActivityAt: threadCreatedAt
      });
    }
  }

  for (let threadIndex = 0; threadIndex < seededThreads.length; threadIndex += 1) {
    const thread = seededThreads[threadIndex];
    const parentCount = 3 + (threadIndex % 3);

    let latestActivityAt = thread.createdAt;

    for (let c = 0; c < parentCount; c += 1) {
      const commenters = identities.filter((identity) => identity.id !== thread.ownerId);
      const commenter = commenters[(threadIndex + c) % commenters.length];
      const commenterClient = userClients.get(commenter.id);
      if (!commenterClient) throw new Error(`Missing commenter client ${commenter.email}`);

      const commentCreatedAt = addDays(thread.createdAt, 2 + c * 2);
      latestActivityAt = commentCreatedAt;

      const parentBody = commentTemplates[(threadIndex + c) % commentTemplates.length];

      const { data: parentComment, error: parentError } = await commenterClient
        .from("comments")
        .insert({
          thread_id: thread.id,
          author_id: commenter.id,
          body: parentBody,
          status: "active",
          created_at: commentCreatedAt,
          updated_at: commentCreatedAt
        })
        .select("id")
        .single();

      if (parentError || !parentComment) {
        throw parentError ?? new Error(`Comment insert failed for thread ${thread.id}`);
      }

      if ((threadIndex + c) % 2 === 0) {
        const repliers = identities.filter(
          (identity) => identity.id !== commenter.id && identity.id !== thread.ownerId
        );
        const replier = repliers[(threadIndex + c + 2) % repliers.length];
        const replierClient = userClients.get(replier.id);
        if (!replierClient) throw new Error(`Missing replier client ${replier.email}`);

        const replyCreatedAt = addDays(commentCreatedAt, 1);
        latestActivityAt = replyCreatedAt;

        const { error: replyError } = await replierClient.from("comments").insert({
          thread_id: thread.id,
          author_id: replier.id,
          parent_comment_id: parentComment.id,
          body: "Mulțumesc, confirm și eu. Acest pas a fost util și în cazul meu.",
          status: "active",
          created_at: replyCreatedAt,
          updated_at: replyCreatedAt
        });

        if (replyError) throw replyError;
      }
    }

    thread.lastActivityAt = latestActivityAt;
  }

  for (const thread of seededThreads) {
    const { error } = await admin
      .from("threads")
      .update({ last_activity_at: thread.lastActivityAt })
      .eq("id", thread.id);

    if (error) throw error;
  }

  return { threadCount: seededThreads.length };
}

async function run() {
  await clearPreviousMockData();

  const identities = await ensureUsersAndProfiles();
  const { threadCount } = await seedThreadsAndComments(identities);

  const { count: profileCount, error: profileCountError } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .in(
      "id",
      identities.map((item) => item.id)
    );

  if (profileCountError) throw profileCountError;

  const { count: commentCount, error: commentCountError } = await admin
    .from("comments")
    .select("id", { count: "exact", head: true })
    .in(
      "author_id",
      identities.map((item) => item.id)
    );

  if (commentCountError) throw commentCountError;

  console.log(
    JSON.stringify(
      {
        ok: true,
        users_seeded: identities.length,
        users_by_country: {
          germany: identities.filter((item) => item.countryCode === "DE").length,
          italy: identities.filter((item) => item.countryCode === "IT").length,
          united_states: identities.filter((item) => item.countryCode === "US").length
        },
        threads_seeded: threadCount,
        comments_by_seeded_users: commentCount,
        seeded_profiles_present: profileCount,
        password_for_seeded_accounts: DEFAULT_PASSWORD
      },
      null,
      2
    )
  );
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
