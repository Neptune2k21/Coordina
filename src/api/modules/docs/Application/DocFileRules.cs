using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Application.Images;
using Coordina.Api.Modules.Docs.Domain;
using Coordina.Api.Shared.Validation;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>What an upload becomes once checked: the bytes to store, how many, and their type.</summary>
internal sealed record DocFileContent(Stream Content, long Length, string ContentType);

internal static class DocFileRules
{
  public const int MaxNameLength = 255;

  public const int MaxContentTypeLength = 100;

  public const int MaxThreatLength = 200;

  public const string DownloadType = "application/octet-stream";

  /// <summary>
  /// How long a file may stay without a page before it is removed: far longer
  /// than an upload takes, so one in progress is never touched.
  /// </summary>
  public static readonly TimeSpan DetachedLifetime = TimeSpan.FromHours(1);

  /// <summary>
  /// How long a file taken out of its page is kept, in case it comes back:
  /// an undo, or a paste somewhere else.
  /// </summary>
  public static readonly TimeSpan UnusedLifetime = TimeSpan.FromDays(7);

  /// <summary>What Windows runs on a double click, whatever the page says about it.</summary>
  private static readonly HashSet<string> ProgramExtensions = new(
    [
      ".exe", ".msi", ".msix", ".msp", ".appx", ".scr", ".com", ".pif", ".cpl", ".dll", ".sys",
      ".bat", ".cmd", ".hta", ".lnk", ".url", ".scf", ".reg", ".vb", ".vbs", ".vbe", ".jse", ".wsf", ".wsh", ".msc", ".chm"
    ],
    StringComparer.OrdinalIgnoreCase);

  private const string ProgramMessage = "Programs cannot be added to a page.";

  public static ValidationErrors Validate(string name, string? contentType, long length, long maxBytes) =>
    new ValidationErrors()
      .Required("File", name, "File name", maxLength: MaxNameLength)
      .AddIf(length <= 0, "File", "The file is empty.")
      .AddIf(length > maxBytes, "File", $"Files are {FormatSize(maxBytes)} at most.")
      .AddIf(ProgramExtensions.Contains(Path.GetExtension(name.TrimEnd('.', ' '))), "File", ProgramMessage)
      .AddIf((contentType?.Length ?? 0) > MaxContentTypeLength, "File", "The file type is not valid.");

  /// <summary>
  /// A file name without any folder part, nor the invisible characters that
  /// make a name read as another: a right-to-left override shows
  /// "invoice[U+202E]fdp.exe" as "invoiceexe.pdf".
  /// </summary>
  public static string CleanName(string? name) =>
    string.Concat((name ?? string.Empty)
      .Replace('\\', '/')
      .Split('/')[^1]
      .Where(character => !char.IsControl(character) && !IsDirectionMark(character)))
      .Trim();

  /// <summary>
  /// What is stored for an upload. Its bytes alone make it an image, cleaned of
  /// its metadata; one that only claims to be an image is a plain download.
  /// Programs are refused whatever they are named.
  /// </summary>
  public static async Task<Result<DocFileContent>> PrepareAsync(DocUpload upload, CancellationToken cancellationToken)
  {
    ArgumentNullException.ThrowIfNull(upload);

    var start = new byte[DocImageSignature.HeaderLength];
    var read = await upload.Content.ReadAtLeastAsync(start, start.Length, throwOnEndOfStream: false, cancellationToken);
    upload.Content.Position = 0;
    var header = start.AsMemory(0, read);

    if (IsProgram(header.Span))
    {
      return Error.Validation("File", ProgramMessage);
    }

    if (DocImageSignature.Detect(header.Span) is not { } type)
    {
      var claimed = upload.ContentType?.Trim();
      return Result.Success(new DocFileContent(
        upload.Content,
        upload.Length,
        string.IsNullOrEmpty(claimed) || DocFile.InlineImageTypes.Contains(claimed) ? DownloadType : claimed));
    }

    var image = new byte[upload.Length];
    await upload.Content.ReadExactlyAsync(image, cancellationToken);

    return ImageCleaner.Clean(type, image) is { } cleaned
      ? Result.Success(new DocFileContent(new MemoryStream(cleaned, writable: false), cleaned.Length, type))
      : Error.Validation("File", "This image is damaged, so it was not added.");
  }

  /// <summary>A threat's name, as short as its column.</summary>
  public static string? CleanThreat(string? threat) =>
    threat?.Length > MaxThreatLength ? threat[..MaxThreatLength] : threat;

  /// <summary>A Windows, Linux or macOS program. Text can start with "MZ" too, but holds no zero byte.</summary>
  private static bool IsProgram(ReadOnlySpan<byte> header) =>
    (header.StartsWith("MZ"u8) && header.Contains((byte)0))
    || header.StartsWith((ReadOnlySpan<byte>)[0x7F, (byte)'E', (byte)'L', (byte)'F'])
    || header.StartsWith((ReadOnlySpan<byte>)[0xCF, 0xFA, 0xED, 0xFE])
    || header.StartsWith((ReadOnlySpan<byte>)[0xCE, 0xFA, 0xED, 0xFE])
    || header.StartsWith((ReadOnlySpan<byte>)[0xCA, 0xFE, 0xBA, 0xBE]);

  /// <summary>The type the file is served as: its own when an image shown inline, a plain download otherwise.</summary>
  public static string ServedType(DocFile file) =>
    file.IsImage ? file.ContentType : DownloadType;

  public static string FormatSize(long bytes) =>
    bytes >= Gigabyte && bytes % Gigabyte == 0 ? $"{bytes / Gigabyte} GB" : $"{bytes / Megabyte} MB";

  private const long Megabyte = 1024 * 1024;

  private const long Gigabyte = 1024 * Megabyte;

  private static bool IsDirectionMark(char character) =>
    character is '\u061C' or '\u200E' or '\u200F' or (>= '\u202A' and <= '\u202E') or (>= '\u2066' and <= '\u2069');
}
