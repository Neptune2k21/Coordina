namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>Keeps a GIF's frames, their timing and how often they loop; comments and XMP go.</summary>
internal static class GifCleaner
{
  private const byte Extension = 0x21;

  private const byte Frame = 0x2C;

  private const byte End = 0x3B;

  public static byte[] Clean(ReadOnlySpan<byte> image)
  {
    var reader = new ImageReader(image);
    using var output = new MemoryStream(image.Length);
    var header = reader.Take(13);
    output.Write(header);
    output.Write(reader.Take(PaletteLength(header[10])));

    while (reader.Remaining > 0)
    {
      var start = reader.Peek();
      var from = reader.Position;
      var isKept = true;

      switch (reader.Byte())
      {
        case End:
          output.WriteByte(End);
          return output.ToArray();
        case Frame:
          var descriptor = reader.Take(9);
          reader.Take(PaletteLength(descriptor[8]));
          reader.Byte();
          SkipBlocks(ref reader);
          break;
        case Extension:
          isKept = IsKept(reader.Byte(), reader.Peek());
          SkipBlocks(ref reader);
          break;
        default:
          throw new InvalidDataException("Not a GIF block.");
      }

      if (isKept)
      {
        output.Write(start[..(reader.Position - from)]);
      }
    }

    output.WriteByte(End);
    return output.ToArray();
  }

  private static bool IsKept(byte label, ReadOnlySpan<byte> body) => label switch
  {
    0xF9 => true,
    0xFF => body.Length > 12 && (body[1..].StartsWith("NETSCAPE2.0"u8) || body[1..].StartsWith("ANIMEXTS1.0"u8)),
    _ => false
  };

  private static void SkipBlocks(ref ImageReader reader)
  {
    byte length;
    do
    {
      length = reader.Byte();
      reader.Take(length);
    }
    while (length > 0);
  }

  private static int PaletteLength(byte flags) =>
    (flags & 0x80) == 0 ? 0 : 3 << ((flags & 0x07) + 1);
}
