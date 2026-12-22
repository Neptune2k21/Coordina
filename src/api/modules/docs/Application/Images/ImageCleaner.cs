namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>
/// Rebuilds an image with only what it takes to draw it. Photos carry where
/// and when they were taken, on which device and sometimes a second picture;
/// none of it belongs to a page others read. Each format keeps the parts it
/// knows and drops the rest, including anything hidden after the image's end.
/// Pixels are copied, never decoded: no quality is lost, and no image library
/// is exposed to hostile files.
/// </summary>
internal static class ImageCleaner
{
  /// <summary>The cleaned image, or null when the bytes do not hold together as one.</summary>
  public static byte[]? Clean(string contentType, ReadOnlySpan<byte> image)
  {
    try
    {
      return contentType switch
      {
        "image/jpeg" => JpegCleaner.Clean(image),
        "image/png" => PngCleaner.Clean(image),
        "image/gif" => GifCleaner.Clean(image),
        "image/webp" => WebpCleaner.Clean(image),
        "image/avif" or "image/heic" => HeifCleaner.Clean(image),
        _ => throw new ArgumentOutOfRangeException(nameof(contentType), contentType, "Not an image type.")
      };
    }
    catch (InvalidDataException)
    {
      return null;
    }
  }
}
