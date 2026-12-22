using System.Buffers.Binary;
using System.Text;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>Keeps a WebP's picture, transparency, animation, colour profile and orientation; Exif and XMP go.</summary>
internal static class WebpCleaner
{
  private const int HeaderLength = 12;

  /// <summary>The bits of a VP8X chunk that announce Exif and XMP chunks.</summary>
  private const byte ExifFlag = 0x08;

  private const byte XmpFlag = 0x04;

  private const int FlagsAt = HeaderLength + 8;

  private static readonly HashSet<string> Kept =
    new(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"], StringComparer.Ordinal);

  public static byte[] Clean(ReadOnlySpan<byte> image)
  {
    var file = new ImageReader(image);
    file.Take(4);
    var reader = new ImageReader(file.Take(file.UInt32LittleEndian()));
    reader.Take(4);

    using var output = new MemoryStream(image.Length);
    output.Write(image[..HeaderLength]);

    var orientation = ExifOrientation.Upright;

    while (reader.Remaining > 0)
    {
      var chunk = reader.Peek();
      var from = reader.Position;
      var type = Encoding.ASCII.GetString(reader.Take(4));
      var length = reader.UInt32LittleEndian();
      var body = reader.Take(length);

      // Chunks start on even bytes; the last one may leave its padding out.
      if (length % 2 == 1 && reader.Remaining > 0)
      {
        reader.Byte();
      }

      if (Kept.Contains(type))
      {
        output.Write(chunk[..(reader.Position - from)]);
      }
      else if (type == "EXIF" && orientation == ExifOrientation.Upright)
      {
        orientation = ExifOrientation.Read(body.StartsWith("Exif\0\0"u8) ? body[6..] : body);
      }
    }

    if (output.Length == HeaderLength)
    {
      throw new InvalidDataException("The WebP holds no picture.");
    }

    // Only a file starting with a VP8X chunk can have metadata, which it announces.
    var isExtended = output.GetBuffer().AsSpan(HeaderLength).StartsWith("VP8X"u8) && output.Length > FlagsAt;
    var isTurned = isExtended && orientation != ExifOrientation.Upright;

    if (isTurned)
    {
      var exif = ExifOrientation.Write(orientation);
      output.Write([.. "EXIF"u8, (byte)exif.Length, 0, 0, 0, .. exif]);
    }

    var cleaned = output.ToArray();

    if (isExtended)
    {
      cleaned[FlagsAt] = (byte)((cleaned[FlagsAt] & ~(ExifFlag | XmpFlag)) | (isTurned ? ExifFlag : 0));
    }

    BinaryPrimitives.WriteUInt32LittleEndian(cleaned.AsSpan(4), (uint)(cleaned.Length - 8));
    return cleaned;
  }
}
