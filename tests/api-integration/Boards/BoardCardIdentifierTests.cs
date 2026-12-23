using Coordina.Api.Integration.Tests.Support;

namespace Coordina.Api.Integration.Tests.Boards;

/// <summary>What people call a card: its project's key and its number.</summary>
public sealed class BoardCardIdentifierTests(ApiTestApplicationFactory factory) : ApiTest(factory)
{
  [Fact]
  public async Task Cards_AreNumberedInOrder_AndANumberIsNeverGivenTwice()
  {
    var board = await BoardScope.CreateAsync(Api);
    var key = board.Project.Key;
    var first = await board.AddCardAsync(board.FirstList.Id, "First");
    var second = await board.AddCardAsync(board.FirstList.Id, "Second");

    using var deleted = await board.SendAsync(HttpMethod.Delete, $"/cards/{second.Id}");
    deleted.EnsureSuccessStatusCode();
    var third = await board.AddCardAsync(board.FirstList.Id, "Third");

    Assert.Equal([$"{key}-1", $"{key}-2", $"{key}-3"], [first.Identifier, second.Identifier, third.Identifier]);
  }

  [Fact]
  public async Task ATemplatesCards_AreNumberedInTheBoardsOrder_AndNewOnesFollow()
  {
    var board = await BoardScope.CreateAsync(Api, "AGILE_SCRUM");
    var cards = board.Board.Lists
      .OrderBy(list => list.Position)
      .SelectMany(list => list.Cards.OrderBy(card => card.Position))
      .Select(card => card.Identifier)
      .ToArray();

    var added = await board.AddCardAsync(board.FirstList.Id, "Added");

    Assert.NotEmpty(cards);
    Assert.Equal(Enumerable.Range(1, cards.Length).Select(number => $"{board.Project.Key}-{number}"), cards);
    Assert.Equal($"{board.Project.Key}-{cards.Length + 1}", added.Identifier);
  }

  [Fact]
  public async Task CardsCreatedTogether_GetDistinctNumbers()
  {
    var board = await BoardScope.CreateAsync(Api);

    await Task.WhenAll(Enumerable.Range(0, 12)
      .Select(index => board.SendForAsync<BoardResponse>(
        HttpMethod.Post, $"/lists/{board.FirstList.Id}/cards", new { title = $"Card {index}" })));

    var identifiers = (await board.GetBoardAsync()).Lists.SelectMany(list => list.Cards).Select(card => card.Identifier);
    Assert.Equal(
      Enumerable.Range(1, 12).Select(number => $"{board.Project.Key}-{number}").Order(StringComparer.Ordinal),
      identifiers.Order(StringComparer.Ordinal));
  }

  [Fact]
  public async Task AnIdentifier_KeepsItsNumber_WhenTheCardMovesOrTheProjectChangesKey()
  {
    var board = await BoardScope.CreateAsync(Api);
    var card = await board.AddCardAsync(board.FirstList.Id, "Card");
    var waiting = await board.AddCardAsync(board.FirstList.Id, "Waiting");
    await board.AddDependencyAsync(waiting.Id, card.Id);

    await board.SendForAsync<BoardResponse>(
      HttpMethod.Patch, $"/cards/{card.Id}/move", new { listId = board.Board.Lists.Last().Id });
    await Api.SendForAsync<ProjectResponse>(
      HttpMethod.Patch, board.ProjectPath, board.Owner.AccessToken, new { key = "next" });

    var current = await board.GetBoardAsync();
    Assert.Equal("NEXT-1", current.Card(card.Id).Identifier);
    Assert.Equal("NEXT-1", Assert.Single(current.Card(waiting.Id).Dependencies).Identifier);
  }
}
