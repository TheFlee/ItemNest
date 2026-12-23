using System.Security.Claims;
using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ItemNest.Api.Controllers;

[Route("api/alerts")]
[ApiController]
[Authorize]
public class AlertsController(IMatchAlertService alertService) : ControllerBase
{
    // The token check already made sure that this is a valid user id.
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MatchAlertDto>>> GetMine() =>
        Ok(await alertService.GetAsync(CurrentUserId));

    [HttpPut("read")]
    public async Task<IActionResult> MarkAllRead()
    {
        await alertService.MarkAllReadAsync(CurrentUserId);
        return NoContent();
    }
}
