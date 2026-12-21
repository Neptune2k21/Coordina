using Coordina.Api.Modules.Docs.Application;
using Coordina.Api.Modules.Docs.Application.Images;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class ImageCleanerTests
{
  /// <summary>What must not be left: names, comments, and the latitude in Exif (both byte orders) and XMP.</summary>
  private static readonly byte[][] Secrets =
  [
    "Secret"u8.ToArray(),
    "GPSLatitude"u8.ToArray(),
    [48, 0, 0, 0, 1, 0, 0, 0, 51, 0, 0, 0, 1, 0, 0, 0],
    [0, 0, 0, 48, 0, 0, 0, 1, 0, 0, 0, 51, 0, 0, 0, 1]
  ];

  private static readonly Dictionary<string, byte[]> Images = new(StringComparer.Ordinal)
  {
    ["jpeg"] = GeotaggedImages.Jpeg,
    ["progressive jpeg"] = GeotaggedImages.JpegProgressive,
    ["png"] = GeotaggedImages.Png,
    ["webp"] = GeotaggedImages.Webp,
    ["avif"] = GeotaggedImages.Avif,
    ["heic"] = GeotaggedImages.Heic,
    ["gif"] = GeotaggedImages.Gif
  };

  public static TheoryData<string> Names => [.. Images.Keys];

  [Theory]
  [MemberData(nameof(Names))]
  public void AnImage_LosesWhereAndHowItWasTaken(string name)
  {
    var image = Images[name];
    var type = DocImageSignature.Detect(image)!;

    var cleaned = ImageCleaner.Clean(type, image);

    Assert.NotNull(cleaned);
    Assert.Contains(Secrets, secret => Holds(image, secret));
    Assert.DoesNotContain(Secrets, secret => Holds(cleaned, secret));
    Assert.Equal(type, DocImageSignature.Detect(cleaned));
    Assert.Equal(cleaned, ImageCleaner.Clean(type, cleaned));
  }

  [Theory]
  [InlineData("jpeg")]
  [InlineData("png")]
  [InlineData("webp")]
  public void APhotoShotSideways_StaysTheRightWayUp(string name)
  {
    var cleaned = ImageCleaner.Clean(DocImageSignature.Detect(Images[name])!, Images[name])!;

    Assert.True(Holds(cleaned, ExifOrientation.Write(6)));
  }

  [Fact]
  public void AJpeg_LosesThePhotoHiddenAfterIt()
  {
    var cleaned = ImageCleaner.Clean("image/jpeg", GeotaggedImages.Jpeg)!;

    Assert.Equal(0, cleaned.AsSpan().LastIndexOf((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]));
  }

  [Fact]
  public void AnAnimation_KeepsItsFramesAndLoops()
  {
    var cleaned = ImageCleaner.Clean("image/gif", GeotaggedImages.Gif)!;
    byte[] commentBlock = [0x21, 0xFE, 13, .. "SecretComment"u8, 0];

    Assert.True(Holds(cleaned, "NETSCAPE2.0"u8.ToArray()));
    Assert.Equal(GeotaggedImages.Gif.Length - commentBlock.Length, cleaned.Length);
  }

  // Anyone can send any bytes: whatever they are, cleaning ends with an image
  // or a refusal, never with an exception.
  [Theory]
  [MemberData(nameof(Names))]
  public void ABrokenImage_IsCleanedOrRefused(string name)
  {
    var image = Images[name];
    var type = DocImageSignature.Detect(image)!;
    var random = new Random(20261221);

    for (var round = 0; round < 5_000; round++)
    {
      var broken = image[..random.Next(1, image.Length + 1)];

      for (var change = random.Next(6); change > 0; change--)
      {
        broken[random.Next(broken.Length)] = (byte)(random.Next(3) == 0 ? 0xFF : random.Next(256));
      }

      Assert.Null(Record.Exception(() => ImageCleaner.Clean(type, broken)));
    }
  }

  private static bool Holds(byte[] image, byte[] part) => image.AsSpan().IndexOf(part) >= 0;
}
