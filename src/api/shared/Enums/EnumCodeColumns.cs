using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Coordina.Api.Shared.Enums;

/// <summary>Stores an enum as its <see cref="EnumCode"/> (<c>IN_PROGRESS</c>), the same code the API speaks.</summary>
internal static class EnumCodeColumns
{
  public static PropertyBuilder<TEnum> HasEnumCode<TEnum>(this PropertyBuilder<TEnum> property, int maxLength)
    where TEnum : struct, Enum
  {
    ArgumentNullException.ThrowIfNull(property);

    return property
      .HasConversion(value => EnumCode.Format(value), code => EnumCode.Parse<TEnum>(code))
      .HasMaxLength(maxLength);
  }

  /// <summary>Same for an optional value: null stays null, and a blank column reads as null.</summary>
  public static PropertyBuilder<TEnum?> HasEnumCode<TEnum>(this PropertyBuilder<TEnum?> property, int maxLength)
    where TEnum : struct, Enum
  {
    ArgumentNullException.ThrowIfNull(property);

    return property
      .HasConversion(
        value => value == null ? null : EnumCode.Format(value.Value),
        code => string.IsNullOrWhiteSpace(code) ? null : EnumCode.Parse<TEnum>(code))
      .HasMaxLength(maxLength);
  }
}
