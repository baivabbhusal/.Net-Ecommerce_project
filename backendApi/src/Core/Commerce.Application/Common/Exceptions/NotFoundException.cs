namespace Commerce.Application.Common.Exceptions;

public class NotFoundException : ApiException
{
    public NotFoundException(string name, object key)
        : base($"{name} with identifier '{key}' was not found.", 404)
    {
    }

    public NotFoundException(string message) : base(message, 404)
    {
    }
}
