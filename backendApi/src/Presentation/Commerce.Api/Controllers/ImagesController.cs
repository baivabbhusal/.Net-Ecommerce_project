using System.IO;
using Commerce.Application.Common;
using Commerce.Application.Common.Exceptions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Commerce.Api.Controllers;

public class ImageUploadResponseDto
{
    public string ImageUrl { get; set; } = string.Empty;
    public string? PublicId { get; set; }
}

[Authorize(Roles = "Admin")]
[Route("api/[controller]")]
public class ImagesController : BaseApiController
{
    private static readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".webp", ".gif" };
    private const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB

    private readonly IWebHostEnvironment _environment;

    public ImagesController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    // Accept up to 5 files per request
    [HttpPost("upload")]
    [RequestSizeLimit(MaxFileSizeBytes * 5)]
    public async Task<ActionResult<ApiResponse<List<ImageUploadResponseDto>>>> Upload([FromForm] List<IFormFile> files)
    {
        if (files == null || files.Count == 0)
            throw new BadRequestException("No files were uploaded.");

        if (files.Count > 5)
            throw new BadRequestException("You can upload at most 5 images per request.");

        var results = new List<ImageUploadResponseDto>();

        var webRoot = _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        var imagesFolder = Path.Combine(webRoot, "images");
        Directory.CreateDirectory(imagesFolder);

        foreach (var file in files)
        {
            if (file == null || file.Length == 0)
                continue;

            if (file.Length > MaxFileSizeBytes)
                throw new BadRequestException($"Each file must not exceed {MaxFileSizeBytes / (1024 * 1024)} MB.");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(extension))
                throw new BadRequestException($"Unsupported file type. Allowed types: {string.Join(", ", AllowedExtensions)}");

            var fileName = $"{Guid.NewGuid()}{extension}";
            var filePath = Path.Combine(imagesFolder, fileName);

            using (var fs = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(fs);
            }

            var localImageUrl = $"{Request.Scheme}://{Request.Host}/images/{fileName}";
            results.Add(new ImageUploadResponseDto 
            { 
                ImageUrl = localImageUrl,
                PublicId = null
            });
        }

        return Ok(ApiResponse<List<ImageUploadResponseDto>>.SuccessResponse(results, "Images uploaded successfully."));
    }

    [HttpDelete("{fileName}")]
    public ActionResult<ApiResponse<object>> Delete(string fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName) || fileName.Contains("..") || fileName.Contains('/') || fileName.Contains('\\'))
            throw new BadRequestException("Invalid file name.");

        var webRoot = _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        var filePath = Path.Combine(webRoot, "images", fileName);

        if (!System.IO.File.Exists(filePath))
            throw new NotFoundException("Image", fileName);

        System.IO.File.Delete(filePath);

        return Ok(ApiResponse<object>.SuccessResponse(new { }, "Image deleted."));
    }
}

