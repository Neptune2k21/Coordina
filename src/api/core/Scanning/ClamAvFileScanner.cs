using System.Buffers.Binary;
using System.Net.Sockets;
using System.Text;

namespace Coordina.Api.Core.Scanning;

/// <summary>
/// Sends files to a ClamAV daemon over its INSTREAM command. ClamAV opens
/// hostile files for a living, so it runs in a container of its own: the API
/// only sends it bytes and reads one line back.
/// </summary>
internal sealed partial class ClamAvFileScanner(
  FileScanningOptions options,
  ILogger<ClamAvFileScanner> logger) : IFileScanner
{
  private const int ChunkSize = 64 * 1024;

  private const int MaxReplyLength = 1024;

  public bool IsEnabled => true;

  public async Task<FileScan> ScanAsync(Stream content, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(content);

    using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
    timeout.CancelAfter(TimeSpan.FromSeconds(options.TimeoutSeconds));

    try
    {
      var reply = await AskAsync(content, timeout.Token);
      var scan = Read(reply);

      if (scan.Verdict == FileScanVerdict.Unavailable)
      {
        LogRefusal(logger, reply);
      }

      return scan;
    }
    catch (Exception exception) when (
      exception is SocketException or IOException
      || (exception is OperationCanceledException && !cancellationToken.IsCancellationRequested))
    {
      LogUnreachable(logger, options.Host, options.Port, exception);
      return new FileScan(FileScanVerdict.Unavailable);
    }
  }

  /// <summary>
  /// The verdict in a reply: "stream: OK" or "stream: Name FOUND". Anything
  /// else, such as an error or a cut line, never counts as clean.
  /// </summary>
  public static FileScan Read(string reply)
  {
    ArgumentNullException.ThrowIfNull(reply);

    const string Prefix = "stream: ";
    const string Found = " FOUND";

    return reply == Prefix + "OK" ? new FileScan(FileScanVerdict.Clean)
      : reply.StartsWith(Prefix, StringComparison.Ordinal) && reply.EndsWith(Found, StringComparison.Ordinal)
        ? new FileScan(FileScanVerdict.Infected, reply[Prefix.Length..^Found.Length])
        : new FileScan(FileScanVerdict.Unavailable);
  }

  private async Task<string> AskAsync(Stream content, CancellationToken cancellationToken)
  {
    using var client = new TcpClient();
    await client.ConnectAsync(options.Host, options.Port, cancellationToken);
    await using var connection = client.GetStream();

    await connection.WriteAsync("zINSTREAM\0"u8.ToArray(), cancellationToken);

    // Each chunk goes after its length; a length of zero ends the file.
    var chunk = new byte[sizeof(int) + ChunkSize];
    int read;

    do
    {
      read = await content.ReadAsync(chunk.AsMemory(sizeof(int)), cancellationToken);
      BinaryPrimitives.WriteInt32BigEndian(chunk, read);
      await connection.WriteAsync(chunk.AsMemory(0, sizeof(int) + read), cancellationToken);
    }
    while (read > 0);

    var reply = new byte[MaxReplyLength];
    var length = await connection.ReadAtLeastAsync(reply, reply.Length, throwOnEndOfStream: false, cancellationToken);

    return Encoding.UTF8.GetString(reply, 0, length).TrimEnd('\0', '\n');
  }

  [LoggerMessage(LogLevel.Error, "ClamAV at {Host}:{Port} did not answer; files wait to be scanned.")]
  private static partial void LogUnreachable(ILogger logger, string host, int port, Exception exception);

  [LoggerMessage(LogLevel.Error, "ClamAV gave no verdict on a file: {Reply}")]
  private static partial void LogRefusal(ILogger logger, string reply);
}
