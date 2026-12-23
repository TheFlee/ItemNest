namespace ItemNest.Application.Interfaces;

public interface IImageStorage
{
    /// <summary>Stores the image under the given key and returns its public URL.</summary>
    Task<string> SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken = default);

    Task DeleteAsync(string key, CancellationToken cancellationToken = default);
}
