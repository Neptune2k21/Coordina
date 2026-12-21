using Coordina.Api.Core.Results;
using Coordina.Api.Modules.Docs.Application;

namespace Coordina.Api.Unit.Tests.Docs;

public sealed class DocFileRulesTests
{
  [Theory]
  [InlineData("89504E470D0A1A0A0000", "image/png")]
  [InlineData("FFD8FFE000104A464946", "image/jpeg")]
  [InlineData("474946383961", "image/gif")]
  [InlineData("52494646000000005745425056503820", "image/webp")]
  [InlineData("0000001C667479706176696600000000", "image/avif")]
  [InlineData("0000001C667479706D6966310000000061766966", "image/avif")]
  [InlineData("0000001C667479706865696300000000", "image/heic")]
  [InlineData("0000001C667479706D70343200000000", null)]
  [InlineData("3C73766720786D6C6E733D", null)]
  [InlineData("", null)]
  public void AnImage_IsRecognisedByItsFirstBytes(string bytes, string? expected) =>
    Assert.Equal(expected, DocImageSignature.Detect(Convert.FromHexString(bytes)));

  [Theory]
  [InlineData("image/png", DocFileRules.DownloadType)]
  [InlineData(" IMAGE/PNG ", DocFileRules.DownloadType)]
  [InlineData(null, DocFileRules.DownloadType)]
  [InlineData("application/pdf", "application/pdf")]
  public async Task AFileThatIsNotAnImage_IsNeverStoredAsOne(string? claimed, string expected)
  {
    var prepared = await PrepareAsync("<svg/>"u8.ToArray(), claimed);

    Assert.Equal(expected, prepared.Value.ContentType);
    Assert.Equal(6, prepared.Value.Length);
    Assert.Equal(0, prepared.Value.Content.Position);
  }

  [Theory]
  [InlineData("4D5A90000300000004000000", false)]
  [InlineData("7F454C460201010000000000", false)]
  [InlineData("CFFAEDFE0C00000100000000", false)]
  [InlineData("89504E470D0A1A0A00000000", false)]
  [InlineData("4D5A20697320612063697479", true)]
  public async Task AProgramOrADamagedImage_IsRefused(string bytes, bool isAccepted) =>
    Assert.Equal(isAccepted, (await PrepareAsync(Convert.FromHexString(bytes), "text/plain")).IsSuccess);

  [Theory]
  [InlineData("setup.exe", false)]
  [InlineData("photo.jpg.SCR", false)]
  [InlineData("setup.exe. ", false)]
  [InlineData("deploy.sh", true)]
  [InlineData("notes.txt", true)]
  public void AName_IsNotAProgram(string name, bool isAccepted) =>
    Assert.Equal(isAccepted, !DocFileRules.Validate(name, null, 1, 10).HasErrors);

  [Theory]
  [InlineData("../../etc/passwd", "passwd")]
  [InlineData("C:\\Users\\me\\brief.pdf", "brief.pdf")]
  [InlineData("invoice\u202Efdp.exe", "invoicefdp.exe")]
  [InlineData("a\r\nSet-Cookie: x.txt", "aSet-Cookie: x.txt")]
  [InlineData("résumé 👩‍💻.pdf", "résumé 👩‍💻.pdf")]
  [InlineData("folder/", "")]
  [InlineData(null, "")]
  public void AName_IsOnlyAName(string? name, string expected) =>
    Assert.Equal(expected, DocFileRules.CleanName(name));

  [Theory]
  [InlineData("https://coordina.app", true)]
  [InlineData("HTTP://coordina.app", true)]
  [InlineData("mailto:sam@example.com", true)]
  [InlineData("/app/projects?tab=a:b", true)]
  [InlineData("guide.md", true)]
  [InlineData("javascript:alert(1)", false)]
  [InlineData(" JavaScript:alert(1)", false)]
  [InlineData("java\nscript:alert(1)", false)]
  [InlineData("\u0001javascript:alert(1)", false)]
  [InlineData("data:text/html,<script>", false)]
  [InlineData("vbscript:x", false)]
  public void ALink_NeverRunsAScript(string href, bool isSafe) =>
    Assert.Equal(isSafe, DocContentRules.IsSafeHref(href));

  private static async Task<Result<DocFileContent>> PrepareAsync(byte[] bytes, string? contentType) =>
    await DocFileRules.PrepareAsync(
      new DocUpload("file", contentType, bytes.Length, new MemoryStream(bytes)),
      CancellationToken.None);
}
