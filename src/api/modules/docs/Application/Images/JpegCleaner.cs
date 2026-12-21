using System.Buffers.Binary;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>
/// Keeps a JPEG's picture, colour profile and orientation. Exif, XMP, IPTC and
/// comments go, as does what phones add after the picture (depth maps, videos,
/// second photos with their own position).
/// </summary>
internal static class JpegCleaner
{
  private const byte Exif = 0xE1;

  private const byte StartOfScan = 0xDA;

  private const byte EndOfImage = 0xD9;

  private static ReadOnlySpan<byte> ExifName => "Exif\0\0"u8;

  public static byte[] Clean(ReadOnlySpan<byte> image)
  {
    var reader = new ImageReader(image);
    using var output = new MemoryStream(image.Length);
    output.Write(reader.Take(2));
    var orientation = ExifOrientation.Upright;

    while (true)
    {
      var marker = NextMarker(ref reader);

      if (marker == EndOfImage)
      {
        output.Write([0xFF, EndOfImage]);
        return output.ToArray();
      }

      var body = reader.Take(reader.UInt16() - 2);

      if (marker == Exif && orientation == ExifOrientation.Upright && body.StartsWith(ExifName))
      {
        orientation = ExifOrientation.Read(body[ExifName.Length..]);

        if (orientation != ExifOrientation.Upright)
        {
          WriteSegment(output, Exif, [.. ExifName, .. ExifOrientation.Write(orientation)]);
        }
      }

      if (!IsKept(marker, body))
      {
        continue;
      }

      WriteSegment(output, marker, body);

      if (marker == StartOfScan)
      {
        output.Write(TakeScan(ref reader));

        // Some cameras cut the end marker off; the picture is whole all the same.
        if (reader.Remaining == 0)
        {
          output.Write([0xFF, EndOfImage]);
          return output.ToArray();
        }
      }
    }
  }

  private static byte NextMarker(ref ImageReader reader)
  {
    if (reader.Byte() != 0xFF)
    {
      throw new InvalidDataException("A JPEG marker is missing.");
    }

    byte marker;
    do
    {
      marker = reader.Byte();
    }
    while (marker == 0xFF);

    // Markers without a body only appear inside a scan.
    return marker is 0x00 or 0x01 or (>= 0xD0 and <= 0xD8)
      ? throw new InvalidDataException("A JPEG marker is out of place.")
      : marker;
  }

  private static bool IsKept(byte marker, ReadOnlySpan<byte> body) => marker switch
  {
    0xE0 => body.StartsWith("JFIF\0"u8),
    0xE2 => body.StartsWith("ICC_PROFILE\0"u8),
    0xEE => body.StartsWith("Adobe"u8),
    >= 0xE1 and <= 0xEF => false,
    0xFE => false,
    _ => true
  };

  /// <summary>The compressed picture, up to the next marker that is not part of it.</summary>
  private static ReadOnlySpan<byte> TakeScan(ref ImageReader reader)
  {
    var data = reader.Peek();
    var at = 0;

    while (true)
    {
      var next = data[at..].IndexOf((byte)0xFF);

      if (next < 0 || at + next + 1 >= data.Length)
      {
        return reader.Take(data.Length);
      }

      at += next;

      if (data[at + 1] is not (0x00 or (>= 0xD0 and <= 0xD7)))
      {
        return reader.Take(at);
      }

      at += 2;
    }
  }

  private static void WriteSegment(MemoryStream output, byte marker, ReadOnlySpan<byte> body)
  {
    Span<byte> header = [0xFF, marker, 0, 0];
    BinaryPrimitives.WriteUInt16BigEndian(header[2..], (ushort)(body.Length + 2));
    output.Write(header);
    output.Write(body);
  }
}
