using Coordina.Api.Shared.Ordering;

namespace Coordina.Api.Unit.Tests.Shared;

public sealed class OrderedPositionsTests
{
  [Theory]
  [InlineData(null, 3)]
  [InlineData(1, 1)]
  [InlineData(-2, 0)]
  [InlineData(9, 3)]
  public void Slot_ClampsAndPutsNothingLast(int? index, int expected) =>
    Assert.Equal(expected, OrderedPositions.Slot(index, 3));

  [Fact]
  public void MoveTo_TakesTheItemOutAndPutsItBack()
  {
    Assert.Equal(["c", "a", "b"], OrderedPositions.MoveTo(["a", "b", "c"], "c", 0));
    Assert.Equal(["b", "c", "a"], OrderedPositions.MoveTo(["a", "b", "c"], "a", null));
    Assert.Equal(["a", "new", "b"], OrderedPositions.MoveTo(["a", "b"], "new", 1));
  }

  [Fact]
  public void Renumber_ReportsOnlyWhatMoved()
  {
    var positions = new Dictionary<string, int> { ["a"] = 0, ["c"] = 2, ["b"] = 1 };

    var changes = OrderedPositions.Renumber(["a", "c", "b"], (item, index) => positions[item] == index);

    Assert.Equal([("c", 1), ("b", 2)], changes);
  }
}
