using System.Diagnostics;
using Coordina.Api.Integration.Tests.Support;
using Xunit.Abstractions;
using static Coordina.Api.Integration.Tests.Support.DocNodes;

namespace Coordina.Api.Integration.Tests.Documents;

/// <summary>
/// The search measured on reference queries, in French and English, each with
/// the pages someone typing it expects: how many are found, and how high.
/// </summary>
[Collection(TimingTestGroup.Name)]
public sealed class DocSearchQualityTests(ApiTestApplicationFactory factory, ITestOutputHelper output) : ApiTest(factory)
{
  private const int LoadPages = 5000;

  private const int Runs = 15;

  private static readonly (string Title, string Heading, string Text)[] Pages =
  [
    ("Payment specification", "Card payments", "Customers pay by card at checkout. A declined payment shows the reason and lets them try again. Refunds go back to the same card within five days."),
    ("Refund policy", "When we refund", "A customer can ask for their money back within thirty days. Support approves refunds under one hundred euros; the finance team approves the others."),
    ("Release process", "Deploying to production", "Every merge is deployed to staging. A release is tagged on Tuesday, then deployed to production after the smoke tests. Rolling back takes one command."),
    ("Incident of 12 March", "What happened", "The API stopped answering for forty minutes because the database ran out of connections. We raised the pool size and added an alert."),
    ("Onboarding a new colleague", "First week", "Create the accounts, give access to the repositories and plan a pairing session every day. The buddy answers questions."),
    ("Accessibility guide", "Keyboard and contrast", "Everything can be reached from the keyboard. Text keeps a contrast of at least 4.5 to 1. Images have an alternative text."),
    ("Decision: PostgreSQL", "Why one database", "We keep PostgreSQL for search and for data. A separate search engine would be one more thing to run, back up and secure."),
    ("API authentication", "Tokens", "Clients send a bearer token. Access tokens last fifteen minutes and refresh tokens thirty days. Sign-in is limited to five attempts a minute."),
    ("Spécification des factures", "Contenu d'une facture", "Chaque facture porte un numéro, la date d'émission et la TVA. Les factures impayées sont relancées après quinze jours."),
    ("Politique de confidentialité", "Données personnelles", "Nous conservons les données des utilisateurs pendant trois ans. Chacun peut demander leur suppression ou leur export."),
    ("Compte rendu du comité", "Décisions", "Le lancement est repoussé au mois de juin. L'équipe mobile recrute deux développeurs. Le budget publicitaire est réduit."),
    ("Guide de rédaction", "Ton et style", "Écrire des phrases courtes, à la voix active. Éviter le jargon et les anglicismes. Relire à voix haute avant de publier."),
    ("Plan de tests", "Avant chaque livraison", "Vérifier le paiement, la création de compte et l'envoi des courriels sur mobile et sur ordinateur."),
    ("Étude des concurrents", "Ce qu'ils font mieux", "Trois outils offrent une vue calendrier et des rappels. Aucun ne prévoit la date de fin d'un projet."),
    ("Procédure de sauvegarde", "Restaurer", "La base est sauvegardée chaque nuit et gardée trente jours. Une restauration est essayée tous les trimestres."),
    ("Accueil des nouveaux clients", "Premier appel", "Présenter le tableau, importer leurs projets et convenir d'un point après deux semaines.")
  ];

  private static readonly (string Query, string[] Expected)[] Queries =
  [
    ("refund", ["Refund policy", "Payment specification"]),
    ("refunded customers", ["Refund policy", "Payment specification"]),
    ("how to deploy", ["Release process"]),
    ("deployment", ["Release process"]),
    ("production release", ["Release process"]),
    ("database connections", ["Incident of 12 March"]),
    ("12 march", ["Incident of 12 March"]),
    ("search engine", ["Decision: PostgreSQL"]),
    ("access token", ["API authentication"]),
    ("sign in", ["API authentication"]),
    ("keyboard contrast", ["Accessibility guide"]),
    ("onboard", ["Onboarding a new colleague"]),
    ("facture impayée", ["Spécification des factures"]),
    ("tva", ["Spécification des factures"]),
    ("suppression donnees", ["Politique de confidentialité"]),
    ("conserver les données", ["Politique de confidentialité"]),
    ("report du lancement", ["Compte rendu du comité"]),
    ("lancement juin", ["Compte rendu du comité"]),
    ("developpeur mobile", ["Compte rendu du comité"]),
    ("rédiger", ["Guide de rédaction"]),
    ("phrase courte", ["Guide de rédaction"]),
    ("vérification paiement mobile", ["Plan de tests"]),
    ("calendrier", ["Étude des concurrents"]),
    ("restaurer la base", ["Procédure de sauvegarde"]),
    ("sauvegardes", ["Procédure de sauvegarde"]),
    ("importer projet", ["Accueil des nouveaux clients"]),
    ("acessibility", ["Accessibility guide"]),
    ("confidentialite", ["Politique de confidentialité"])
  ];

  [Fact]
  public async Task ReferenceQueries_FindTheirPagesFirst()
  {
    var docs = await DocScope.CreateAsync(Api);

    foreach (var (title, heading, text) in Pages)
    {
      await docs.WriteAsync(title, Heading(heading), Paragraph(text));
    }

    var first = 0;
    var expected = 0;
    var found = 0;
    var returned = 0;

    foreach (var (query, wanted) in Queries)
    {
      var titles = (await docs.SearchAsync(query)).Select(hit => hit.Page.Title).ToArray();
      var right = titles.Intersect(wanted).Count();
      first += titles.Length > 0 && titles[0] == wanted[0] ? 1 : 0;
      expected += wanted.Length;
      found += right;
      returned += titles.Length;

      if (right < wanted.Length || titles.Length > right || titles[0] != wanted[0])
      {
        output.WriteLine($"\"{query}\": [{string.Join(", ", titles)}], expected [{string.Join(", ", wanted)}]");
      }
    }

    output.WriteLine($"{Queries.Length} queries: first result right {first}, recall {found}/{expected}, precision {found}/{returned}.");
    Assert.True(first >= Queries.Length * 0.85, $"The first result is the right one for {first} of {Queries.Length} queries.");
    Assert.True(found >= returned * 0.9, $"{found} of the {returned} pages returned were expected.");
  }

  [Fact]
  public async Task SearchingThousandsOfPages_StaysFast()
  {
    var docs = await DocScope.CreateAsync(Api);
    var first = await docs.WriteAsync("Needle", Paragraph("The word quokka is only here."));
    await Database.ExecuteAsync($"""
      INSERT INTO doc_pages (id, project_id, kind, title, width, access, position, revision, headings, body,
                             created_by_id, created_at, updated_by_id, updated_at)
      SELECT gen_random_uuid(), project_id, 'PAGE', 'Page ' || n, width, access, n, 1, 'Heading ' || n,
             (SELECT string_agg((ARRAY['payment','customer','release','invoice','facture','client','équipe','projet'])[1 + (i * n) % 8]
                                || ' ' || substr(md5((i * n % 4000)::text), 1, 7), ' ')
              FROM generate_series(1, 400) AS i),
             created_by_id, created_at, updated_by_id, updated_at
      FROM doc_pages CROSS JOIN generate_series(1, {LoadPages}) AS n
      WHERE id = '{first.Id}';
      ANALYZE doc_pages;
      """);

    foreach (var query in (string[])["quokka", "payment", "facture client", "pay", "nothinglikethis"])
    {
      var timings = new List<double>();

      for (var run = 0; run < Runs; run++)
      {
        var stopwatch = Stopwatch.StartNew();
        await docs.SearchAsync(query);
        timings.Add(stopwatch.Elapsed.TotalMilliseconds);
      }

      timings.Sort();
      output.WriteLine($"\"{query}\" in {LoadPages} pages of 800 words: median {timings[Runs / 2]:F0} ms, max {timings[^1]:F0} ms.");
      Assert.True(timings[Runs / 2] < 1000, $"\"{query}\" took {timings[Runs / 2]:F0} ms (median).");
    }

    var saves = new List<double>();

    for (var run = 0; run < Runs; run++)
    {
      var text = string.Join(' ', Enumerable.Range(0, 800).Select(word => $"word{run}x{word}"));
      var page = await docs.CreateAsync("Saved");
      var stopwatch = Stopwatch.StartNew();
      using var saved = await docs.SaveAsync(page.Id, Paragraph(text));
      saves.Add(stopwatch.Elapsed.TotalMilliseconds);
      saved.EnsureSuccessStatusCode();
    }

    saves.Sort();
    output.WriteLine($"Saving 800 words, index included: median {saves[Runs / 2]:F0} ms, max {saves[^1]:F0} ms.");
    Assert.True(saves[Runs / 2] < 500, $"Saving a page took {saves[Runs / 2]:F0} ms (median).");
  }
}
