import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const posts = [
  {
    title: 'Diaspora Hub: locul unde dorul devine raspuns',
    subject: 'Comunitate',
    body_html: `
<p><strong>Scriu aceste randuri cu inima deschisa.</strong> Diaspora Hub nu este doar o platforma. Este o mana intinsa intre oameni care au plecat de acasa cu un bagaj mare de sperante si cu un dor greu de dus.</p>
<p>Stiu cum e sa cauti un raspuns simplu intr-un oras strain: unde gasesc un medic bun, cum rezolv un act, cu cine pot vorbi in limba mea cand imi este greu. In astfel de momente, un mesaj de la cineva care "a trecut deja prin asta" poate face diferenta dintre panica si liniste.</p>
<p>De asta am construit Diaspora Hub: sa fim mai aproape unii de altii, chiar daca suntem departe de Moldova sau Romania. Aici nu vindem iluzii. Aici construim incredere, pas cu pas, intre oameni reali.</p>
<p>Daca esti nou venit, sa stii un lucru: nu esti singur. Daca esti aici de ani buni, povestea ta poate deveni lumina pentru altcineva. In fiecare thread, in fiecare comentariu, in fiecare mesaj privat, noi punem o caramida la o comunitate care se ajuta cu demnitate.</p>
<p><em>Cu respect,</em><br/>John Istrati</p>
`
  },
  {
    title: 'Folclorul moldovenesc: radacina care ne tine drepti oriunde am fi',
    subject: 'Cultura',
    body_html: `
<p>Folclorul moldovenesc nu este doar muzica veche sau dans de sarbatoare. Este arhiva vie a felului nostru de a simti lumea.</p>
<p>Doina, hora, colindul, costumul traditional, povestile spuse la masa mare - toate acestea transmit un cod de identitate. Ele spun cine suntem atunci cand ne e dor, atunci cand ne bucuram, atunci cand trecem prin greutati.</p>
<p>In diaspora, folclorul devine si mai valoros. Copiii nostri invata limba mai usor prin cantec. Prieteniile intre familii se leaga in jurul traditiilor. Comunitatea prinde contur cand sarbatorile nu sunt traite in singuratate, ci impreuna.</p>
<p>Va incurajez sa nu lasam folclorul doar pentru festivaluri. Sa-l traim in casele noastre: o melodie la drum lung, o poezie invatata de la bunici, o ie purtata cu mandrie. Nu e despre trecut, e despre continuitate.</p>
<p><em>Atata timp cat ne pastram radacinile, oriunde mergem, nu ne pierdem drumul.</em><br/>John Istrati</p>
`
  },
  {
    title: 'Poveste reala de succes: Irina Rimes, drumul din Moldova spre scena mare',
    subject: 'Povesti de succes',
    body_html: `
<p>Un exemplu real, cunoscut si verificabil, este Irina Rimes. Nascuta in Republica Moldova, ea s-a mutat in Romania dupa 2012 si a trecut printr-o perioada dificila de adaptare, pana sa isi reconstruiasca proiectul artistic.</p>
<p>In anii care au urmat, a ajuns una dintre cele mai apreciate artiste si compozitoare din Romania, cu piese de top, proiecte mari si impact regional. Povestea ei arata ce inseamna perseverenta: nu succes instant, ci munca sustinuta, reinventare si consecventa.</p>
<p>Pentru comunitatea noastra, acest exemplu spune clar: plecarea din tara nu e o ruptura finala, ci poate fi inceputul unui drum nou. Identitatea nu dispare, ci poate deveni chiar forta care te diferentiaza.</p>
<p><strong>Sursa (biografie + context mutare/activitate):</strong><br/>
<a href="https://ro.wikipedia.org/wiki/Irina_Rimes" target="_blank" rel="noopener noreferrer">Wikipedia - Irina Rimes</a><br/>
<a href="https://www.elle.ro/people/irina-rimes-confesiuni-despre-inceputul-carierei-mi-a-fost-mai-greu-856899" target="_blank" rel="noopener noreferrer">ELLE Romania - confesiuni despre mutarea in Romania</a></p>
<p><em>Daca ai un vis, lasa-l sa creasca. Drumul poate fi greu, dar este posibil.</em><br/>John Istrati</p>
`
  }
];

const isMissingBlogTable = (message) =>
  typeof message === 'string' && message.includes("Could not find the table 'public.blog_posts' in the schema cache");

const run = async () => {
  const { data: admins, error: adminErr } = await supabase
    .from('profiles')
    .select('id,display_name,role')
    .eq('role', 'admin')
    .order('created_at', { ascending: false })
    .limit(1);

  if (adminErr) throw new Error(`Admin lookup failed: ${adminErr.message}`);
  if (!admins || !admins.length) throw new Error('No admin/super_admin profile found.');

  const author = admins[0];

  const { error: renameErr } = await supabase
    .from('profiles')
    .update({ display_name: 'John Istrati' })
    .eq('id', author.id);

  if (renameErr) {
    console.warn('Display name update warning:', renameErr.message);
  }

  const { data: existing, error: existingErr } = await supabase
    .from('blog_posts')
    .select('id,title')
    .in('title', posts.map((p) => p.title));

  if (existingErr) {
    if (isMissingBlogTable(existingErr.message)) {
      throw new Error(
        'blog_posts is missing in Supabase. Run supabase/migrations/202603010006_blog_module.sql first, then rerun this script.'
      );
    }
    throw new Error(`Existing posts lookup failed: ${existingErr.message}`);
  }

  const existingTitles = new Set((existing || []).map((p) => p.title));
  const toInsert = posts
    .filter((p) => !existingTitles.has(p.title))
    .map((p) => ({
      author_id: author.id,
      subject: p.subject,
      title: p.title,
      body_html: p.body_html,
      status: 'published'
    }));

  if (toInsert.length) {
    const { error: insertErr } = await supabase.from('blog_posts').insert(toInsert);
    if (insertErr) {
      if (isMissingBlogTable(insertErr.message)) {
        throw new Error(
          'blog_posts is missing in Supabase. Run supabase/migrations/202603010006_blog_module.sql first, then rerun this script.'
        );
      }
      throw new Error(`Insert failed: ${insertErr.message}`);
    }
  }

  const { data: created, error: createdErr } = await supabase
    .from('blog_posts')
    .select('id,title,status,published_at')
    .eq('author_id', author.id)
    .in('title', posts.map((p) => p.title))
    .order('id', { ascending: true });

  if (createdErr) throw new Error(`Fetch created posts failed: ${createdErr.message}`);

  console.log(JSON.stringify({
    author_id: author.id,
    author_name: 'John Istrati',
    inserted_now: toInsert.length,
    posts: created
  }, null, 2));
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
