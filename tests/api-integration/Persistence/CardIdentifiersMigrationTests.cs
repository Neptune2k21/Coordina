using Coordina.Api.Integration.Tests.Support;
using Microsoft.EntityFrameworkCore;

namespace Coordina.Api.Integration.Tests.Persistence;

/// <summary>AddCardIdentifiers gives every project a key and every card a number.</summary>
public sealed class CardIdentifiersMigrationTests
{
  private const string Workspace = "10000000-0000-0000-0000-000000000021";
  private const string Board = "30000000-0000-0000-0000-000000000021";
  private const string FirstProject = "20000000-0000-0000-0000-000000000001";

  [Fact]
  public async Task Migration_KeepsValidKeys_DerivesTheOthers_AndNumbersCardsAsTheyWereCreated()
  {
    await using var database = await TestDatabaseServer.CreateDatabaseAtMigrationAsync("AddNameSearch");
    await database.ExecuteAsync($"""
      INSERT INTO workspaces (id, name, created_at) VALUES ('{Workspace}', 'Legacy', now());
      INSERT INTO projects (id, workspace_id, name, key, project_owner_id, status, created_at, updated_at)
      SELECT ('20000000-0000-0000-0000-00000000000' || place)::uuid, '{Workspace}', name, key,
             gen_random_uuid(), 'ACTIVE', now() + place * interval '1 minute', now()
      FROM (VALUES
        (1, 'Website', NULL), (2, 'Webinars', 'WEB'), (3, 'Other site', 'web'), (4, 'Écran d''accueil', ''),
        (5, 'Client portal', 'CLIENT-APP'), (6, '计划', NULL), (7, '2027 roadmap', NULL)) AS legacy(place, name, key);
      INSERT INTO boards (id, workspace_id, project_id, name, template, created_at, updated_at)
      VALUES ('{Board}', '{Workspace}', '{FirstProject}', 'Board', 'BASIC', now(), now());
      INSERT INTO board_lists (id, board_id, workspace_id, project_id, title, position, task_status, created_at, updated_at)
      SELECT ('40000000-0000-0000-0000-00000000000' || place)::uuid, '{Board}', '{Workspace}', '{FirstProject}',
             'List', place, 'TODO', now(), now()
      FROM generate_series(0, 1) AS place;
      INSERT INTO board_cards (id, board_id, list_id, workspace_id, project_id, title, labels, is_completed, position, created_at, updated_at)
      SELECT gen_random_uuid(), '{Board}', ('40000000-0000-0000-0000-00000000000' || list)::uuid, '{Workspace}', '{FirstProject}',
             title, ARRAY[]::text[], FALSE, position, now() + later * interval '1 minute', now()
      FROM (VALUES
        ('Fourth', 0, 0, 1), ('Third', 1, 0, 0), ('Second', 0, 2, 0), ('First', 0, 1, 0)) AS legacy(title, list, position, later);
      """);

    await using (var dbContext = database.CreateDbContext())
    {
      await dbContext.Database.MigrateAsync();
    }

    Assert.Equal("WEB2 WEB OS EDA CP PRJ ROA", await database.ScalarAsync<string>(
      "SELECT string_agg(key, ' ' ORDER BY created_at) FROM projects"));
    Assert.Equal("First Second Third Fourth", await database.ScalarAsync<string>(
      "SELECT string_agg(title, ' ' ORDER BY number) FROM board_cards"));
    Assert.Equal(4, await database.ScalarAsync<int>("SELECT last_card_number FROM boards"));
  }
}
