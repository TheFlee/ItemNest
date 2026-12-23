using System.Linq.Expressions;
using FluentValidation;

namespace ItemNest.Application.Validators;

internal static class MapPointRules
{
    public static void AddMapPointRules<T>(
        this AbstractValidator<T> validator,
        Expression<Func<T, double?>> latitude,
        Expression<Func<T, double?>> longitude)
    {
        var (getLatitude, getLongitude) = (latitude.Compile(), longitude.Compile());

        validator.RuleFor(latitude)
            .InclusiveBetween(-90, 90).WithMessage("Latitude must be between -90 and 90.")
            .Must((dto, _) => getLatitude(dto).HasValue == getLongitude(dto).HasValue)
            .WithMessage("Latitude and longitude must be set together.");

        validator.RuleFor(longitude)
            .InclusiveBetween(-180, 180).WithMessage("Longitude must be between -180 and 180.");
    }
}
