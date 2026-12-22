using System.Buffers.Binary;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>
/// How a camera was held, 1 (upright) to 8: the one thing in Exif it takes to
/// draw a picture. Read from the original, then written alone.
/// </summary>
internal static class ExifOrientation
{
  public const int Upright = 1;

  private const ushort Tag = 0x0112;

  private const int EntryLength = 12;

  /// <summary>Exif that says nothing, for formats whose Exif cannot be cut out.</summary>
  public static ReadOnlySpan<byte> Empty => [(byte)'M', (byte)'M', 0, (byte)'*', 0, 0, 0, 8, 0, 0, 0, 0, 0, 0];

  public static int Read(ReadOnlySpan<byte> exif)
  {
    if (exif.Length < 8)
    {
      return Upright;
    }

    var isLittle = exif[0] == (byte)'I';
    var directory = isLittle ? BinaryPrimitives.ReadUInt32LittleEndian(exif[4..]) : BinaryPrimitives.ReadUInt32BigEndian(exif[4..]);

    if (directory + 2L > exif.Length)
    {
      return Upright;
    }

    var entries = exif[(int)directory..];
    var count = Read16(entries);

    for (var index = 0; index < count && 2 + ((index + 1) * EntryLength) <= entries.Length; index++)
    {
      var entry = entries.Slice(2 + (index * EntryLength), EntryLength);

      if (Read16(entry) == Tag)
      {
        return Read16(entry[8..]) is var value and >= 1 and <= 8 ? value : Upright;
      }
    }

    return Upright;

    ushort Read16(ReadOnlySpan<byte> bytes) =>
      isLittle ? BinaryPrimitives.ReadUInt16LittleEndian(bytes) : BinaryPrimitives.ReadUInt16BigEndian(bytes);
  }

  /// <summary>Exif holding an orientation and nothing else.</summary>
  public static byte[] Write(int orientation) =>
  [
    .. "MM\0*"u8, 0, 0, 0, 8,
    0, 1,
    0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, (byte)orientation, 0, 0,
    0, 0, 0, 0
  ];
}
