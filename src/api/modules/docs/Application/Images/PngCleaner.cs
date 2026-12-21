using System.Buffers.Binary;
using System.Text;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>Keeps the PNG chunks that draw the picture, and its orientation; text, dates and Exif go.</summary>
internal static class PngCleaner
{
  private const int SignatureLength = 8;

  private const int ChecksumLength = 4;

  private static readonly HashSet<string> Kept = new(
    [
      "IHDR", "PLTE", "IDAT", "IEND",
      "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "cICP", "mDCV", "cLLI", "pHYs", "bKGD",
      "acTL", "fcTL", "fdAT"
    ],
    StringComparer.Ordinal);

  public static byte[] Clean(ReadOnlySpan<byte> image)
  {
    var reader = new ImageReader(image);
    using var output = new MemoryStream(image.Length);
    output.Write(reader.Take(SignatureLength));

    while (true)
    {
      var chunk = reader.Peek();
      var length = reader.UInt32();
      var type = Encoding.ASCII.GetString(reader.Take(4));
      var body = reader.Take(length);
      reader.Take(ChecksumLength);

      if (output.Length == SignatureLength && type != "IHDR")
      {
        throw new InvalidDataException("A PNG starts with its header.");
      }

      if (Kept.Contains(type))
      {
        output.Write(chunk[..(int)(8 + length + ChecksumLength)]);
      }

      if (type == "eXIf" && ExifOrientation.Read(body) is var orientation and not ExifOrientation.Upright)
      {
        WriteExif(output, ExifOrientation.Write(orientation));
      }

      if (type == "IEND")
      {
        return output.ToArray();
      }
    }
  }

  private static void WriteExif(MemoryStream output, ReadOnlySpan<byte> exif)
  {
    Span<byte> number = stackalloc byte[4];
    BinaryPrimitives.WriteInt32BigEndian(number, exif.Length);
    output.Write(number);

    byte[] chunk = [.. "eXIf"u8, .. exif];
    output.Write(chunk);
    BinaryPrimitives.WriteUInt32BigEndian(number, Checksum(chunk));
    output.Write(number);
  }

  /// <summary>The CRC-32 that ends every PNG chunk.</summary>
  private static uint Checksum(ReadOnlySpan<byte> bytes)
  {
    var checksum = uint.MaxValue;

    foreach (var value in bytes)
    {
      checksum ^= value;

      for (var bit = 0; bit < 8; bit++)
      {
        checksum = (checksum & 1) == 0 ? checksum >> 1 : (checksum >> 1) ^ 0xEDB88320;
      }
    }

    return ~checksum;
  }
}
