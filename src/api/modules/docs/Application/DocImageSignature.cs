using System.Buffers.Binary;

namespace Coordina.Api.Modules.Docs.Application;

/// <summary>
/// Recognises an image by its first bytes. What a browser says a file is comes
/// from its name, and anyone calling the API can write what they like.
/// </summary>
internal static class DocImageSignature
{
  /// <summary>Enough to read the brands of an AVIF file; the other formats need twelve bytes.</summary>
  public const int HeaderLength = 64;

  public static string? Detect(ReadOnlySpan<byte> header) =>
    header.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) ? "image/png"
    : header.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]) ? "image/jpeg"
    : header.StartsWith("GIF87a"u8) || header.StartsWith("GIF89a"u8) ? "image/gif"
    : header.Length >= 12 && header.StartsWith("RIFF"u8) && header[8..].StartsWith("WEBP"u8) ? "image/webp"
    : HeifType(header);

  /// <summary>
  /// An ISO media file that names an image format among its brands: size,
  /// "ftyp", brand, version, more brands. Browsers show AVIF; HEIC, what
  /// iPhones shoot, only downloads.
  /// </summary>
  private static string? HeifType(ReadOnlySpan<byte> header)
  {
    if (header.Length < 16 || !header[4..].StartsWith("ftyp"u8))
    {
      return null;
    }

    string? type = null;
    var end = (int)Math.Min(BinaryPrimitives.ReadUInt32BigEndian(header), (uint)header.Length);

    for (var at = 8; at + 4 <= end; at += 4)
    {
      // Bytes 12 to 16 are the version, not a brand.
      if (at == 12)
      {
        continue;
      }

      var brand = header[at..];

      if (brand.StartsWith("avif"u8) || brand.StartsWith("avis"u8))
      {
        return "image/avif";
      }

      if (brand.StartsWith("hei"u8) || brand.StartsWith("hev"u8) || brand.StartsWith("mif1"u8) || brand.StartsWith("msf1"u8))
      {
        type = "image/heic";
      }
    }

    return type;
  }
}
