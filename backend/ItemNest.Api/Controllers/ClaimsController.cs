using System.Security.Claims;
using ItemNest.Api.Hubs;
using ItemNest.Application.DTOs;
using ItemNest.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

namespace ItemNest.Api.Controllers;

[Route("api")]
[ApiController]
[Authorize]
public class ClaimsController(IClaimService claimService, IHubContext<ChatHub> chatHub) : ControllerBase
{
    // The token check already made sure that this is a valid user id.
    private Guid CurrentUserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub")!);

    [HttpPost("itemposts/{postId:guid}/claims")]
    public async Task<ActionResult<ClaimDto>> Create(Guid postId, CreateClaimDto dto)
    {
        var (claim, message) = await claimService.CreateAsync(postId, CurrentUserId, dto);

        // The finder may already have this chat open.
        var openChat = chatHub.Clients.Group(message.ChatId.ToString());
        await openChat.SendAsync("ReceiveMessage", message);
        await openChat.SendAsync("ClaimChanged", claim);

        return Ok(claim);
    }

    [HttpGet("itemposts/{postId:guid}/claims")]
    public async Task<ActionResult<IReadOnlyList<ClaimDto>>> GetForPost(Guid postId)
    {
        return Ok(await claimService.GetForPostAsync(postId, CurrentUserId));
    }

    [HttpPut("claims/{id:guid}")]
    public async Task<ActionResult<ClaimDto>> Answer(Guid id, AnswerClaimDto dto)
    {
        var claim = await claimService.AnswerAsync(id, CurrentUserId, dto);

        if (claim.ChatId is not null)
            await chatHub.Clients.Group(claim.ChatId.Value.ToString()).SendAsync("ClaimChanged", claim);

        return Ok(claim);
    }
}
