using System.Buffers.Binary;

namespace Coordina.Api.Modules.Docs.Application.Images;

/// <summary>
/// Reads an image's bytes forward. The bytes come from anyone, so every read
/// past the end is an <see cref="InvalidDataException"/>, never a wrong read.
/// </summary>
internal ref struct ImageReader(ReadOnlySpan<byte> data)
{
  private readonly ReadOnlySpan<byte> _data = data;

  public int Position { get; private set; }

  public readonly int Remaining => _data.Length - Position;

  public ReadOnlySpan<byte> Take(long length)
  {
    if (length < 0 || length > Remaining)
    {
      throw new InvalidDataException("The image ends too early.");
    }

    var taken = _data.Slice(Position, (int)length);
    Position += (int)length;
    return taken;
  }

  public byte Byte() => Take(1)[0];

  public ushort UInt16() => BinaryPrimitives.ReadUInt16BigEndian(Take(2));

  public uint UInt32() => BinaryPrimitives.ReadUInt32BigEndian(Take(4));

  public uint UInt32LittleEndian() => BinaryPrimitives.ReadUInt32LittleEndian(Take(4));

  /// <summary>A big-endian number of 0, 4 or 8 bytes, as HEIF sizes its fields.</summary>
  public long Sized(int bytes) => bytes switch
  {
    0 => 0,
    4 => UInt32(),
    8 => BinaryPrimitives.ReadInt64BigEndian(Take(8)),
    _ => throw new InvalidDataException("A field has an unknown size.")
  };

  /// <summary>The bytes not read yet, without reading them.</summary>
  public readonly ReadOnlySpan<byte> Peek() => _data[Position..];
}
