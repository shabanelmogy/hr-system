namespace ErpSystem.BuildingBlocks.Application.Common.Errors;

public sealed record Error(
    string Code,
    string Description,
    ErrorType Type,
    IReadOnlyDictionary<string, object?>? Details = null)
{
    public static readonly Error None = new(string.Empty, string.Empty, ErrorType.None);
}
