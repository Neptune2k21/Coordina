namespace Coordina.Api.Modules.Boards.Application.Graph;

internal sealed class GraphEngineException : Exception
{
  public GraphEngineException()
  {
  }

  public GraphEngineException(string message)
    : base(message)
  {
  }

  public GraphEngineException(string message, Exception innerException)
    : base(message, innerException)
  {
  }

  public GraphEngineException(string operation, int status, string reason)
    : base($"Native graph operation '{operation}' failed with status {status}: {reason}")
  {
    Operation = operation;
    Status = status;
  }

  public string? Operation { get; }

  public int Status { get; }
}
