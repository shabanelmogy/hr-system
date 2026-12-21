using ErpSystem.Modules.Accounting.Application.Abstractions.Persistence;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Abstractions;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Contracts;
using ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Errors;
using ErpSystem.Modules.Accounting.Domain.Finance.LedgerSetup.Entities;

namespace ErpSystem.Modules.Accounting.Application.Features.Finance.LedgerSetup.AccountTypes.Commands;

public sealed record CreateAccountTypeDefinitionCommand(string Code, string NameEn, string NameAr, string NatureCode)
    : AccountTypeDefinitionMutation(Code, NameEn, NameAr, NatureCode), ICommand<Result<AccountTypeDefinitionResponse>>;

public sealed record UpdateAccountTypeDefinitionCommand(int Id, string Code, string NameEn, string NameAr, string NatureCode, string RowVersion)
    : AccountTypeDefinitionMutation(Code, NameEn, NameAr, NatureCode), ICommand<Result<AccountTypeDefinitionResponse>>;

public sealed record ArchiveAccountTypeDefinitionCommand(int Id, string RowVersion) : ICommand<Result>;
public sealed record RestoreAccountTypeDefinitionCommand(int Id, string RowVersion) : ICommand<Result<AccountTypeDefinitionResponse>>;

public abstract class AccountTypeDefinitionMutationValidator<T> : AbstractValidator<T> where T : AccountTypeDefinitionMutation
{
    protected AccountTypeDefinitionMutationValidator()
    {
        RuleFor(command => command.Code).NotEmpty().MaximumLength(50).Matches("^[A-Za-z][A-Za-z0-9_\\-]*$");
        RuleFor(command => command.NameEn).NotEmpty().MaximumLength(150);
        RuleFor(command => command.NameAr).NotEmpty().MaximumLength(150);
        RuleFor(command => command.NatureCode)
            .NotEmpty()
            .Must(value => AccountNatureCodes.All.Contains(value.Trim().ToUpperInvariant()));
    }
}

public sealed class CreateAccountTypeDefinitionCommandValidator : AccountTypeDefinitionMutationValidator<CreateAccountTypeDefinitionCommand>;

public sealed class UpdateAccountTypeDefinitionCommandValidator : AccountTypeDefinitionMutationValidator<UpdateAccountTypeDefinitionCommand>
{
    public UpdateAccountTypeDefinitionCommandValidator()
    {
        RuleFor(command => command.Id).GreaterThan(0);
        RuleFor(command => command.RowVersion).Must(AccountTypeDefinitionCommandSupport.IsValidRowVersion);
    }
}

public sealed class ArchiveAccountTypeDefinitionCommandValidator : AbstractValidator<ArchiveAccountTypeDefinitionCommand>
{
    public ArchiveAccountTypeDefinitionCommandValidator()
    {
        RuleFor(command => command.Id).GreaterThan(0);
        RuleFor(command => command.RowVersion).Must(AccountTypeDefinitionCommandSupport.IsValidRowVersion);
    }
}

public sealed class RestoreAccountTypeDefinitionCommandValidator : AbstractValidator<RestoreAccountTypeDefinitionCommand>
{
    public RestoreAccountTypeDefinitionCommandValidator()
    {
        RuleFor(command => command.Id).GreaterThan(0);
        RuleFor(command => command.RowVersion).Must(AccountTypeDefinitionCommandSupport.IsValidRowVersion);
    }
}

public sealed class CreateAccountTypeDefinitionCommandHandler(
    IAccountTypeDefinitionWriteStore writeStore,
    IAccountTypeDefinitionReadStore readStore,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    AccountTypeDefinitionErrors errors)
    : ICommandHandler<CreateAccountTypeDefinitionCommand, Result<AccountTypeDefinitionResponse>>
{
    public async Task<Result<AccountTypeDefinitionResponse>> Handle(CreateAccountTypeDefinitionCommand request, CancellationToken cancellationToken)
    {
        if (!AccountTypeDefinitionCommandSupport.TryGetScope(actor, out var tenantId, out var companyId))
            return Result.Failure<AccountTypeDefinitionResponse>(errors.CompanyContextRequired);

        return await unitOfWork.ExecuteAtomicallyAsync(
            [AccountTypeDefinitionLocks.CompanyCatalog(tenantId, companyId)],
            async token =>
            {
                var code = request.Code.Trim().ToUpperInvariant();
                if (await writeStore.CodeExistsAsync(code, null, token))
                    return Result.Failure<AccountTypeDefinitionResponse>(errors.DuplicateCode);

                var definition = new AccountTypeDefinition(code, request.NameEn, request.NameAr, request.NatureCode);
                definition.TenantId = tenantId;
                definition.CompanyId = companyId;
                writeStore.Add(definition);
                await unitOfWork.SaveChangesAsync(token);
                var response = await readStore.GetByIdAsync(definition.Id, token)
                    ?? throw new InvalidOperationException("The newly created account type could not be read.");
                return Result.Success(response);
            }, cancellationToken);
    }
}

public sealed class UpdateAccountTypeDefinitionCommandHandler(
    IAccountTypeDefinitionWriteStore writeStore,
    IAccountTypeDefinitionReadStore readStore,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    AccountTypeDefinitionErrors errors)
    : ICommandHandler<UpdateAccountTypeDefinitionCommand, Result<AccountTypeDefinitionResponse>>
{
    public async Task<Result<AccountTypeDefinitionResponse>> Handle(UpdateAccountTypeDefinitionCommand request, CancellationToken cancellationToken)
    {
        if (!AccountTypeDefinitionCommandSupport.TryGetScope(actor, out var tenantId, out var companyId))
            return Result.Failure<AccountTypeDefinitionResponse>(errors.CompanyContextRequired);

        return await unitOfWork.ExecuteAtomicallyAsync(
            [AccountTypeDefinitionLocks.CompanyCatalog(tenantId, companyId)],
            async token =>
            {
                var definition = await writeStore.GetForUpdateAsync(request.Id, token);
                if (definition is null || definition.IsDeleted)
                    return Result.Failure<AccountTypeDefinitionResponse>(errors.NotFound);
                if (definition.IsSystem && !string.Equals(definition.NatureCode, request.NatureCode.Trim(), StringComparison.OrdinalIgnoreCase))
                    return Result.Failure<AccountTypeDefinitionResponse>(errors.SystemTypeImmutable);

                var code = request.Code.Trim().ToUpperInvariant();
                if (await writeStore.CodeExistsAsync(code, request.Id, token))
                    return Result.Failure<AccountTypeDefinitionResponse>(errors.DuplicateCode);

                writeStore.ApplyOriginalRowVersion(definition, Convert.FromBase64String(request.RowVersion));
                definition.Update(code, request.NameEn, request.NameAr, request.NatureCode, definition.IsSystem);
                await unitOfWork.SaveChangesAsync(token);
                var response = await readStore.GetByIdAsync(definition.Id, token)
                    ?? throw new InvalidOperationException("The updated account type could not be read.");
                return Result.Success(response);
            }, cancellationToken);
    }
}

public sealed class ArchiveAccountTypeDefinitionCommandHandler(
    IAccountTypeDefinitionWriteStore writeStore,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    TimeProvider timeProvider,
    AccountTypeDefinitionErrors errors)
    : ICommandHandler<ArchiveAccountTypeDefinitionCommand, Result>
{
    public async Task<Result> Handle(ArchiveAccountTypeDefinitionCommand request, CancellationToken cancellationToken)
    {
        if (!AccountTypeDefinitionCommandSupport.TryGetScope(actor, out var tenantId, out var companyId))
            return Result.Failure(errors.CompanyContextRequired);

        return await unitOfWork.ExecuteAtomicallyAsync(
            [AccountTypeDefinitionLocks.CompanyCatalog(tenantId, companyId)],
            async token =>
            {
                var definition = await writeStore.GetForUpdateAsync(request.Id, token);
                if (definition is null) return Result.Failure(errors.NotFound);
                if (definition.IsSystem) return Result.Failure(errors.SystemTypeImmutable);
                if (definition.IsDeleted) return Result.Success();
                if (await writeStore.IsReferencedAsync(definition.Id, token))
                    return Result.Failure(errors.InUse);

                writeStore.ApplyOriginalRowVersion(definition, Convert.FromBase64String(request.RowVersion));
                definition.IsDeleted = true;
                definition.DeletedById = actor.UserId;
                definition.DeletedByPc = actor.MachineName;
                definition.DeletedOn = timeProvider.GetUtcNow().UtcDateTime;
                await unitOfWork.SaveChangesAsync(token);
                return Result.Success();
            }, cancellationToken);
    }
}

public sealed class RestoreAccountTypeDefinitionCommandHandler(
    IAccountTypeDefinitionWriteStore writeStore,
    IAccountTypeDefinitionReadStore readStore,
    IAccountingUnitOfWork unitOfWork,
    ICurrentActor actor,
    AccountTypeDefinitionErrors errors)
    : ICommandHandler<RestoreAccountTypeDefinitionCommand, Result<AccountTypeDefinitionResponse>>
{
    public async Task<Result<AccountTypeDefinitionResponse>> Handle(RestoreAccountTypeDefinitionCommand request, CancellationToken cancellationToken)
    {
        if (!AccountTypeDefinitionCommandSupport.TryGetScope(actor, out var tenantId, out var companyId))
            return Result.Failure<AccountTypeDefinitionResponse>(errors.CompanyContextRequired);

        return await unitOfWork.ExecuteAtomicallyAsync(
            [AccountTypeDefinitionLocks.CompanyCatalog(tenantId, companyId)],
            async token =>
            {
                var definition = await writeStore.GetForUpdateAsync(request.Id, token);
                if (definition is null) return Result.Failure<AccountTypeDefinitionResponse>(errors.NotFound);
                if (!definition.IsDeleted)
                {
                    var current = await readStore.GetByIdAsync(definition.Id, token)
                        ?? throw new InvalidOperationException("The account type could not be read.");
                    return Result.Success(current);
                }

                writeStore.ApplyOriginalRowVersion(definition, Convert.FromBase64String(request.RowVersion));
                definition.IsDeleted = false;
                definition.DeletedById = null;
                definition.DeletedByPc = null;
                definition.DeletedOn = null;
                await unitOfWork.SaveChangesAsync(token);
                var response = await readStore.GetByIdAsync(definition.Id, token)
                    ?? throw new InvalidOperationException("The restored account type could not be read.");
                return Result.Success(response);
            }, cancellationToken);
    }
}

internal static class AccountTypeDefinitionCommandSupport
{
    public static bool TryGetScope(ICurrentActor actor, out string tenantId, out int companyId)
    {
        tenantId = actor.TenantId?.Trim() ?? string.Empty;
        companyId = actor.CompanyId ?? 0;
        return tenantId.Length > 0 && companyId > 0;
    }

    public static bool IsValidRowVersion(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return false;
        try { return Convert.FromBase64String(value).Length > 0; }
        catch (FormatException) { return false; }
    }
}
