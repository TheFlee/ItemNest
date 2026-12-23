using FluentValidation;
using ItemNest.Application.DTOs;
using ItemNest.Domain.Enums;

namespace ItemNest.Application.Validators;

public class CreateClaimDtoValidator : AbstractValidator<CreateClaimDto>
{
    public CreateClaimDtoValidator()
    {
        RuleFor(x => x.Details)
            .Must(x => x?.Trim().Length >= 10).WithMessage("Describe the item in at least 10 characters.")
            .MaximumLength(1000).WithMessage("Description cannot exceed 1000 characters.");

        RuleFor(x => x.Reward)
            .InclusiveBetween(1, 100_000).WithMessage("Reward must be between 1 and 100000.");
    }
}

public class AnswerClaimDtoValidator : AbstractValidator<AnswerClaimDto>
{
    public AnswerClaimDtoValidator()
    {
        RuleFor(x => x.Status)
            .Must(x => x is ClaimStatus.Accepted or ClaimStatus.Declined)
            .WithMessage("Answer must be Accepted or Declined.");
    }
}
