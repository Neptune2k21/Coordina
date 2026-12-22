using System.Text;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>
/// Blanks the metadata of AVIF and HEIC images. These files point at their
/// parts by position, so metadata is overwritten where it is rather than cut
/// out: Exif that says nothing, then zeros. Their orientation is not metadata, and stays.
/// </summary>
internal static class HeifCleaner
{
  private static readonly HashSet<string> Kept =
    new(["ftyp", "meta", "mdat", "moov", "free", "skip"], StringComparer.Ordinal);

  public static byte[] Clean(ReadOnlySpan<byte> image)
  {
    var cleaned = image.ToArray();

    foreach (var box in Boxes(image, 0, image.Length))
    {
      if (box.Type == "meta")
      {
        CleanMeta(image, box, cleaned);
      }
      else if (!Kept.Contains(box.Type))
      {
        // Vendor parts, such as the video of a motion photo.
        Blank(cleaned, box.Start, box.End - box.Start);
      }
    }

    return cleaned;
  }

  private static void CleanMeta(ReadOnlySpan<byte> image, Box meta, byte[] cleaned)
  {
    // A meta box starts with a version and flags.
    var parts = Boxes(image, meta.Start + 4, meta.End);
    var metadata = new Dictionary<uint, bool>();

    foreach (var part in parts.Where(part => part.Type == "iinf"))
    {
      AddMetadataItems(image, part, metadata);
    }

    var embedded = parts.Find(part => part.Type == "idat");

    foreach (var part in parts.Where(part => part.Type == "iloc"))
    {
      BlankItems(image[part.Start..part.End], metadata, embedded, cleaned);
    }
  }

  /// <summary>The items that hold Exif (true), or XMP, typed "mime" (false).</summary>
  private static void AddMetadataItems(ReadOnlySpan<byte> image, Box info, Dictionary<uint, bool> metadata)
  {
    var countLength = image[info.Start..info.End] is [0, ..] ? 2 : 4;

    foreach (var entry in Boxes(image, info.Start + 4 + countLength, info.End).Where(entry => entry.Type == "infe"))
    {
      var reader = new ImageReader(image[entry.Start..entry.End]);
      var version = reader.UInt32() >> 24;

      if (version < 2)
      {
        continue;
      }

      var id = version == 2 ? reader.UInt16() : reader.UInt32();
      reader.UInt16();

      var type = Encoding.ASCII.GetString(reader.Take(4));

      if (type is "Exif" or "mime" or "uri ")
      {
        metadata[id] = type == "Exif";
      }
    }
  }

  /// <summary>Follows the item locations and blanks where the metadata items are.</summary>
  private static void BlankItems(ReadOnlySpan<byte> locations, Dictionary<uint, bool> metadata, Box? embedded, byte[] cleaned)
  {
    var reader = new ImageReader(locations);
    var version = reader.UInt32() >> 24;
    var sizes = reader.UInt16();
    var (offsetSize, lengthSize, baseSize) = (sizes >> 12, (sizes >> 8) & 0xF, (sizes >> 4) & 0xF);
    var indexSize = version == 0 ? 0 : sizes & 0xF;
    var count = version < 2 ? reader.UInt16() : reader.UInt32();

    for (var item = 0U; item < count; item++)
    {
      var id = version < 2 ? reader.UInt16() : reader.UInt32();
      var method = version == 0 ? 0 : reader.UInt16() & 0xF;
      reader.UInt16();
      var start = reader.Sized(baseSize);
      var extents = reader.UInt16();

      for (var extent = 0; extent < extents; extent++)
      {
        reader.Sized(indexSize);
        var offset = start + reader.Sized(offsetSize);
        var length = reader.Sized(lengthSize);

        if (!metadata.TryGetValue(id, out var isExif))
        {
          continue;
        }

        // Method 0 counts from the start of the file, 1 from the embedded data.
        var origin = method switch
        {
          0 => 0,
          1 when embedded is not null => embedded.Start,
          _ => throw new InvalidDataException("Metadata is somewhere it cannot be removed from.")
        };

        // A length of zero means all that is left, picture included.
        if (length == 0)
        {
          throw new InvalidDataException("Metadata without a length cannot be removed.");
        }

        Blank(cleaned, origin + offset, length);

        // Decoders refuse a file whose Exif is not Exif. It starts with the
        // position of its header, here right after.
        if (isExif && extent == 0 && length >= sizeof(uint) + ExifOrientation.Empty.Length)
        {
          ExifOrientation.Empty.CopyTo(cleaned.AsSpan((int)(origin + offset) + sizeof(uint)));
        }
      }
    }
  }

  private static void Blank(byte[] cleaned, long start, long length)
  {
    if (start < 0 || length < 0 || start > cleaned.Length || length > cleaned.Length - start)
    {
      throw new InvalidDataException("A part is outside the image.");
    }

    cleaned.AsSpan((int)start, (int)length).Clear();
  }

  private static List<Box> Boxes(ReadOnlySpan<byte> image, int start, int end)
  {
    if (start > end)
    {
      throw new InvalidDataException("A box is too short.");
    }

    var boxes = new List<Box>();
    var reader = new ImageReader(image[start..end]);

    while (reader.Remaining > 0)
    {
      var from = reader.Position;
      long size = reader.UInt32();
      var type = Encoding.ASCII.GetString(reader.Take(4));

      // 1 means the size follows on eight bytes, 0 that the box is the last.
      size = size switch
      {
        0 => end - start - from,
        1 => reader.Sized(8),
        _ => size
      };

      var bodyStart = start + reader.Position;
      reader.Take(size - (reader.Position - from));
      boxes.Add(new Box(type, bodyStart, start + reader.Position));
    }

    return boxes;
  }

  private sealed record Box(string Type, int Start, int End);
}
