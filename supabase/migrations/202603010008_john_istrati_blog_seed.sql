-- Seed 3 blog posts authored by the latest admin profile (John Istrati)
-- Requires migration 202603010006_blog_module.sql to be applied first.

do $$
begin
  if not exists (
    select 1
    from information_schema.tables
    where table_schema = 'public' and table_name = 'blog_posts'
  ) then
    raise notice 'blog_posts table does not exist. Run 202603010006_blog_module.sql first.';
    return;
  end if;
end;
$$;

with admin_author as (
  select id
  from public.profiles
  where role = 'admin'
  order by created_at desc
  limit 1
)
update public.profiles p
set display_name = 'John Istrati'
from admin_author a
where p.id = a.id;

with admin_author as (
  select id
  from public.profiles
  where role = 'admin'
  order by created_at desc
  limit 1
)
insert into public.blog_posts (author_id, subject, title, body_html, status)
select
  a.id,
  v.subject,
  v.title,
  v.body_html,
  'published'::public.blog_post_status
from admin_author a
cross join (
  values
    (
      'Comunitate',
      'Diaspora Hub: locul unde dorul devine raspuns',
      '<p><strong>Scriu aceste randuri cu inima deschisa.</strong> Diaspora Hub nu este doar o platforma. Este o mana intinsa intre oameni care au plecat de acasa cu un bagaj mare de sperante si cu un dor greu de dus.</p><p>Stiu cum e sa cauti un raspuns simplu intr-un oras strain: unde gasesc un medic bun, cum rezolv un act, cu cine pot vorbi in limba mea cand imi este greu. In astfel de momente, un mesaj de la cineva care "a trecut deja prin asta" poate face diferenta dintre panica si liniste.</p><p>De asta am construit Diaspora Hub: sa fim mai aproape unii de altii, chiar daca suntem departe de Moldova sau Romania. Aici nu vindem iluzii. Aici construim incredere, pas cu pas, intre oameni reali.</p><p>Daca esti nou venit, sa stii un lucru: nu esti singur. Daca esti aici de ani buni, povestea ta poate deveni lumina pentru altcineva. In fiecare thread, in fiecare comentariu, in fiecare mesaj privat, noi punem o caramida la o comunitate care se ajuta cu demnitate.</p><p><em>Cu respect,</em><br/>John Istrati</p>'
    ),
    (
      'Cultura',
      'Folclorul moldovenesc: radacina care ne tine drepti oriunde am fi',
      '<p>Folclorul moldovenesc nu este doar muzica veche sau dans de sarbatoare. Este arhiva vie a felului nostru de a simti lumea.</p><p>Doina, hora, colindul, costumul traditional, povestile spuse la masa mare - toate acestea transmit un cod de identitate. Ele spun cine suntem atunci cand ne e dor, atunci cand ne bucuram, atunci cand trecem prin greutati.</p><p>In diaspora, folclorul devine si mai valoros. Copiii nostri invata limba mai usor prin cantec. Prieteniile intre familii se leaga in jurul traditiilor. Comunitatea prinde contur cand sarbatorile nu sunt traite in singuratate, ci impreuna.</p><p>Va incurajez sa nu lasam folclorul doar pentru festivaluri. Sa-l traim in casele noastre: o melodie la drum lung, o poezie invatata de la bunici, o ie purtata cu mandrie. Nu e despre trecut, e despre continuitate.</p><p><em>Atata timp cat ne pastram radacinile, oriunde mergem, nu ne pierdem drumul.</em><br/>John Istrati</p>'
    ),
    (
      'Povesti de succes',
      'Poveste reala de succes: Irina Rimes, drumul din Moldova spre scena mare',
      '<p>Un exemplu real, cunoscut si verificabil, este Irina Rimes. Nascuta in Republica Moldova, ea s-a mutat in Romania dupa 2012 si a trecut printr-o perioada dificila de adaptare, pana sa isi reconstruiasca proiectul artistic.</p><p>In anii care au urmat, a ajuns una dintre cele mai apreciate artiste si compozitoare din Romania, cu piese de top, proiecte mari si impact regional. Povestea ei arata ce inseamna perseverenta: nu succes instant, ci munca sustinuta, reinventare si consecventa.</p><p>Pentru comunitatea noastra, acest exemplu spune clar: plecarea din tara nu e o ruptura finala, ci poate fi inceputul unui drum nou. Identitatea nu dispare, ci poate deveni chiar forta care te diferentiaza.</p><p><strong>Sursa (biografie + context mutare/activitate):</strong><br/><a href="https://ro.wikipedia.org/wiki/Irina_Rimes" target="_blank" rel="noopener noreferrer">Wikipedia - Irina Rimes</a><br/><a href="https://www.elle.ro/people/irina-rimes-confesiuni-despre-inceputul-carierei-mi-a-fost-mai-greu-856899" target="_blank" rel="noopener noreferrer">ELLE Romania - confesiuni despre mutarea in Romania</a></p><p><em>Daca ai un vis, lasa-l sa creasca. Drumul poate fi greu, dar este posibil.</em><br/>John Istrati</p>'
    )
) as v(subject, title, body_html)
where not exists (
  select 1
  from public.blog_posts bp
  where bp.title = v.title
);
